import { redirect } from "next/navigation";
import { getAdminCredentials, getAdminSession } from "@/lib/auth";
import { getSiteSettings } from "@/lib/db";
import { LoginForm } from "@/components/admin/LoginForm";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }

  const params = await searchParams;
  const settings = await getSiteSettings();
  const { isDefaultFallback } = getAdminCredentials();

  return (
    <LoginForm
      nextPath={params.next || "/admin"}
      collegeLogoUrl={settings.collegeLogoUrl}
      nssLogoUrl={settings.nssLogoUrl}
      unitName={settings.unitName}
      isDefaultFallback={isDefaultFallback}
    />
  );
}
