"use client";

import { useRef, useState } from "react";
import { Check, RotateCcw, Upload } from "lucide-react";
import type { SiteSettings } from "@/types/portfolio";

interface LogoManagementPanelProps {
  settings: SiteSettings;
  onUpdated: (next: SiteSettings) => void;
}

export function LogoManagementPanel({
  settings,
  onUpdated,
}: LogoManagementPanelProps) {
  const collegeInputRef = useRef<HTMLInputElement | null>(null);
  const nssInputRef = useRef<HTMLInputElement | null>(null);

  const [unitName, setUnitName] = useState(settings.unitName);
  const [collegeNameDefault, setCollegeNameDefault] = useState(
    settings.collegeNameDefault
  );
  const [uploadingSlot, setUploadingSlot] = useState<"college" | "nss" | null>(
    null
  );
  const [savingText, setSavingText] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function uploadAndSaveLogo(slot: "college" | "nss", file: File) {
    setError(null);
    setFeedback(null);
    setUploadingSlot(slot);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "logos");

      const uploadRes = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const uploadJson = (await uploadRes.json()) as {
        url?: string;
        error?: string;
      };
      if (!uploadRes.ok || !uploadJson.url) {
        throw new Error(uploadJson.error || "Failed to upload logo.");
      }

      const patchBody =
        slot === "college"
          ? { collegeLogoUrl: uploadJson.url }
          : { nssLogoUrl: uploadJson.url };

      const saveRes = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patchBody),
      });
      const saveJson = (await saveRes.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!saveRes.ok || !saveJson.settings) {
        throw new Error(saveJson.error || "Failed to save logo setting.");
      }

      onUpdated(saveJson.settings);
      setFeedback(
        slot === "college"
          ? "Global College logo updated across all portfolios."
          : "Global NSS logo updated across all portfolios."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logo update failed.");
    } finally {
      setUploadingSlot(null);
    }
  }

  async function resetLogo(slot: "college" | "nss") {
    setError(null);
    setFeedback(null);
    const defaultUrl =
      slot === "college" ? "/logos/college-alazhar.png" : "/logos/nss-official.png";

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          slot === "college"
            ? { collegeLogoUrl: defaultUrl }
            : { nssLogoUrl: defaultUrl }
        ),
      });
      const data = (await res.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || "Reset failed.");
      }
      onUpdated(data.settings);
      setFeedback("Restored default institutional emblem.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed.");
    }
  }

  async function saveUnitDetails(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFeedback(null);
    setSavingText(true);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitName, collegeNameDefault }),
      });
      const data = (await res.json()) as {
        settings?: SiteSettings;
        error?: string;
      };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || "Failed to save unit details.");
      }
      onUpdated(data.settings);
      setFeedback("Institutional header defaults updated.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSavingText(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Header Alignment Preview */}
      <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-xs sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B8974A]">
          Header Alignment Preview
        </p>
        <p className="mt-1 text-xs text-[#55605A]">
          With a Flagship logo, NSS sits in the centre. When no Flagship logo is selected (students without a flagship or faculty), NSS automatically moves to the right.
        </p>

        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-[#E4DFD4] bg-white px-4 py-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#55605A]">
              3-Logo Mode (With Flagship Logo)
            </p>
            <div className="grid grid-cols-3 items-center gap-3">
              <div className="flex justify-start">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.collegeLogoUrl}
                  alt="College logo preview"
                  className="h-11 w-auto max-w-[90px] object-contain"
                />
              </div>

              <div className="flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.nssLogoUrl}
                  alt="NSS logo preview"
                  className="h-11 w-11 object-contain mix-blend-multiply"
                />
              </div>

              <div className="flex justify-end">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-dashed border-[#B8974A]/60 bg-[#F7F5F0] px-1 text-center text-[10px] font-semibold text-[#55605A]">
                  Flagship
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E4DFD4] bg-white px-4 py-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-[#55605A]">
              2-Logo Mode (No Flagship Logo / Faculty)
            </p>
            <div className="flex items-center justify-between gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.collegeLogoUrl}
                alt="College logo preview"
                className="h-11 w-auto max-w-[90px] object-contain"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.nssLogoUrl}
                alt="NSS logo preview"
                className="h-11 w-11 object-contain mix-blend-multiply"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Global Logo Upload Cards */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-xs sm:p-6">
          <h3 className="font-serif text-xl font-semibold text-[#163A2C]">
            College Logo (Left)
          </h3>
          <p className="mt-1 text-xs text-[#55605A]">
            Supports PNG, JPG, WebP, or SVG. Recommended square transparent PNG or crisp SVG.
          </p>

          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.collegeLogoUrl}
                alt="Current college logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="flex flex-col gap-2">
              <input
                ref={collegeInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAndSaveLogo("college", f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={uploadingSlot === "college"}
                onClick={() => collegeInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#0F2A1F] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingSlot === "college" ? "Uploading..." : "Upload College Logo"}
              </button>
              <button
                type="button"
                onClick={() => resetLogo("college")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55605A] hover:text-[#163A2C]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore default emblem
              </button>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-xs sm:p-6">
          <h3 className="font-serif text-xl font-semibold text-[#163A2C]">
            NSS Unit Logo (Centre)
          </h3>
          <p className="mt-1 text-xs text-[#55605A]">
            Displayed prominently in the centre of every executive portfolio header.
          </p>

          <div className="mt-4 flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-[#B8974A]/45 bg-[#F7F5F0] p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.nssLogoUrl}
                alt="Current NSS logo"
                className="h-full w-full object-contain mix-blend-multiply"
              />
            </div>

            <div className="flex flex-col gap-2">
              <input
                ref={nssInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) uploadAndSaveLogo("nss", f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={uploadingSlot === "nss"}
                onClick={() => nssInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-4 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#0F2A1F] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingSlot === "nss" ? "Uploading..." : "Upload NSS Logo"}
              </button>
              <button
                type="button"
                onClick={() => resetLogo("nss")}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55605A] hover:text-[#163A2C]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Restore default emblem
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Institutional Defaults */}
      <form
        onSubmit={saveUnitDetails}
        className="rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-xs sm:p-6"
      >
        <h3 className="font-serif text-xl font-semibold text-[#163A2C]">
          Institutional Defaults
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#55605A]">
              NSS Unit Name
            </label>
            <input
              type="text"
              required
              value={unitName}
              onChange={(e) => setUnitName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#55605A]">
              Default College Name
            </label>
            <input
              type="text"
              required
              value={collegeNameDefault}
              onChange={(e) => setCollegeNameDefault(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
            />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-end">
          <button
            type="submit"
            disabled={savingText}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] hover:bg-[#0F2A1F] disabled:opacity-60"
          >
            <Check className="h-3.5 w-3.5" />
            {savingText ? "Saving..." : "Save Institutional Defaults"}
          </button>
        </div>
      </form>

      {feedback && (
        <div className="rounded-xl bg-[#E7EFEA] px-4 py-3 text-xs font-medium text-[#163A2C]">
          {feedback}
        </div>
      )}
      {error && (
        <div className="rounded-xl bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
