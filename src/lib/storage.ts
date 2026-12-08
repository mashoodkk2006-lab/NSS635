/**
 * File storage layer.
 *
 * Modes:
 *   - STORAGE_PROVIDER=s3   → uploads go to an S3-compatible bucket (R2 / AWS S3).
 *   - Default ("db" / "local") → uploads are stored persistently in TiDB (`uploaded_assets`)
 *     so images uploaded from any device (phone, laptop, Render, local) are immediately
 *     accessible everywhere and survive Render container restarts.
 *     Local disk (`data/uploads/`) is still checked as a read fallback for legacy files.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { deleteDbAsset, getDbAsset, saveDbAsset } from "@/lib/db";

export type UploadCategory = "profiles" | "logos" | "achievements";

const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB (fits safely inside TiDB row limit)

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/pjpeg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

const MIME_BY_EXT: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

function isS3StorageEnabled(): boolean {
  return process.env.STORAGE_PROVIDER === "s3";
}

function resolveMimeAndExt(file: File): { mimeType: string; ext: string } | null {
  const rawMime = (file.type || "").toLowerCase().split(";")[0].trim();
  if (rawMime && ALLOWED_MIME_TYPES[rawMime]) {
    return {
      mimeType: rawMime === "image/jpg" || rawMime === "image/pjpeg" ? "image/jpeg" : rawMime,
      ext: ALLOWED_MIME_TYPES[rawMime],
    };
  }
  const fileExt = path.extname(file.name || "").toLowerCase();
  if (fileExt && MIME_BY_EXT[fileExt]) {
    return {
      mimeType: MIME_BY_EXT[fileExt],
      ext: fileExt === ".jpeg" ? ".jpg" : fileExt,
    };
  }
  return null;
}

function getUploadsRoot(): string {
  const configured = process.env.UPLOADS_DIR;
  return configured ? path.resolve(configured) : path.join(process.cwd(), "data", "uploads");
}

function validateSegments(
  segments: string[]
): { category: UploadCategory; filename: string; assetKey: string } | null {
  if (!segments || segments.length !== 2) return null;
  const [category, filename] = segments;
  if (category !== "profiles" && category !== "logos" && category !== "achievements") {
    return null;
  }
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) {
    return null;
  }
  return { category, filename, assetKey: `${category}/${filename}` };
}

async function saveToS3(
  buffer: Buffer,
  category: UploadCategory,
  filename: string,
  mimeType: string
): Promise<string> {
  const { S3Client, PutObjectCommand } = await import("@aws-sdk/client-s3");

  const endpoint = process.env.S3_ENDPOINT;
  const bucket = process.env.S3_BUCKET;
  const region = process.env.S3_REGION || "auto";
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;
  const publicUrlBase = process.env.S3_PUBLIC_URL_BASE;

  if (!endpoint || !bucket || !accessKeyId || !secretAccessKey || !publicUrlBase) {
    throw new Error(
      "S3 storage is selected but required env vars are missing " +
        "(S3_ENDPOINT, S3_BUCKET, S3_REGION, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL_BASE)."
    );
  }

  const client = new S3Client({
    endpoint,
    region,
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: false,
  });

  const key = `uploads/${category}/${filename}`;
  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: buffer,
      ContentType: mimeType,
      ACL: "public-read" as never,
    })
  );

  return `${publicUrlBase.replace(/\/$/, "")}/${key}`;
}

export async function saveUploadedFile(
  file: File,
  category: UploadCategory,
  options?: { allowSvg?: boolean }
): Promise<string> {
  if (!file || file.size === 0) throw new Error("No image file provided.");
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("Image file size must be 5 MB or smaller.");
  }

  const resolved = resolveMimeAndExt(file);
  if (!resolved) {
    throw new Error("Unsupported image format. Please upload a PNG, JPG, WebP, or SVG image.");
  }
  const { mimeType, ext } = resolved;

  if (ext === ".svg" && !options?.allowSvg) {
    throw new Error("SVG files are only supported for institutional logos.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (ext === ".svg") {
    const text = buffer.toString("utf8");
    if (/<script/i.test(text) || /on\w+\s*=/i.test(text)) {
      throw new Error("SVG contains disallowed active scripts.");
    }
  }

  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 12)}${ext}`;

  if (isS3StorageEnabled()) {
    return saveToS3(buffer, category, filename, mimeType);
  }

  await saveDbAsset(`${category}/${filename}`, mimeType, buffer);
  return `/api/uploads/${category}/${filename}`;
}

export async function saveUploadedBuffer(
  buffer: Buffer,
  category: UploadCategory,
  ext: ".png" | ".jpg" | ".webp",
  mimeType = "image/png"
): Promise<string> {
  const filename = `${Date.now()}-${crypto.randomUUID().slice(0, 12)}${ext}`;
  if (isS3StorageEnabled()) {
    return saveToS3(buffer, category, filename, mimeType);
  }
  await saveDbAsset(`${category}/${filename}`, mimeType, buffer);
  return `/api/uploads/${category}/${filename}`;
}

export async function readUploadedAsset(
  segments: string[]
): Promise<{ data: Buffer; mimeType: string } | null> {
  const parsed = validateSegments(segments);
  if (!parsed) return null;

  // 1. Primary: read from TiDB persistent asset store
  const dbAsset = await getDbAsset(parsed.assetKey);
  if (dbAsset) return dbAsset;

  // 2. Fallback: legacy local disk files (if present in dev)
  const root = getUploadsRoot();
  const diskPath = path.resolve(root, parsed.category, parsed.filename);
  if (
    diskPath.startsWith(path.resolve(root) + path.sep) &&
    fs.existsSync(/*turbopackIgnore: true*/ diskPath)
  ) {
    const ext = path.extname(diskPath).toLowerCase();
    return {
      data: fs.readFileSync(/*turbopackIgnore: true*/ diskPath),
      mimeType: MIME_BY_EXT[ext] || "application/octet-stream",
    };
  }

  return null;
}

export async function deleteUploadedAsset(assetUrl: string | null | undefined): Promise<void> {
  if (!assetUrl || !assetUrl.startsWith("/api/uploads/")) return;
  const rel = assetUrl.slice("/api/uploads/".length);
  const parsed = validateSegments(rel.split("/"));
  if (!parsed) return;

  try {
    await deleteDbAsset(parsed.assetKey);
  } catch {
    // Ignore DB cleanup errors
  }

  const root = getUploadsRoot();
  const diskPath = path.resolve(root, parsed.category, parsed.filename);
  if (
    diskPath.startsWith(path.resolve(root) + path.sep) &&
    fs.existsSync(/*turbopackIgnore: true*/ diskPath)
  ) {
    try {
      fs.unlinkSync(/*turbopackIgnore: true*/ diskPath);
    } catch {
      // Ignore disk deletion errors
    }
  }
}

export function resolveUploadPath(segments: string[]): string | null {
  if (isS3StorageEnabled()) return null;
  const parsed = validateSegments(segments);
  if (!parsed) return null;
  const root = getUploadsRoot();
  const resolved = path.resolve(root, parsed.category, parsed.filename);
  if (!resolved.startsWith(path.resolve(root) + path.sep)) return null;
  return resolved;
}
