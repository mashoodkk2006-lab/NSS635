import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { getBgRemovalCapabilities } from "@/lib/bg-removal";
import { getSiteSettings, listExecutives } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }

  await ensureSeeded();
  const executives = await listExecutives();
  const settings = await getSiteSettings();
  const { configured: bgRemovalConfigured } = getBgRemovalCapabilities();

  return (
    <AdminDashboardClient
      initialExecutives={executives}
      initialSettings={settings}
      adminUsername={session.username}
      bgRemovalConfigured={bgRemovalConfigured}
    />
  );
}
