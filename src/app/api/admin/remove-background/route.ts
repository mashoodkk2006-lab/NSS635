import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import {
  getBgRemovalCapabilities,
  removeBackgroundLocally,
} from "@/lib/bg-removal";
import {
  resolveUploadPath,
  saveUploadedBuffer,
} from "@/lib/storage";

export async function GET() {
  try {
    await requireAdminSession();
    const { configured, provider } = getBgRemovalCapabilities();
    return NextResponse.json({
      configured,
      provider,
      message: configured
        ? `Background removal ready (${provider}).`
        : "Neither REMOVE_BG_API_KEY nor local rembg is configured.",
    });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to check configuration." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const { configured, provider } = getBgRemovalCapabilities();

    if (!configured || !provider) {
      return NextResponse.json(
        {
          configured: false,
          error:
            "Background removal service is not configured. Add REMOVE_BG_API_KEY to your environment variables or install local rembg.",
        },
        { status: 503 }
      );
    }

    let sourceBuffer: Buffer | null = null;
    let sourceFilePath: string | null = null;
    let fileName = "portrait.png";
    const contentType = request.headers.get("content-type") || "";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file");
      if (file instanceof File) {
        sourceBuffer = Buffer.from(await file.arrayBuffer());
        fileName = file.name || fileName;
      }
    } else {
      const body = (await request.json()) as { imageUrl?: string };
      if (typeof body.imageUrl === "string") {
        if (body.imageUrl.startsWith("/api/uploads/")) {
          const rel = body.imageUrl.slice("/api/uploads/".length);
          const resolved = resolveUploadPath(rel.split("/"));
          if (resolved && fs.existsSync(/*turbopackIgnore: true*/ resolved)) {
            sourceFilePath = resolved;
            sourceBuffer = fs.readFileSync(/*turbopackIgnore: true*/ resolved);
          }
        } else if (/^https:\/\//i.test(body.imageUrl)) {
          const upstreamImg = await fetch(body.imageUrl);
          if (upstreamImg.ok) {
            sourceBuffer = Buffer.from(await upstreamImg.arrayBuffer());
          }
        }
      }
    }

    if (!sourceBuffer) {
      return NextResponse.json(
        { error: "Please upload or select a valid portrait image first." },
        { status: 400 }
      );
    }

    if (provider === "remove.bg") {
      const apiKey = process.env.REMOVE_BG_API_KEY!.trim();
      const upstreamForm = new FormData();
      upstreamForm.append(
        "image_file",
        new Blob([new Uint8Array(sourceBuffer)]),
        fileName
      );
      upstreamForm.append("size", "auto");
      upstreamForm.append("format", "png");

      const upstreamRes = await fetch("https://api.remove.bg/v1.0/removebg", {
        method: "POST",
        headers: {
          "X-Api-Key": apiKey,
        },
        body: upstreamForm,
      });

      if (!upstreamRes.ok) {
        let detail = `Background removal API returned status ${upstreamRes.status}.`;
        try {
          const errJson = (await upstreamRes.json()) as {
            errors?: Array<{ title?: string }>;
          };
          if (errJson.errors?.[0]?.title) {
            detail = errJson.errors[0].title;
          }
        } catch {
          // Use fallback error text
        }
        return NextResponse.json({ error: detail, configured: true }, { status: 502 });
      }

      const resultBuffer = Buffer.from(await upstreamRes.arrayBuffer());
      const savedUrl = await saveUploadedBuffer(resultBuffer, "profiles", ".png");
      return NextResponse.json({
        url: savedUrl,
        bgRemoved: true,
        configured: true,
        provider,
      });
    }

    // Local rembg AI segmentation
    let tempInputPath: string | null = null;
    const tempOutputPath = path.join(
      os.tmpdir(),
      `nss-bg-out-${crypto.randomUUID().slice(0, 8)}.png`
    );

    try {
      const inputPath =
        sourceFilePath ||
        (() => {
          tempInputPath = path.join(
            os.tmpdir(),
            `nss-bg-in-${crypto.randomUUID().slice(0, 8)}.png`
          );
          fs.writeFileSync(tempInputPath, sourceBuffer);
          return tempInputPath;
        })();

      await removeBackgroundLocally(inputPath, tempOutputPath);
      const outBuffer = fs.readFileSync(tempOutputPath);
      const savedUrl = await saveUploadedBuffer(outBuffer, "profiles", ".png");

      return NextResponse.json({
        url: savedUrl,
        bgRemoved: true,
        configured: true,
        provider,
      });
    } finally {
      if (tempInputPath && fs.existsSync(tempInputPath)) {
        try {
          fs.unlinkSync(tempInputPath);
        } catch {
          // Ignore temp cleanup failures
        }
      }
      if (fs.existsSync(tempOutputPath)) {
        try {
          fs.unlinkSync(tempOutputPath);
        } catch {
          // Ignore temp cleanup failures
        }
      }
    }
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Background removal failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
