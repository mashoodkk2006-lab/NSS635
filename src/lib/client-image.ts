/**
 * Client-side image pre-optimizer.
 * Resizes/compresses oversized phone camera photos (> 3.5 MB or > 2200px)
 * in the browser so uploads never hit server/middleware size limits.
 */
const MAX_UPLOAD_DIMENSION = 2200;
const COMPRESS_THRESHOLD_BYTES = 3.5 * 1024 * 1024;

export async function prepareImageForUpload(file: File): Promise<File> {
  if (file.type === "image/svg+xml") return file;
  if (file.size <= COMPRESS_THRESHOLD_BYTES) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
    const quality = outputType === "image/jpeg" ? 0.88 : undefined;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputType, quality)
    );
    if (!blob || blob.size >= file.size) return file;

    const ext = outputType === "image/png" ? ".png" : ".jpg";
    const baseName = file.name.replace(/\.[^.]+$/, "") || "portrait";
    return new File([blob], `${baseName}${ext}`, { type: outputType });
  } catch {
    return file;
  }
}
