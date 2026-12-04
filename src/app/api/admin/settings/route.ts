import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { getSiteSettings, updateSiteSetting } from "@/lib/db";
import { deleteUploadedAsset } from "@/lib/storage";
import { cleanRequiredText, sanitizeInternalAssetUrl } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdminSession();
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load settings." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdminSession();
    const current = await getSiteSettings();
    const body = (await request.json()) as Record<string, unknown>;

    if (typeof body.collegeLogoUrl === "string") {
      const nextUrl = sanitizeInternalAssetUrl(body.collegeLogoUrl);
      if (!nextUrl) {
        return NextResponse.json({ error: "Invalid college logo URL." }, { status: 400 });
      }
      if (current.collegeLogoUrl !== nextUrl) {
        await deleteUploadedAsset(current.collegeLogoUrl);
      }
      await updateSiteSetting("collegeLogoUrl", nextUrl);
    }

    if (typeof body.nssLogoUrl === "string") {
      const nextUrl = sanitizeInternalAssetUrl(body.nssLogoUrl);
      if (!nextUrl) {
        return NextResponse.json({ error: "Invalid NSS logo URL." }, { status: 400 });
      }
      if (current.nssLogoUrl !== nextUrl) {
        await deleteUploadedAsset(current.nssLogoUrl);
      }
      await updateSiteSetting("nssLogoUrl", nextUrl);
    }

    if (typeof body.unitName === "string") {
      await updateSiteSetting("unitName", cleanRequiredText(body.unitName, "Unit Name", 80));
    }

    if (typeof body.collegeNameDefault === "string") {
      await updateSiteSetting(
        "collegeNameDefault",
        cleanRequiredText(body.collegeNameDefault, "Default College Name", 180)
      );
    }

    return NextResponse.json({ settings: await getSiteSettings() });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Failed to update settings.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
