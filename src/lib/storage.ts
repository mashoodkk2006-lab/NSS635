/**
 * File storage layer.
 *
 * In production (Render) → uploads go to an S3-compatible bucket
 * (Cloudflare R2, AWS S3, Backblaze B2, etc.) via AWS SDK v3.
 *
 * In local development → files are written to data/uploads/ on disk.
 *
 * Required env vars for cloud storage:
 *   STORAGE_PROVIDER=s3           (set this in Render env)
 *   S3_ENDPOINT                   (e.g. https://<account>.r2.cloudflarestorage.com)
 *   S3_BUCKET                     (bucket name)
 *   S3_REGION                     (e.g. auto for R2, us-east-1 for AWS)
 *   S3_ACCESS_KEY_ID
 *   S3_SECRET_ACCESS_KEY
 *   S3_PUBLIC_URL_BASE            (e.g. https://pub-xxx.r2.dev or your CDN URL)
 *
 * When STORAGE_PROVIDER is not "s3", the local filesystem is used.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type UploadCategory = "profiles" | "logos" | "achievements";

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/webp": ".webp",
  "image/svg+xml": ".svg",
};

// ─── Provider detection ──────────────────────────────────────────────────────

function isS3StorageEnabled(): boolean {
  return process.env.STORAGE_PROVIDER === "s3";
}

// ─── Local filesystem (dev) ──────────────────────────────────────────────────

function getUploadsRoot(): string {
  const configured = process.env.UPLOADS_DIR;
  return configured ? path.resolve(configured) : path.join(process.cwd(), "data", "uploads");
}

function ensureCategoryDir(category: UploadCategory): string {
  const dir = path.join(getUploadsRoot(), category);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

async function saveToLocalDisk(
  buffer: Buffer,
  category: UploadCategory,
  filename: string
): Promise<string> {
  const dir = ensureCategoryDir(category);
  const targetPath = path.join(dir, filename);
  fs.writeFileSync(targetPath, buffer);
  return `/api/uploads/${category}/${filename}`;
}

// ─── S3-compatible (production) ──────────────────────────────────────────────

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

// ─── Public API ───────────────────────────────────────────────────────────────

export async function saveUploadedFile(
  file: File,
  category: UploadCategory,
  options?: { allowSvg?: boolean }
): Promise<string> {
  if (!file || file.size === 0) throw new Error("No image file provided.");
  if (file.size > MAX_FILE_BYTES) throw new Error("Image file size must be 8 MB or smaller.");

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) throw new Error("Unsupported image format. Please upload PNG, JPG, WebP, or SVG.");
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
    return saveToS3(buffer, category, filename, file.type);
  }
  return saveToLocalDisk(buffer, category, filename);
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
  return saveToLocalDisk(buffer, category, filename);
}

export async function deleteUploadedAsset(assetUrl: string | null | undefined): Promise<void> {
  if (!assetUrl) return;

  if (assetUrl.startsWith("/api/uploads/")) {
    if (isS3StorageEnabled()) return;
    const rel = assetUrl.slice("/api/uploads/".length);
    const segments = rel.split("/");
    if (segments.length !== 2) return;
    const [category, filename] = segments;
    if (!["profiles", "logos", "achievements"].includes(category)) return;
    if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) return;
    const root = getUploadsRoot();
    const resolved = path.resolve(root, category, filename);
    if (!resolved.startsWith(path.resolve(root) + path.sep)) return;
    if (fs.existsSync(/*turbopackIgnore: true*/ resolved)) {
      try {
        fs.unlinkSync(/*turbopackIgnore: true*/ resolved);
      } catch {
        // Ignore deletion errors for already-removed files
      }
    }
  }
}

/** Only used for local-disk serving via /api/uploads/[...path] route */
export function resolveUploadPath(segments: string[]): string | null {
  if (isS3StorageEnabled()) return null;
  if (!segments || segments.length !== 2) return null;
  const [category, filename] = segments;
  if (!["profiles", "logos", "achievements"].includes(category)) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename) || filename.includes("..")) return null;
  const root = getUploadsRoot();
  const resolved = path.resolve(root, category, filename);
  if (!resolved.startsWith(path.resolve(root) + path.sep)) return null;
  return resolved;
}
