import { Award, Building2, Calendar, Flag, GraduationCap, Layers } from "lucide-react";
import type { Executive, SiteSettings } from "@/types/portfolio";
import { PortraitFrame } from "@/components/portfolio/PortraitFrame";
import { SocialIcons } from "@/components/portfolio/SocialIcons";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

interface ExecutivePortfolioViewProps {
  executive: Executive;
  settings: SiteSettings;
}

export function ExecutivePortfolioView({
  executive,
  settings,
}: ExecutivePortfolioViewProps) {
  const hasAchievements = executive.achievements.length > 0;
  const hasBio = Boolean(executive.bio && executive.bio.trim().length > 0);
  const hasFlagshipLogo = Boolean(executive.flagshipLogoUrl);
  const hasSemester = Boolean(executive.semester && executive.semester.trim().length > 0);
  const hasFlagshipName = Boolean(
    executive.flagshipName && executive.flagshipName.trim().length > 0
  );
  const hasContact = Boolean(
    executive.instagramUrl ||
      executive.linkedinUrl ||
      executive.whatsapp ||
      executive.phone
  );

  return (
    <div className="min-h-screen bg-[#F7F5F0] text-[#1E2421]">
      {/* 1. Institutional Branding Header */}
      <header className="border-b border-[#E4DFD4]/80 bg-white/90 backdrop-blur-sm">
        <div className="mx-auto max-w-4xl px-4 py-3 sm:px-6 sm:py-3.5">
          {hasFlagshipLogo ? (
            /* 3-Logo Layout: College Left · NSS Centre · Flagship Right */
            <div className="grid grid-cols-3 items-center gap-2 sm:gap-6">
              <div className="flex items-center justify-start">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.collegeLogoUrl}
                  alt={executive.collegeName}
                  className="h-12 w-auto max-w-[90px] object-contain sm:h-14 sm:max-w-[120px]"
                />
              </div>

              <div className="flex items-center justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.nssLogoUrl}
                  alt={settings.unitName}
                  className="h-12 w-12 object-contain sm:h-14 sm:w-14 mix-blend-multiply"
                />
              </div>

              <div className="flex items-center justify-end">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={executive.flagshipLogoUrl!}
                  alt={executive.flagshipName || "Flagship Logo"}
                  className="h-12 w-12 object-contain sm:h-14 sm:w-14"
                />
              </div>
            </div>
          ) : (
            /* 2-Logo Layout (No Flagship Logo): College Left · NSS Right */
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center justify-start">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.collegeLogoUrl}
                  alt={executive.collegeName}
                  className="h-12 w-auto max-w-[110px] object-contain sm:h-14 sm:max-w-[140px]"
                />
              </div>

              <div className="flex items-center justify-end">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.nssLogoUrl}
                  alt={settings.unitName}
                  className="h-12 w-12 object-contain sm:h-14 sm:w-14 mix-blend-multiply"
                />
              </div>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 pb-16 pt-4 sm:px-6 sm:pt-8 lg:pt-10">
        {/* 2. Seamless Editorial Hero Section */}
        <section>
          <div className="grid grid-cols-1 items-end gap-5 md:grid-cols-12 md:gap-10">
            {/* Large Seamless Portrait (No border, no box shadow, blends straight into Ivory) */}
            <div className="md:col-span-6 lg:col-span-5">
              <ScrollReveal>
                <div className="mx-auto max-w-sm md:max-w-none">
                  <PortraitFrame
                    imageUrl={executive.profileImageUrl}
                    fullName={executive.fullName}
                    imageConfig={executive.imageConfig}
                    blendBackground="ivory"
                    className="aspect-[4/5] w-full"
                  />
                </div>
              </ScrollReveal>
            </div>

            {/* Identity & Institutional Details */}
            <div className="md:col-span-6 lg:col-span-7 md:pb-2">
              <ScrollReveal delayMs={80}>
                <div className="flex justify-center md:justify-start">
                  <div className="inline-flex items-center gap-2 rounded-full border border-[#B8974A]/40 bg-[#F3ECDA]/75 px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#163A2C]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#B8974A]" />
                    <span>{settings.unitName}</span>
                  </div>
                </div>

                <h1 className="mt-4 text-center font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-[#163A2C] sm:text-5xl md:text-left">
                  {executive.fullName}
                </h1>

                <p className="mt-2.5 text-center text-base font-semibold tracking-wide text-[#B8974A] sm:text-lg md:text-left">
                  {executive.designation}
                </p>

                <div className="mt-6 h-px w-16 bg-[#B8974A]/60 mx-auto md:mx-0" />

                {/* Clean Institutional Metadata List */}
                <dl className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-[0_12px_32px_-20px_rgba(22,58,44,0.16)] sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#55605A]">
                      <Building2 className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
                      College
                    </dt>
                    <dd className="mt-1 text-sm font-medium leading-snug text-[#1E2421]">
                      {executive.collegeName}
                    </dd>
                  </div>

                  <div className={hasSemester ? "" : "sm:col-span-2"}>
                    <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#55605A]">
                      <GraduationCap className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
                      Department
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-[#1E2421]">
                      {executive.department}
                    </dd>
                  </div>

                  {hasSemester && (
                    <div>
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#55605A]">
                        <Layers className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
                        Semester
                      </dt>
                      <dd className="mt-1 text-sm font-medium text-[#1E2421]">
                        {executive.semester}
                      </dd>
                    </div>
                  )}

                  {hasFlagshipName && (
                    <div className="sm:col-span-2 border-t border-[#E4DFD4]/80 pt-3.5">
                      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#55605A]">
                        <Flag className="h-3.5 w-3.5 text-[#B8974A]" aria-hidden="true" />
                        Flagship / UC
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-[#163A2C]">
                        {executive.flagshipName}
                      </dd>
                    </div>
                  )}
                </dl>
              </ScrollReveal>
            </div>
          </div>
        </section>

        {/* 3. About Section */}
        {hasBio && (
          <ScrollReveal className="mt-10 sm:mt-12">
            <section className="rounded-2xl border border-[#E4DFD4] bg-white p-6 shadow-[0_12px_32px_-22px_rgba(22,58,44,0.16)] sm:p-8">
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#B8974A]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#163A2C]">
                  About
                </h2>
              </div>
              <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-[#2C332F] sm:text-base sm:leading-7">
                {executive.bio}
              </p>
            </section>
          </ScrollReveal>
        )}

        {/* 4. Achievements Section (Only rendered if achievements exist) */}
        {hasAchievements && (
          <section className="mt-10 sm:mt-12">
            <ScrollReveal>
              <div className="flex items-center gap-3">
                <span className="h-px w-8 bg-[#B8974A]" />
                <h2 className="text-xs font-semibold uppercase tracking-[0.24em] text-[#163A2C]">
                  Achievements &amp; Service Highlights
                </h2>
              </div>
            </ScrollReveal>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:gap-5">
              {executive.achievements.map((achievement, idx) => (
                <ScrollReveal key={achievement.id} delayMs={Math.min(idx * 90, 270)}>
                  <article className="overflow-hidden rounded-2xl border border-[#E4DFD4] bg-white p-5 shadow-[0_10px_28px_-20px_rgba(22,58,44,0.18)] sm:p-6">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#E7EFEA] text-[#163A2C]">
                            <Award className="h-4 w-4" aria-hidden="true" />
                          </span>
                          {achievement.dateOrYear && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F3ECDA] px-2.5 py-0.5 text-xs font-semibold text-[#163A2C]">
                              <Calendar className="h-3 w-3 text-[#B8974A]" aria-hidden="true" />
                              {achievement.dateOrYear}
                            </span>
                          )}
                        </div>

                        <h3 className="mt-3 font-serif text-xl font-semibold text-[#163A2C] sm:text-2xl">
                          {achievement.title}
                        </h3>

                        {achievement.description && (
                          <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#55605A] sm:text-[15px]">
                            {achievement.description}
                          </p>
                        )}
                      </div>

                      {achievement.imageUrl && (
                        <div className="shrink-0 overflow-hidden rounded-xl bg-[#F7F5F0] sm:w-40">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={achievement.imageUrl}
                            alt={achievement.title}
                            className="h-36 w-full object-cover sm:h-28"
                          />
                        </div>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              ))}
            </div>
          </section>
        )}

        {/* 5. Contact / Connect Section */}
        {hasContact && (
          <ScrollReveal className="mt-10 sm:mt-12">
            <SocialIcons
              instagramUrl={executive.instagramUrl}
              linkedinUrl={executive.linkedinUrl}
              whatsapp={executive.whatsapp}
              phone={executive.phone}
            />
          </ScrollReveal>
        )}
      </main>

      <footer className="border-t border-[#E4DFD4] bg-white/60 py-6 text-center">
        <p className="px-4 text-xs tracking-wide text-[#55605A]">
          {settings.unitName} · {settings.collegeNameDefault}
        </p>
      </footer>
    </div>
  );
}
