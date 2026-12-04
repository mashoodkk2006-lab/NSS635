"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crop,
  Eye,
  Move,
  RefreshCw,
  RotateCcw,
  Scissors,
  Sparkles,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { ImageConfig } from "@/types/portfolio";
import { DEFAULT_IMAGE_CONFIG } from "@/types/portfolio";
import { prepareImageForUpload } from "@/lib/client-image";
import { PortraitFrame } from "@/components/portfolio/PortraitFrame";

interface ProfileImageEditorProps {
  fullName: string;
  profileImageUrl: string | null;
  originalImageUrl: string | null;
  imageConfig: ImageConfig;
  bgRemovalConfigured: boolean;
  onChange: (next: {
    profileImageUrl: string | null;
    originalImageUrl: string | null;
    imageConfig: ImageConfig;
  }) => void;
  onOpenPortfolioPreview: () => void;
}

export function ProfileImageEditor({
  fullName,
  profileImageUrl,
  originalImageUrl,
  imageConfig,
  bgRemovalConfigured,
  onChange,
  onOpenPortfolioPreview,
}: ProfileImageEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{
    pointerX: number;
    pointerY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);

  const [previewSurface, setPreviewSurface] = useState<"ivory" | "forest">("ivory");
  const [showCropControls, setShowCropControls] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [applyingCrop, setApplyingCrop] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  function updateConfig(patch: Partial<ImageConfig>) {
    onChange({
      profileImageUrl,
      originalImageUrl,
      imageConfig: { ...imageConfig, ...patch },
    });
  }

  async function handleUploadFile(file: File) {
    setErrorMessage(null);
    setStatusMessage(null);
    setUploading(true);

    try {
      const optimizedFile = await prepareImageForUpload(file);
      const formData = new FormData();
      formData.append("file", optimizedFile);
      formData.append("category", "profiles");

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

      onChange({
        profileImageUrl: data.url,
        originalImageUrl: data.url,
        imageConfig: {
          ...DEFAULT_IMAGE_CONFIG,
          bgRemoved: optimizedFile.type === "image/png",
        },
      });
      setStatusMessage("Portrait uploaded. Drag or use controls to frame it.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemoveBackground() {
    if (!profileImageUrl) return;
    setErrorMessage(null);
    setStatusMessage(null);

    if (!bgRemovalConfigured) {
      setErrorMessage(
        "Automatic background removal requires REMOVE_BG_API_KEY in your environment variables. You can still upload a transparent PNG directly or adjust crop & framing below."
      );
      return;
    }

    setRemovingBg(true);
    try {
      const sourceUrl = originalImageUrl || profileImageUrl;
      const res = await fetch("/api/admin/remove-background", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: sourceUrl }),
      });

      const data = (await res.json()) as {
        url?: string;
        error?: string;
        configured?: boolean;
      };

      if (!res.ok || !data.url) {
        throw new Error(data.error || "Background removal failed.");
      }

      onChange({
        profileImageUrl: data.url,
        originalImageUrl: sourceUrl,
        imageConfig: {
          ...imageConfig,
          bgRemoved: true,
        },
      });
      setPreviewSurface("ivory");
      setStatusMessage("Background removed. Blending seamlessly on Ivory.");
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Background removal failed."
      );
    } finally {
      setRemovingBg(false);
    }
  }

  function handleToggleOriginal() {
    if (!originalImageUrl || !profileImageUrl) return;
    if (imageConfig.bgRemoved && originalImageUrl !== profileImageUrl) {
      onChange({
        profileImageUrl: originalImageUrl,
        originalImageUrl,
        imageConfig: { ...imageConfig, bgRemoved: false },
      });
      setStatusMessage("Switched back to original photo.");
    }
  }

  function handleRemoveImage() {
    setErrorMessage(null);
    setStatusMessage(null);
    onChange({
      profileImageUrl: null,
      originalImageUrl: null,
      imageConfig: { ...DEFAULT_IMAGE_CONFIG },
    });
  }

  async function handleApplyPermanentCrop() {
    if (!profileImageUrl) return;
    setErrorMessage(null);
    setStatusMessage(null);
    setApplyingCrop(true);

    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Could not load image for cropping."));
        img.src = profileImageUrl;
      });

      const sx = (imageConfig.cropX / 100) * img.naturalWidth;
      const sy = (imageConfig.cropY / 100) * img.naturalHeight;
      const sw = Math.max(20, (imageConfig.cropWidth / 100) * img.naturalWidth);
      const sh = Math.max(20, (imageConfig.cropHeight / 100) * img.naturalHeight);

      const canvas = document.createElement("canvas");
      canvas.width = Math.round(sw);
      canvas.height = Math.round(sh);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas context unavailable.");

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png")
      );
      if (!blob) throw new Error("Failed to encode cropped image.");

      const croppedFile = new File([blob], "cropped-portrait.png", {
        type: "image/png",
      });
      const formData = new FormData();
      formData.append("file", croppedFile);
      formData.append("category", "profiles");

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Failed to save cropped image.");
      }

      onChange({
        profileImageUrl: data.url,
        originalImageUrl: originalImageUrl || profileImageUrl,
        imageConfig: {
          ...imageConfig,
          cropX: 0,
          cropY: 0,
          cropWidth: 100,
          cropHeight: 100,
        },
      });
      setShowCropControls(false);
      setStatusMessage("Crop applied and saved as PNG.");
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Crop failed.");
    } finally {
      setApplyingCrop(false);
    }
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!profileImageUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      startPosX: imageConfig.posX,
      startPosY: imageConfig.posY,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!dragStartRef.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dxPct = ((e.clientX - dragStartRef.current.pointerX) / rect.width) * 100;
    const dyPct = ((e.clientY - dragStartRef.current.pointerY) / rect.height) * 100;

    const clamp = (v: number) => Math.min(50, Math.max(-50, Number(v.toFixed(1))));
    updateConfig({
      posX: clamp(dragStartRef.current.startPosX + dxPct),
      posY: clamp(dragStartRef.current.startPosY + dyPct),
    });
  }

  function handlePointerUp() {
    dragStartRef.current = null;
  }

  function nudge(dx: number, dy: number) {
    const clamp = (v: number) => Math.min(50, Math.max(-50, Number(v.toFixed(1))));
    updateConfig({
      posX: clamp(imageConfig.posX + dx),
      posY: clamp(imageConfig.posY + dy),
    });
  }

  return (
    <div className="rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0]/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-[#163A2C]">
            Editorial Portrait Studio
          </h3>
          <p className="text-xs text-[#55605A]">
            Upload, remove background, crop, zoom, and position naturally on Ivory.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPortfolioPreview}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#163A2C]/25 bg-white px-3 py-1.5 text-xs font-semibold text-[#163A2C] transition hover:border-[#163A2C] hover:bg-[#E7EFEA]"
        >
          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
          Preview Portfolio
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadFile(f);
          e.target.value = "";
        }}
      />

      <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Interactive Stage */}
        <div className="lg:col-span-6">
          <div className="flex items-center justify-between gap-2 pb-2">
            <div className="inline-flex rounded-lg border border-[#E4DFD4] bg-white p-0.5 text-[11px] font-medium">
              <button
                type="button"
                onClick={() => setPreviewSurface("ivory")}
                className={`rounded-md px-2.5 py-1 transition ${
                  previewSurface === "ivory"
                    ? "bg-[#163A2C] text-[#F7F5F0]"
                    : "text-[#55605A] hover:text-[#163A2C]"
                }`}
              >
                Ivory Blend
              </button>
              <button
                type="button"
                onClick={() => setPreviewSurface("forest")}
                className={`rounded-md px-2.5 py-1 transition ${
                  previewSurface === "forest"
                    ? "bg-[#163A2C] text-[#F7F5F0]"
                    : "text-[#55605A] hover:text-[#163A2C]"
                }`}
              >
                Forest Backdrop
              </button>
            </div>

            {profileImageUrl && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#55605A]">
                <Move className="h-3 w-3 text-[#B8974A]" aria-hidden="true" />
                Drag portrait
              </span>
            )}
          </div>

          <div
            ref={stageRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative mx-auto aspect-[4/5] max-w-[300px] overflow-hidden touch-none ${
              profileImageUrl ? "cursor-grab active:cursor-grabbing" : ""
            }`}
          >
            <PortraitFrame
              imageUrl={profileImageUrl}
              fullName={fullName || "Executive"}
              imageConfig={imageConfig}
              blendBackground={previewSurface}
              className="h-full w-full"
            />
          </div>
        </div>

        {/* Controls */}
        <div className="space-y-4 lg:col-span-6">
          {/* Upload / Replace / Remove / BG Removal Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#163A2C] px-3 py-2.5 text-xs font-semibold text-[#F7F5F0] transition hover:bg-[#0F2A1F] disabled:opacity-60"
            >
              {profileImageUrl ? (
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {uploading
                ? "Uploading..."
                : profileImageUrl
                  ? "Replace Photo"
                  : "Upload Photo"}
            </button>

            <button
              type="button"
              disabled={!profileImageUrl || removingBg}
              onClick={handleRemoveBackground}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#B8974A] bg-white px-3 py-2.5 text-xs font-semibold text-[#163A2C] transition hover:bg-[#F3ECDA] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
              {removingBg ? "Removing BG..." : "Remove BG"}
            </button>

            {profileImageUrl && (
              <>
                <button
                  type="button"
                  onClick={() => setShowCropControls((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    showCropControls
                      ? "border-[#163A2C] bg-[#E7EFEA] text-[#163A2C]"
                      : "border-[#E4DFD4] bg-white text-[#1E2421] hover:border-[#163A2C]"
                  }`}
                >
                  <Crop className="h-3.5 w-3.5" aria-hidden="true" />
                  Crop Frame
                </button>

                <button
                  type="button"
                  onClick={handleRemoveImage}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove Photo
                </button>
              </>
            )}
          </div>

          {!bgRemovalConfigured && (
            <div className="flex items-start gap-2 rounded-xl border border-[#B8974A]/40 bg-[#F3ECDA]/60 px-3 py-2.5 text-[11px] leading-relaxed text-[#55605A]">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#B8974A]" aria-hidden="true" />
              <span>
                Background removal API (<code className="font-mono">REMOVE_BG_API_KEY</code>) is not configured yet. Transparent PNG uploads work immediately.
              </span>
            </div>
          )}

          {imageConfig.bgRemoved && originalImageUrl && originalImageUrl !== profileImageUrl && (
            <button
              type="button"
              onClick={handleToggleOriginal}
              className="text-xs font-medium text-[#163A2C] underline underline-offset-2 hover:text-[#0F2A1F]"
            >
              Revert to original uploaded photo
            </button>
          )}

          {/* Scale / Zoom Controls */}
          {profileImageUrl && (
            <div className="space-y-3 rounded-xl border border-[#E4DFD4] bg-white p-3.5">
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#163A2C]">Zoom / Scale</span>
                  <span className="font-mono text-[#55605A]">
                    {imageConfig.scale.toFixed(2)}x
                  </span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Zoom out"
                    onClick={() =>
                      updateConfig({
                        scale: Math.max(0.6, Number((imageConfig.scale - 0.1).toFixed(2))),
                      })
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] text-[#163A2C] hover:bg-[#F7F5F0]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.6}
                    max={2.5}
                    step={0.05}
                    value={imageConfig.scale}
                    onChange={(e) => updateConfig({ scale: Number(e.target.value) })}
                    className="w-full accent-[#163A2C]"
                  />
                  <button
                    type="button"
                    aria-label="Zoom in"
                    onClick={() =>
                      updateConfig({
                        scale: Math.min(2.5, Number((imageConfig.scale + 0.1).toFixed(2))),
                      })
                    }
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] text-[#163A2C] hover:bg-[#F7F5F0]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Position Nudge & Sliders */}
              <div className="border-t border-[#E4DFD4] pt-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#163A2C]">Position</span>
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig({
                        posX: 0,
                        posY: 0,
                        scale: 1,
                        cropX: 0,
                        cropY: 0,
                        cropWidth: 100,
                        cropHeight: 100,
                      })
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#55605A] hover:text-[#163A2C]"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reset framing
                  </button>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-3">
                  {/* Touch-friendly D-pad */}
                  <div className="grid grid-cols-3 gap-1">
                    <span />
                    <button
                      type="button"
                      aria-label="Move image up"
                      onClick={() => nudge(0, -3)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] text-[#163A2C] active:scale-95"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <span />
                    <button
                      type="button"
                      aria-label="Move image left"
                      onClick={() => nudge(-3, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] text-[#163A2C] active:scale-95"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Center image"
                      onClick={() => updateConfig({ posX: 0, posY: 0 })}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] text-[10px] font-bold text-[#55605A]"
                    >
                      0
                    </button>
                    <button
                      type="button"
                      aria-label="Move image right"
                      onClick={() => nudge(3, 0)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] text-[#163A2C] active:scale-95"
                    >
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <span />
                    <button
                      type="button"
                      aria-label="Move image down"
                      onClick={() => nudge(0, 3)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] text-[#163A2C] active:scale-95"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <span />
                  </div>

                  {/* X / Y Fine Sliders */}
                  <div className="flex-1 space-y-2 text-[11px]">
                    <div>
                      <div className="flex justify-between text-[#55605A]">
                        <span>Horizontal (X)</span>
                        <span className="font-mono">{imageConfig.posX}%</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        step={1}
                        value={imageConfig.posX}
                        onChange={(e) => updateConfig({ posX: Number(e.target.value) })}
                        className="w-full accent-[#163A2C]"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[#55605A]">
                        <span>Vertical (Y)</span>
                        <span className="font-mono">{imageConfig.posY}%</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        step={1}
                        value={imageConfig.posY}
                        onChange={(e) => updateConfig({ posY: Number(e.target.value) })}
                        className="w-full accent-[#163A2C]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Crop Controls */}
              {showCropControls && (
                <div className="space-y-2.5 border-t border-[#E4DFD4] pt-3 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#163A2C]">Crop Edges (%)</span>
                    <button
                      type="button"
                      disabled={applyingCrop}
                      onClick={handleApplyPermanentCrop}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#163A2C] px-2.5 py-1 font-semibold text-[#F7F5F0] hover:bg-[#0F2A1F] disabled:opacity-60"
                    >
                      <Scissors className="h-3 w-3" />
                      {applyingCrop ? "Cropping..." : "Apply Crop"}
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <label className="block text-[#55605A]">
                      Left ({imageConfig.cropX}%)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={imageConfig.cropX}
                        onChange={(e) => {
                          const x = Number(e.target.value);
                          updateConfig({
                            cropX: x,
                            cropWidth: Math.min(imageConfig.cropWidth, 100 - x),
                          });
                        }}
                        className="mt-1 w-full accent-[#163A2C]"
                      />
                    </label>
                    <label className="block text-[#55605A]">
                      Top ({imageConfig.cropY}%)
                      <input
                        type="range"
                        min={0}
                        max={40}
                        value={imageConfig.cropY}
                        onChange={(e) => {
                          const y = Number(e.target.value);
                          updateConfig({
                            cropY: y,
                            cropHeight: Math.min(imageConfig.cropHeight, 100 - y),
                          });
                        }}
                        className="mt-1 w-full accent-[#163A2C]"
                      />
                    </label>
                    <label className="block text-[#55605A]">
                      Width ({imageConfig.cropWidth}%)
                      <input
                        type="range"
                        min={30}
                        max={100 - imageConfig.cropX}
                        value={imageConfig.cropWidth}
                        onChange={(e) => updateConfig({ cropWidth: Number(e.target.value) })}
                        className="mt-1 w-full accent-[#163A2C]"
                      />
                    </label>
                    <label className="block text-[#55605A]">
                      Height ({imageConfig.cropHeight}%)
                      <input
                        type="range"
                        min={30}
                        max={100 - imageConfig.cropY}
                        value={imageConfig.cropHeight}
                        onChange={(e) => updateConfig({ cropHeight: Number(e.target.value) })}
                        className="mt-1 w-full accent-[#163A2C]"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {statusMessage && (
            <p className="rounded-xl bg-[#E7EFEA] px-3 py-2 text-xs font-medium text-[#163A2C]">
              {statusMessage}
            </p>
          )}
          {errorMessage && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMessage}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
