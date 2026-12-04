import { QrCode, ShieldCheck } from "lucide-react";
import { getSiteSettings } from "@/lib/db";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const settings = await getSiteSettings();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#1E2421]">
      <header className="border-b border-[#E4DFD4]/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={settings.collegeLogoUrl}
              alt={settings.collegeNameDefault}
              className="h-11 w-auto max-w-[96px] object-contain sm:h-13"
            />
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B8974A]">
                {settings.unitName}
              </p>
              <p className="text-xs font-medium text-[#163A2C] sm:text-sm">
                {settings.collegeNameDefault}
              </p>
            </div>
          </div>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.nssLogoUrl}
            alt={settings.unitName}
            className="h-11 w-11 shrink-0 object-contain mix-blend-multiply sm:h-13 sm:w-13"
          />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
        <ScrollReveal>
          <div className="rounded-3xl border border-[#E4DFD4] bg-white p-8 shadow-[0_24px_60px_-28px_rgba(22,58,44,0.2)] sm:p-12">
            <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-[#B8974A]/40 bg-[#F3ECDA]/75 px-4 py-1 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#163A2C]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
              <span>Official Digital Identity Portal</span>
            </div>

            <h1 className="mt-6 font-serif text-4xl font-semibold leading-tight text-[#163A2C] sm:text-5xl">
              {settings.unitName}
              <span className="mt-1 block text-2xl font-medium text-[#2C332F] sm:text-3xl">
                Executive Committee Portfolios
              </span>
            </h1>

            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-[#55605A] sm:text-base">
              National Service Scheme Unit 635 at {settings.collegeNameDefault} maintains verified individual digital portfolios for its Executive Committee Members and Faculty under the motto{" "}
              <span className="font-semibold text-[#163A2C]">&ldquo;Not Me But You.&rdquo;</span>
            </p>

            <div className="mx-auto mt-8 max-w-md rounded-2xl border border-[#E4DFD4] bg-[#F7F5F0] p-5 text-left">
              <div className="flex items-start gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#163A2C] text-[#F7F5F0]">
                  <QrCode className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-[#163A2C]">
                    Viewing an Executive Portfolio
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[#55605A] sm:text-sm">
                    Scan the QR code printed on an executive member&apos;s official ID card or open their personal portfolio URL to view their verified credentials and contact channels.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </main>

      <footer className="border-t border-[#E4DFD4] bg-white/60 py-5 text-center">
        <p className="px-4 text-xs tracking-wide text-[#55605A]">
          {settings.unitName} · {settings.collegeNameDefault}
        </p>
      </footer>
    </div>
  );
}
