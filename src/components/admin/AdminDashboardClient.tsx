"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Copy,
  Edit3,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  LogOut,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type { Executive, SiteSettings } from "@/types/portfolio";
import { ExecutiveFormModal } from "@/components/admin/ExecutiveFormModal";
import { LogoManagementPanel } from "@/components/admin/LogoManagementPanel";
import { ExecutivePortfolioView } from "@/components/portfolio/ExecutivePortfolioView";

interface AdminDashboardClientProps {
  initialExecutives: Executive[];
  initialSettings: SiteSettings;
  adminUsername: string;
  bgRemovalConfigured: boolean;
}

export function AdminDashboardClient({
  initialExecutives,
  initialSettings,
  adminUsername,
  bgRemovalConfigured,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [executives, setExecutives] = useState<Executive[]>(initialExecutives);
  const [settings, setSettings] = useState<SiteSettings>(initialSettings);
  const [activeTab, setActiveTab] = useState<"executives" | "logos">("executives");

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");

  const [editingExecutive, setEditingExecutive] = useState<Executive | null>(null);
  const [creatingNew, setCreatingNew] = useState(false);
  const [previewingExecutive, setPreviewingExecutive] = useState<Executive | null>(null);
  const [deletingExecutive, setDeletingExecutive] = useState<Executive | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const stats = useMemo(() => {
    const published = executives.filter((e) => e.status === "published").length;
    const draft = executives.length - published;
    return { total: executives.length, published, draft };
  }, [executives]);

  const filteredExecutives = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return executives.filter((exec) => {
      if (statusFilter !== "all" && exec.status !== statusFilter) return false;
      if (!q) return true;
      return (
        exec.fullName.toLowerCase().includes(q) ||
        exec.designation.toLowerCase().includes(q) ||
        exec.department.toLowerCase().includes(q) ||
        (exec.flagshipName ?? "").toLowerCase().includes(q) ||
        exec.slug.toLowerCase().includes(q)
      );
    });
  }, [executives, searchQuery, statusFilter]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }

  async function handleCopyLink(exec: Executive) {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/executive/${exec.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(exec.id);
      showToast(`Copied ${url}`);
      setTimeout(() => {
        setCopiedId((curr) => (curr === exec.id ? null : curr));
      }, 2000);
    } catch {
      showToast(url);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingExecutive) return;
    setDeletingBusy(true);
    try {
      const res = await fetch(`/api/admin/executives/${deletingExecutive.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete executive.");
      setExecutives((prev) => prev.filter((e) => e.id !== deletingExecutive.id));
      showToast(`Removed ${deletingExecutive.fullName}.`);
      setDeletingExecutive(null);
    } catch {
      showToast("Could not delete executive profile.");
    } finally {
      setDeletingBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E2421]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#E4DFD4] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-[#B8974A]/45 bg-[#F7F5F0] p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={settings.nssLogoUrl}
                alt={settings.unitName}
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B8974A]">
                {settings.unitName} Admin
              </p>
              <h1 className="font-serif text-lg font-semibold leading-tight text-[#163A2C] sm:text-xl">
                Executive Portfolio Console
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden rounded-full bg-[#E7EFEA] px-3 py-1 text-xs font-medium text-[#163A2C] sm:inline-block">
              Signed in as {adminUsername}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E4DFD4] bg-white px-3 py-2 text-xs font-semibold text-[#55605A] transition hover:border-[#163A2C] hover:text-[#163A2C]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-2 border-t border-[#E4DFD4]/60 px-4 py-2 sm:px-6">
          <button
            type="button"
            onClick={() => setActiveTab("executives")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "executives"
                ? "bg-[#163A2C] text-[#F7F5F0]"
                : "text-[#55605A] hover:bg-[#F7F5F0] hover:text-[#163A2C]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Executives ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("logos")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              activeTab === "logos"
                ? "bg-[#163A2C] text-[#F7F5F0]"
                : "text-[#55605A] hover:bg-[#F7F5F0] hover:text-[#163A2C]"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Logo Management
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {activeTab === "executives" ? (
          <div className="space-y-6">
            {/* Overview Stats */}
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              <div className="rounded-2xl border border-[#E4DFD4] bg-white p-4 shadow-xs sm:p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#55605A] sm:text-xs">
                  Total Members
                </p>
                <p className="mt-1.5 font-serif text-3xl font-semibold text-[#163A2C] sm:text-4xl">
                  {stats.total}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4DFD4] bg-white p-4 shadow-xs sm:p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#55605A] sm:text-xs">
                  Published
                </p>
                <p className="mt-1.5 font-serif text-3xl font-semibold text-[#163A2C] sm:text-4xl">
                  {stats.published}
                </p>
              </div>
              <div className="rounded-2xl border border-[#E4DFD4] bg-white p-4 shadow-xs sm:p-5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#55605A] sm:text-xs">
                  Drafts
                </p>
                <p className="mt-1.5 font-serif text-3xl font-semibold text-[#B8974A] sm:text-4xl">
                  {stats.draft}
                </p>
              </div>
            </div>

            {/* Search + Filter + Add Action */}
            <div className="flex flex-col gap-3 rounded-2xl border border-[#E4DFD4] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#55605A]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name, designation, department, flagship, or slug..."
                    className="w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-[#163A2C] focus:bg-white"
                  />
                </div>

                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | "published" | "draft")
                  }
                  aria-label="Filter by status"
                  className="rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 px-3.5 py-2.5 text-xs font-semibold text-[#163A2C] outline-none focus:border-[#163A2C]"
                >
                  <option value="all">All Statuses</option>
                  <option value="published">Published Only</option>
                  <option value="draft">Drafts Only</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setCreatingNew(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#163A2C] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0] shadow-xs transition hover:bg-[#0F2A1F]"
              >
                <UserPlus className="h-4 w-4" />
                Add Executive
              </button>
            </div>

            {/* Empty State */}
            {filteredExecutives.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-[#E4DFD4] bg-white p-10 text-center">
                <p className="font-serif text-2xl font-semibold text-[#163A2C]">
                  No Matching Executives
                </p>
                <p className="mt-1.5 text-sm text-[#55605A]">
                  {executives.length === 0
                    ? "Create your first executive portfolio to generate their unique URL."
                    : "Adjust your search filter or add a new executive member."}
                </p>
                <button
                  type="button"
                  onClick={() => setCreatingNew(true)}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#163A2C] px-4 py-2.5 text-xs font-semibold text-[#F7F5F0]"
                >
                  <Plus className="h-4 w-4" />
                  Create Executive Profile
                </button>
              </div>
            ) : (
              /* Responsive Executive Cards Grid */
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredExecutives.map((exec) => {
                  const isCopied = copiedId === exec.id;
                  const initials = exec.fullName
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase() ?? "")
                    .join("");

                  return (
                    <article
                      key={exec.id}
                      className="flex flex-col justify-between rounded-2xl border border-[#E4DFD4] bg-white p-4 shadow-[0_10px_28px_-22px_rgba(22,58,44,0.2)] transition hover:border-[#163A2C]/35 sm:p-5"
                    >
                      <div>
                        <div className="flex items-start gap-3.5">
                          {/* Portrait Thumbnail */}
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0]">
                            {exec.profileImageUrl ? (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={exec.profileImageUrl}
                                alt={exec.fullName}
                                className="h-full w-full object-cover object-top"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[#163A2C] font-serif text-lg font-semibold text-[#F7F5F0]">
                                {initials}
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h2 className="truncate font-serif text-xl font-semibold text-[#163A2C]">
                                {exec.fullName}
                              </h2>
                              <span
                                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                                  exec.status === "published"
                                    ? "bg-[#E7EFEA] text-[#163A2C]"
                                    : "bg-[#F3ECDA] text-[#8E6F2B]"
                                }`}
                              >
                                {exec.status}
                              </span>
                            </div>

                            <p className="truncate text-xs font-semibold text-[#B8974A]">
                              {exec.designation}
                            </p>
                            <p className="mt-1 truncate text-xs text-[#55605A]">
                              {exec.department}
                              {exec.semester ? ` · ${exec.semester}` : ""}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-[#E4DFD4]/80 bg-[#F7F5F0]/70 px-3 py-2 text-xs">
                          <div className="flex min-w-0 items-center gap-2">
                            {exec.flagshipLogoUrl && (
                              /* eslint-disable-next-line @next/next/no-img-element */
                              <img
                                src={exec.flagshipLogoUrl}
                                alt={exec.flagshipName || "Flagship logo"}
                                className="h-5 w-5 shrink-0 object-contain"
                              />
                            )}
                            <span className="truncate font-medium text-[#163A2C]">
                              {exec.flagshipName || "No Flagship / Faculty"}
                            </span>
                          </div>
                          <span className="shrink-0 font-mono text-[11px] text-[#55605A]">
                            /{exec.slug}
                          </span>
                        </div>
                      </div>

                      {/* Card Actions */}
                      <div className="mt-4 grid grid-cols-4 gap-1.5 border-t border-[#E4DFD4]/70 pt-3">
                        <button
                          type="button"
                          onClick={() => setEditingExecutive(exec)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E4DFD4] bg-white py-2 text-xs font-semibold text-[#163A2C] hover:border-[#163A2C] hover:bg-[#E7EFEA]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setPreviewingExecutive(exec)}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#E4DFD4] bg-white py-2 text-xs font-semibold text-[#163A2C] hover:border-[#163A2C] hover:bg-[#E7EFEA]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopyLink(exec)}
                          className={`inline-flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                            isCopied
                              ? "border-[#163A2C] bg-[#163A2C] text-[#F7F5F0]"
                              : "border-[#E4DFD4] bg-white text-[#163A2C] hover:border-[#163A2C] hover:bg-[#E7EFEA]"
                          }`}
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          <span>{isCopied ? "Copied" : "Copy"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeletingExecutive(exec)}
                          aria-label={`Delete ${exec.fullName}`}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-white py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="sr-only sm:not-sr-only">Delete</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <LogoManagementPanel
            settings={settings}
            onUpdated={(next) => {
              setSettings(next);
              showToast("Global institutional logos updated.");
            }}
          />
        )}
      </main>

      {/* Create / Edit Modal */}
      {(creatingNew || editingExecutive) && (
        <ExecutiveFormModal
          executive={editingExecutive}
          settings={settings}
          bgRemovalConfigured={bgRemovalConfigured}
          onClose={() => {
            setCreatingNew(false);
            setEditingExecutive(null);
          }}
          onSaved={(saved, isNew) => {
            if (isNew) {
              setExecutives((prev) => [...prev, saved]);
              showToast(`Created portfolio /executive/${saved.slug}`);
            } else {
              setExecutives((prev) =>
                prev.map((item) => (item.id === saved.id ? saved : item))
              );
              showToast(`Updated ${saved.fullName}.`);
            }
            setCreatingNew(false);
            setEditingExecutive(null);
          }}
        />
      )}

      {/* Preview Modal */}
      {previewingExecutive && (
        <div className="fixed inset-0 z-50 flex flex-col bg-[#F7F5F0]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4DFD4] bg-[#163A2C] px-4 py-3 text-[#F7F5F0] sm:px-6">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#B8974A]">
                Portfolio Preview ({previewingExecutive.status})
              </p>
              <p className="font-mono text-xs sm:text-sm">
                /executive/{previewingExecutive.slug}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={`/executive/${previewingExecutive.slug}${
                  previewingExecutive.status === "draft" ? "?preview=1" : ""
                }`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open Public URL
              </a>
              <button
                type="button"
                onClick={() => setPreviewingExecutive(null)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-[#163A2C]"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            <ExecutivePortfolioView
              executive={previewingExecutive}
              settings={settings}
            />
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingExecutive && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F2A1F]/65 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-xl">
            <h2 className="font-serif text-2xl font-semibold text-[#163A2C]">
              Delete Executive Profile?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#55605A]">
              Are you sure you want to permanently remove{" "}
              <span className="font-semibold text-[#1E2421]">
                {deletingExecutive.fullName}
              </span>{" "}
              (<code className="font-mono text-xs">/executive/{deletingExecutive.slug}</code>)?
              Any external QR code pointing to this URL will return a 404 page.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingBusy}
                onClick={() => setDeletingExecutive(null)}
                className="rounded-xl border border-[#E4DFD4] px-4 py-2 text-xs font-semibold text-[#55605A] hover:bg-[#F7F5F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60"
              >
                {deletingBusy ? "Deleting..." : "Confirm Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#163A2C] px-4 py-2.5 text-xs font-medium text-[#F7F5F0] shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
