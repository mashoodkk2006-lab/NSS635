"use client";

import { useRef, useState } from "react";
import {
  Award,
  Check,
  Lock,
  Plus,
  Save,
  Trash2,
  Unlock,
  Upload,
  X,
} from "lucide-react";
import {
  DEFAULT_IMAGE_CONFIG,
  type AchievementInput,
  type Executive,
  type ExecutiveStatus,
  type ImageConfig,
  type SiteSettings,
} from "@/types/portfolio";
import { normalizeSlug } from "@/lib/slug";
import { ProfileImageEditor } from "@/components/admin/ProfileImageEditor";
import { ExecutivePortfolioView } from "@/components/portfolio/ExecutivePortfolioView";

interface ExecutiveFormModalProps {
  executive: Executive | null;
  settings: SiteSettings;
  bgRemovalConfigured: boolean;
  onClose: () => void;
  onSaved: (saved: Executive, isNew: boolean) => void;
}

const FLAGSHIP_PRESETS = [
  { label: "Punarjani", url: "/logos/flagship-punarjani.svg" },
  { label: "Energy Cell", url: "/logos/flagship-energy.svg" },
  { label: "Blood Cell", url: "/logos/flagship-blood.svg" },
  { label: "Haritha Campus", url: "/logos/flagship-haritha.svg" },
  { label: "Tech Wing", url: "/logos/flagship-tech.svg" },
  { label: "Arogyam", url: "/logos/flagship-arogyam.svg" },
];

export function ExecutiveFormModal({
  executive,
  settings,
  bgRemovalConfigured,
  onClose,
  onSaved,
}: ExecutiveFormModalProps) {
  const isEditing = Boolean(executive);
  const flagshipFileRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState(executive?.fullName ?? "");
  const [slug, setSlug] = useState(executive?.slug ?? "");
  const [slugLocked, setSlugLocked] = useState(isEditing);
  const [designation, setDesignation] = useState(executive?.designation ?? "");
  const [collegeName, setCollegeName] = useState(
    executive?.collegeName ?? settings.collegeNameDefault
  );
  const [department, setDepartment] = useState(executive?.department ?? "");
  const [semester, setSemester] = useState(executive?.semester ?? "");
  const [flagshipName, setFlagshipName] = useState(executive?.flagshipName ?? "");
  const [flagshipLogoUrl, setFlagshipLogoUrl] = useState<string | null>(
    executive?.flagshipLogoUrl ?? null
  );
  const [bio, setBio] = useState(executive?.bio ?? "");
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(
    executive?.profileImageUrl ?? null
  );
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(
    executive?.originalImageUrl ?? null
  );
  const [imageConfig, setImageConfig] = useState<ImageConfig>(
    executive?.imageConfig ?? { ...DEFAULT_IMAGE_CONFIG }
  );

  const [phone, setPhone] = useState(executive?.phone ?? "");
  const [whatsapp, setWhatsapp] = useState(executive?.whatsapp ?? "");
  const [instagramUrl, setInstagramUrl] = useState(executive?.instagramUrl ?? "");
  const [linkedinUrl, setLinkedinUrl] = useState(executive?.linkedinUrl ?? "");
  const [status, setStatus] = useState<ExecutiveStatus>(
    executive?.status ?? "published"
  );

  const [achievements, setAchievements] = useState<AchievementInput[]>(
    executive?.achievements.map((a) => ({
      id: a.id,
      title: a.title,
      description: a.description ?? "",
      dateOrYear: a.dateOrYear ?? "",
      imageUrl: a.imageUrl,
    })) ?? []
  );

  const [uploadingFlagship, setUploadingFlagship] = useState(false);
  const [uploadingAchIdx, setUploadingAchIdx] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(false);

  function handleFullNameChange(value: string) {
    setFullName(value);
    if (!isEditing && !slugLocked) {
      setSlug(normalizeSlug(value));
    }
  }

  async function handleUploadFlagshipLogo(file: File) {
    setError(null);
    setUploadingFlagship(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "logos");
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed.");
      setFlagshipLogoUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logo upload failed.");
    } finally {
      setUploadingFlagship(false);
    }
  }

  async function handleUploadAchievementImage(idx: number, file: File) {
    setError(null);
    setUploadingAchIdx(idx);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("category", "achievements");
      const res = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Upload failed.");

      setAchievements((prev) =>
        prev.map((item, i) => (i === idx ? { ...item, imageUrl: data.url! } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Achievement image upload failed.");
    } finally {
      setUploadingAchIdx(null);
    }
  }

  function addAchievement() {
    setAchievements((prev) => [
      ...prev,
      { title: "", description: "", dateOrYear: "", imageUrl: null },
    ]);
  }

  function removeAchievement(idx: number) {
    setAchievements((prev) => prev.filter((_, i) => i !== idx));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        slug: slug.trim() || undefined,
        fullName,
        designation,
        collegeName,
        department,
        semester,
        flagshipName,
        flagshipLogoUrl,
        bio,
        profileImageUrl,
        originalImageUrl,
        imageConfig,
        phone,
        whatsapp,
        instagramUrl,
        linkedinUrl,
        status,
        achievements: achievements
          .filter((a) => a.title.trim().length > 0)
          .map((a) => ({
            id: a.id,
            title: a.title.trim(),
            description: a.description?.trim() || null,
            dateOrYear: a.dateOrYear?.trim() || null,
            imageUrl: a.imageUrl || null,
          })),
      };

      const endpoint = executive
        ? `/api/admin/executives/${executive.id}`
        : "/api/admin/executives";
      const method = executive ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { executive?: Executive; error?: string };
      if (!res.ok || !data.executive) {
        throw new Error(data.error || "Failed to save executive profile.");
      }

      onSaved(data.executive, !executive);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed.");
      setSaving(false);
    }
  }

  const previewExecutive: Executive = {
    id: executive?.id ?? "preview",
    slug: slug || normalizeSlug(fullName || "executive"),
    fullName: fullName || "Executive Name",
    designation: designation || "Executive Designation",
    collegeName: collegeName || settings.collegeNameDefault,
    department: department || "Department",
    semester: semester.trim() || null,
    flagshipName: flagshipName.trim() || null,
    flagshipLogoUrl,
    bio: bio || null,
    profileImageUrl,
    originalImageUrl,
    imageConfig,
    phone: phone || null,
    whatsapp: whatsapp || null,
    instagramUrl: instagramUrl || null,
    linkedinUrl: linkedinUrl || null,
    status,
    displayOrder: executive?.displayOrder ?? 0,
    createdAt: executive?.createdAt ?? "",
    updatedAt: executive?.updatedAt ?? "",
    achievements: achievements
      .filter((a) => a.title.trim())
      .map((a, idx) => ({
        id: a.id || `ach-${idx}`,
        executiveId: executive?.id ?? "preview",
        title: a.title,
        description: a.description || null,
        dateOrYear: a.dateOrYear || null,
        imageUrl: a.imageUrl || null,
        sortOrder: idx,
        createdAt: "",
      })),
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#0F2A1F]/65 p-0 backdrop-blur-xs sm:p-4 md:p-6">
      <div className="relative my-auto flex w-full max-w-4xl flex-col overflow-hidden bg-white shadow-2xl sm:rounded-3xl sm:border sm:border-[#E4DFD4]">
        {/* Sticky Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E4DFD4] bg-white/95 px-4 py-3.5 backdrop-blur-sm sm:px-6">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B8974A]">
              {isEditing ? "Edit Executive Profile" : "New Executive Profile"}
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#163A2C] sm:text-2xl">
              {fullName || "Create Member Portfolio"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E4DFD4] text-[#55605A] hover:bg-[#F7F5F0] hover:text-[#163A2C]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-4 sm:p-6">
          {/* 1. Profile Image Studio */}
          <ProfileImageEditor
            fullName={fullName}
            profileImageUrl={profileImageUrl}
            originalImageUrl={originalImageUrl}
            imageConfig={imageConfig}
            bgRemovalConfigured={bgRemovalConfigured}
            onChange={(next) => {
              setProfileImageUrl(next.profileImageUrl);
              setOriginalImageUrl(next.originalImageUrl);
              setImageConfig(next.imageConfig);
            }}
            onOpenPortfolioPreview={() => setShowLivePreview(true)}
          />

          {/* 2. Basic Details */}
          <section className="rounded-2xl border border-[#E4DFD4] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#163A2C]">
                Executive Identity &amp; Academic Details
              </h3>
              <button
                type="button"
                onClick={() => {
                  setSemester("");
                  setFlagshipName("");
                  setFlagshipLogoUrl(null);
                }}
                className="rounded-lg border border-[#E4DFD4] bg-[#F7F5F0] px-2.5 py-1 text-[11px] font-semibold text-[#163A2C] hover:border-[#163A2C]"
              >
                Faculty Mode (Clear Semester &amp; Flagship)
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => handleFullNameChange(e.target.value)}
                  placeholder="e.g., Mashood P M"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Designation / Executive Position *
                </label>
                <input
                  type="text"
                  required
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Volunteer Secretary"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#55605A]">
                  College Name *
                </label>
                <input
                  type="text"
                  required
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Department *
                </label>
                <input
                  type="text"
                  required
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science & Engineering"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#55605A]">
                    Semester (Optional)
                  </label>
                  {semester && (
                    <button
                      type="button"
                      onClick={() => setSemester("")}
                      className="text-[11px] font-medium text-[#55605A] hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  placeholder="Leave blank for faculty (e.g., S7)"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#55605A]">
                    Flagship / UC Name (Optional)
                  </label>
                  {flagshipName && (
                    <button
                      type="button"
                      onClick={() => setFlagshipName("")}
                      className="text-[11px] font-medium text-[#55605A] hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  value={flagshipName}
                  onChange={(e) => setFlagshipName(e.target.value)}
                  placeholder="Leave blank if not applicable"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Profile Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ExecutiveStatus)}
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                >
                  <option value="published">Published (Live on QR URL)</option>
                  <option value="draft">Draft (Hidden from Public)</option>
                </select>
              </div>

              {/* Stable Portfolio Slug */}
              <div className="sm:col-span-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-[#55605A]">
                    Unique Portfolio URL Slug
                  </label>
                  {isEditing && (
                    <button
                      type="button"
                      onClick={() => setSlugLocked((v) => !v)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#163A2C] hover:underline"
                    >
                      {slugLocked ? (
                        <>
                          <Lock className="h-3 w-3" /> Unlock to change slug
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3 w-3" /> Lock slug
                        </>
                      )}
                    </button>
                  )}
                </div>
                <div className="mt-1.5 flex items-center rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5">
                  <span className="text-xs text-[#55605A] select-none">/executive/</span>
                  <input
                    type="text"
                    readOnly={slugLocked}
                    value={slug}
                    onChange={(e) => setSlug(normalizeSlug(e.target.value))}
                    placeholder="auto-generated-from-name"
                    className={`w-full bg-transparent py-2.5 pl-0.5 font-mono text-sm outline-none ${
                      slugLocked ? "text-[#55605A]" : "text-[#163A2C]"
                    }`}
                  />
                </div>
                <p className="mt-1 text-[11px] text-[#55605A]">
                  {isEditing
                    ? "Slug stays stable when editing name so printed ID card QR codes keep working."
                    : "Leave as generated or customize before creating."}
                </p>
              </div>
            </div>
          </section>

          {/* 3. Flagship / UC Logo Selector */}
          <section className="rounded-2xl border border-[#E4DFD4] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#163A2C]">
                  Flagship / UC Header Logo (Optional)
                </h3>
                <p className="text-xs text-[#55605A]">
                  If none is selected, the NSS logo moves to the right side of the header (recommended for faculty or volunteers without a flagship logo).
                </p>
              </div>

              <input
                ref={flagshipFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadFlagshipLogo(f);
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                disabled={uploadingFlagship}
                onClick={() => flagshipFileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-3.5 py-2 text-xs font-semibold text-[#F7F5F0] hover:bg-[#0F2A1F] disabled:opacity-60"
              >
                <Upload className="h-3.5 w-3.5" />
                {uploadingFlagship ? "Uploading..." : "Upload Custom Logo"}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setFlagshipLogoUrl(null)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                  !flagshipLogoUrl
                    ? "border-[#163A2C] bg-[#E7EFEA] text-[#163A2C]"
                    : "border-[#E4DFD4] bg-[#F7F5F0]/60 text-[#55605A] hover:border-[#163A2C]/40"
                }`}
              >
                <span>None (NSS on Right)</span>
                {!flagshipLogoUrl && <Check className="h-3.5 w-3.5 text-[#163A2C]" />}
              </button>

              {FLAGSHIP_PRESETS.map((preset) => {
                const active = flagshipLogoUrl === preset.url;
                return (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setFlagshipLogoUrl(preset.url)}
                    className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                      active
                        ? "border-[#163A2C] bg-[#E7EFEA] text-[#163A2C]"
                        : "border-[#E4DFD4] bg-[#F7F5F0]/60 text-[#55605A] hover:border-[#163A2C]/40"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={preset.url}
                      alt={preset.label}
                      className="h-6 w-6 object-contain"
                    />
                    <span>{preset.label}</span>
                    {active && <Check className="h-3.5 w-3.5 text-[#163A2C]" />}
                  </button>
                );
              })}

              {flagshipLogoUrl &&
                !FLAGSHIP_PRESETS.some((p) => p.url === flagshipLogoUrl) && (
                  <div className="flex items-center gap-2 rounded-xl border border-[#163A2C] bg-[#E7EFEA] px-3 py-2 text-xs font-medium text-[#163A2C]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={flagshipLogoUrl}
                      alt="Custom flagship logo"
                      className="h-6 w-6 object-contain"
                    />
                    <span>Custom Upload</span>
                  </div>
                )}

              {flagshipLogoUrl && (
                <button
                  type="button"
                  onClick={() => setFlagshipLogoUrl(null)}
                  className="text-xs font-medium text-red-700 hover:underline"
                >
                  Clear logo
                </button>
              )}
            </div>
          </section>

          {/* 4. Bio */}
          <section className="rounded-2xl border border-[#E4DFD4] bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-[#163A2C]">
              Short Bio / About Me
            </h3>
            <textarea
              rows={4}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a concise, dignified biography highlighting their NSS leadership and community focus..."
              className="mt-3 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm leading-relaxed outline-none focus:border-[#163A2C] focus:bg-white"
            />
          </section>

          {/* 5. Contact & Social Links */}
          <section className="rounded-2xl border border-[#E4DFD4] bg-white p-4 sm:p-5">
            <h3 className="text-sm font-semibold text-[#163A2C]">
              Contact &amp; Social Links
            </h3>
            <p className="mt-1 text-xs text-[#55605A]">
              Only icon buttons are shown on the public portfolio for links entered here. Phone numbers, WhatsApp numbers, and URLs are never displayed as text.
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 9876543210"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  WhatsApp Number or wa.me Link
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="919876543210"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  Instagram URL
                </label>
                <input
                  type="text"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://instagram.com/username"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#55605A]">
                  LinkedIn URL
                </label>
                <input
                  type="text"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/username"
                  className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                />
              </div>
            </div>
          </section>

          {/* 6. Achievements */}
          <section className="rounded-2xl border border-[#E4DFD4] bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-semibold text-[#163A2C]">
                  <Award className="h-4 w-4 text-[#B8974A]" />
                  Achievements (Optional)
                </h3>
                <p className="text-xs text-[#55605A]">
                  If none are added, the Achievements section stays completely hidden on the public page.
                </p>
              </div>
              <button
                type="button"
                onClick={addAchievement}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#163A2C]/25 bg-[#E7EFEA] px-3.5 py-2 text-xs font-semibold text-[#163A2C] hover:bg-[#163A2C] hover:text-[#F7F5F0]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Achievement
              </button>
            </div>

            {achievements.length > 0 && (
              <div className="mt-4 space-y-4">
                {achievements.map((ach, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 p-3.5 sm:p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#B8974A]">
                        Achievement #{idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeAchievement(idx)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-red-700 hover:underline"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Remove
                      </button>
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="sm:col-span-2">
                        <input
                          type="text"
                          required
                          value={ach.title}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, title: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Achievement title *"
                          className="w-full rounded-xl border border-[#E4DFD4] bg-white px-3 py-2 text-sm outline-none focus:border-[#163A2C]"
                        />
                      </div>
                      <div>
                        <input
                          type="text"
                          value={ach.dateOrYear ?? ""}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, dateOrYear: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="Date or Year (e.g. 2025)"
                          className="w-full rounded-xl border border-[#E4DFD4] bg-white px-3 py-2 text-sm outline-none focus:border-[#163A2C]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <textarea
                          rows={2}
                          value={ach.description ?? ""}
                          onChange={(e) =>
                            setAchievements((prev) =>
                              prev.map((item, i) =>
                                i === idx
                                  ? { ...item, description: e.target.value }
                                  : item
                              )
                            )
                          }
                          placeholder="Optional description"
                          className="w-full rounded-xl border border-[#E4DFD4] bg-white px-3 py-2 text-sm outline-none focus:border-[#163A2C]"
                        />
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4DFD4] bg-white px-3 py-1.5 text-xs font-medium text-[#163A2C] hover:border-[#163A2C]">
                        <Upload className="h-3.5 w-3.5" />
                        {uploadingAchIdx === idx
                          ? "Uploading..."
                          : ach.imageUrl
                            ? "Replace Image"
                            : "Optional Image"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadAchievementImage(idx, f);
                            e.target.value = "";
                          }}
                        />
                      </label>

                      {ach.imageUrl && (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={ach.imageUrl}
                            alt="Achievement thumbnail"
                            className="h-10 w-14 rounded-lg border border-[#E4DFD4] object-cover"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setAchievements((prev) =>
                                prev.map((item, i) =>
                                  i === idx ? { ...item, imageUrl: null } : item
                                )
                              )
                            }
                            className="text-xs text-red-700 hover:underline"
                          >
                            Remove image
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          {/* Sticky Footer Actions */}
          <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-3 border-t border-[#E4DFD4] bg-white/95 py-3.5 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setShowLivePreview(true)}
              className="rounded-xl border border-[#E4DFD4] bg-white px-4 py-2.5 text-xs font-semibold text-[#163A2C] hover:border-[#163A2C]"
            >
              Preview Portfolio
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E4DFD4] px-4 py-2.5 text-xs font-semibold text-[#55605A] hover:bg-[#F7F5F0]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-5 py-2.5 text-xs font-semibold text-[#F7F5F0] shadow-sm hover:bg-[#0F2A1F] disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : "Create Executive"}
            </button>
          </div>
        </form>
      </div>

      {/* Live Portfolio Preview Overlay */}
      {showLivePreview && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-[#F7F5F0]">
          <div className="flex items-center justify-between border-b border-[#E4DFD4] bg-[#163A2C] px-4 py-3 text-[#F7F5F0] sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#B8974A]">
                Live Portfolio Preview
              </p>
              <p className="text-xs sm:text-sm">
                /executive/{previewExecutive.slug}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowLivePreview(false)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
            >
              <X className="h-4 w-4" />
              Back to Editor
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ExecutivePortfolioView
              executive={previewExecutive}
              settings={settings}
            />
          </div>
        </div>
      )}
    </div>
  );
}
