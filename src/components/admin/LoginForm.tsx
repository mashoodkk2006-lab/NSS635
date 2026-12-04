"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LogIn, ShieldCheck } from "lucide-react";

interface LoginFormProps {
  nextPath: string;
  collegeLogoUrl: string;
  nssLogoUrl: string;
  unitName: string;
  isDefaultFallback: boolean;
}

export function LoginForm({
  nextPath,
  collegeLogoUrl,
  nssLogoUrl,
  unitName,
  isDefaultFallback,
}: LoginFormProps) {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Invalid credentials.");
        setSubmitting(false);
        return;
      }

      const safeNext = nextPath.startsWith("/admin") ? nextPath : "/admin";
      router.replace(safeNext);
      router.refresh();
    } catch {
      setError("Network error while signing in. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F5F0] px-4 py-12 text-[#1E2421]">
      <div className="w-full max-w-md rounded-3xl border border-[#E4DFD4] bg-white p-7 shadow-[0_24px_60px_-28px_rgba(22,58,44,0.22)] sm:p-9">
        <div className="flex items-center justify-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={collegeLogoUrl}
            alt="College logo"
            className="h-12 w-auto max-w-[100px] object-contain"
          />
          <div className="h-8 w-px bg-[#E4DFD4]" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={nssLogoUrl}
            alt={unitName}
            className="h-12 w-12 object-contain mix-blend-multiply"
          />
        </div>

        <div className="mt-6 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E7EFEA] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#163A2C]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
            <span>Administrator Portal</span>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#163A2C]">
            {unitName} Console
          </h1>
          <p className="mt-1.5 text-sm text-[#55605A]">
            Sign in to manage executive portfolios, portraits, and unit logos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-4">
          <div>
            <label
              htmlFor="admin-username"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#55605A]"
            >
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              className="mt-1.5 w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 px-4 py-3 text-sm text-[#1E2421] outline-none transition focus:border-[#163A2C] focus:bg-white focus:ring-2 focus:ring-[#163A2C]/15"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#55605A]"
            >
              Password
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded-xl border border-[#E4DFD4] bg-[#F7F5F0]/60 px-4 py-3 pr-10 text-sm text-[#1E2421] outline-none transition focus:border-[#163A2C] focus:bg-white focus:ring-2 focus:ring-[#163A2C]/15"
              />
              <Lock
                className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#55605A]"
                aria-hidden="true"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#163A2C] px-5 py-3 text-sm font-semibold text-[#F7F5F0] shadow-sm transition hover:bg-[#0F2A1F] disabled:cursor-not-allowed disabled:opacity-65"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {submitting ? "Signing in..." : "Sign In to Dashboard"}
          </button>
        </form>

        {isDefaultFallback && (
          <div className="mt-6 rounded-xl border border-[#B8974A]/40 bg-[#F3ECDA]/60 px-4 py-3 text-xs leading-relaxed text-[#55605A]">
            <span className="font-semibold text-[#163A2C]">Development mode:</span>{" "}
            Default credentials are configured via <code className="font-mono">ADMIN_USERNAME</code> and{" "}
            <code className="font-mono">ADMIN_PASSWORD</code> in <code className="font-mono">.env.local</code>.
          </div>
        )}
      </div>
    </div>
  );
}
