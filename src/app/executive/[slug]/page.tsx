import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExecutivePortfolioView } from "@/components/portfolio/ExecutivePortfolioView";
import { getAdminSession } from "@/lib/auth";
import { getExecutiveBySlug, getSiteSettings } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ preview?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await ensureSeeded();
  const { slug } = await params;
  const executive = await getExecutiveBySlug(slug, false);
  const settings = await getSiteSettings();

  if (!executive) {
    return {
      title: "Executive Profile Not Found",
      description: `${settings.unitName} · ${settings.collegeNameDefault}`,
    };
  }

  const roleContext = executive.flagshipName
    ? `${executive.designation} (${executive.flagshipName})`
    : executive.designation;
  const ogParts = [executive.designation, executive.department, executive.flagshipName].filter(
    Boolean
  );

  return {
    title: `${executive.fullName} — ${executive.designation}`,
    description: `${executive.fullName}, ${roleContext} at ${settings.unitName}, ${executive.collegeName}.`,
    openGraph: {
      title: `${executive.fullName} | ${settings.unitName}`,
      description: ogParts.join(" · "),
      type: "profile",
    },
  };
}

export default async function ExecutiveProfilePage({
  params,
  searchParams,
}: PageProps) {
  await ensureSeeded();
  const { slug } = await params;
  const query = await searchParams;

  // Allow authenticated admin to preview draft profiles with ?preview=1
  let allowDraft = false;
  if (query.preview === "1") {
    const session = await getAdminSession();
    allowDraft = Boolean(session);
  }

  const executive = await getExecutiveBySlug(slug, allowDraft);
  if (!executive) {
    notFound();
  }

  const settings = await getSiteSettings();

  return <ExecutivePortfolioView executive={executive} settings={settings} />;
}
