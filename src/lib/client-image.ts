/**
 * Client-side image pre-optimizer & shared upload helper.
 *
 * 1. Normalizes mobile/exotic formats (HEIC/HEIF/AVIF/BMP or missing MIME)
 *    into universal JPEG or PNG so every phone & desktop browser can render them.
 * 2. Resizes/compresses oversized photos (> 1.5 MB or > 1800px) so uploads
 *    complete quickly and fit cleanly within TiDB & Next.js body limits.
 */
const MAX_UPLOAD_DIMENSION = 1800;
const COMPRESS_THRESHOLD_BYTES = 1.5 * 1024 * 1024;
const STANDARD_WEB_RASTER_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
]);

async function decodeImageToCanvas(file: File): Promise<{
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
}> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(bitmap.width, bitmap.height));
      const targetW = Math.max(1, Math.round(bitmap.width * scale));
      const targetH = Math.max(1, Math.round(bitmap.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        throw new Error("Canvas context unavailable.");
      }
      ctx.drawImage(bitmap, 0, 0, targetW, targetH);
      bitmap.close();
      return { canvas, width: targetW, height: targetH };
    } catch {
      // Fall through to HTMLImageElement loader for browsers where createImageBitmap fails
    }
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Unsupported image format on this browser."));
      el.src = objectUrl;
    });
    const scale = Math.min(
      1,
      MAX_UPLOAD_DIMENSION / Math.max(img.naturalWidth || 1, img.naturalHeight || 1)
    );
    const targetW = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
    const targetH = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");
    ctx.drawImage(img, 0, 0, targetW, targetH);
    return { canvas, width: targetW, height: targetH };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function prepareImageForUpload(file: File): Promise<File> {
  const mime = (file.type || "").toLowerCase().split(";")[0].trim();
  const isSvg = mime === "image/svg+xml" || file.name.toLowerCase().endsWith(".svg");
  if (isSvg) return file;

  const isStandardWebFormat = STANDARD_WEB_RASTER_MIMES.has(mime);
  if (isStandardWebFormat && file.size <= COMPRESS_THRESHOLD_BYTES) {
    return file;
  }

  try {
    const { canvas } = await decodeImageToCanvas(file);
    const preserveAlpha = mime === "image/png" || mime === "image/webp";
    const outputType = preserveAlpha ? "image/png" : "image/jpeg";
    const quality = outputType === "image/jpeg" ? 0.86 : undefined;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );
    if (!blob) return file;

    // If PNG output ended up huge (> 3.5 MB) and original wasn't a small PNG, retry as JPEG
    if (outputType === "image/png" && blob.size > 3.5 * 1024 * 1024) {
      const jpgBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.86)
      );
      if (jpgBlob && jpgBlob.size < blob.size) {
        const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
        return new File([jpgBlob], `${baseName}.jpg`, { type: "image/jpeg" });
      }
    }

    if (isStandardWebFormat && blob.size >= file.size && file.size <= 4.5 * 1024 * 1024) {
      return file;
    }

    const ext = outputType === "image/png" ? ".png" : ".jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}${ext}`, { type: outputType });
  } catch (err) {
    if (!isStandardWebFormat) {
      throw new Error(
        err instanceof Error
          ? `${err.message} Please select a JPG or PNG image.`
          : "This image format is not supported. Please select a JPG or PNG image."
      );
    }
    return file;
  }
}

export async function uploadImageFile(
  file: File,
  category: "profiles" | "logos" | "achievements"
): Promise<{ url: string; file: File }> {
  const optimizedFile = await prepareImageForUpload(file);
  const formData = new FormData();
  formData.append("file", optimizedFile);
  formData.append("category", category);

  const res = await fetch("/api/admin/upload", {
    method: "POST",
    body: formData,
  });

  const text = await res.text();
  let data: { url?: string; error?: string } = {};
  try {
    data = JSON.parse(text) as { url?: string; error?: string };
  } catch {
    throw new Error(
      res.ok ? "Invalid server response." : `Upload failed (status ${res.status}).`
    );
  }

  if (!res.ok || !data.url) {
    throw new Error(data.error || "Failed to upload image.");
  }

  return { url: data.url, file: optimizedFile };
}
