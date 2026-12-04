import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { deleteExecutive, getExecutiveById, updateExecutive } from "@/lib/db";
import { deleteUploadedAsset } from "@/lib/storage";
import { validateExecutivePayload } from "@/lib/validators";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const executive = await getExecutiveById(id);
    if (!executive) {
      return NextResponse.json({ error: "Executive not found." }, { status: 404 });
    }
    return NextResponse.json({ executive });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load executive." }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const existing = await getExecutiveById(id);
    if (!existing) {
      return NextResponse.json({ error: "Executive not found." }, { status: 404 });
    }

    const raw = (await request.json()) as Record<string, unknown>;
    const payload = validateExecutivePayload(raw);
    const updated = await updateExecutive(id, payload);

    if (!updated) {
      return NextResponse.json({ error: "Executive not found." }, { status: 404 });
    }

    // Clean up replaced assets if no longer referenced
    const keptAssets = new Set([
      updated.profileImageUrl,
      updated.originalImageUrl,
      updated.flagshipLogoUrl,
      ...updated.achievements.map((a) => a.imageUrl),
    ]);
    const oldAssets = [
      existing.profileImageUrl,
      existing.originalImageUrl,
      existing.flagshipLogoUrl,
      ...existing.achievements.map((a) => a.imageUrl),
    ];
    for (const asset of oldAssets) {
      if (asset && !keptAssets.has(asset)) {
        await deleteUploadedAsset(asset);
      }
    }

    return NextResponse.json({ executive: updated });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Failed to update executive.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdminSession();
    const { id } = await context.params;
    const deleted = await deleteExecutive(id);
    if (!deleted) {
      return NextResponse.json({ error: "Executive not found." }, { status: 404 });
    }

    await deleteUploadedAsset(deleted.profileImageUrl);
    await deleteUploadedAsset(deleted.originalImageUrl);
    await deleteUploadedAsset(deleted.flagshipLogoUrl);
    for (const ach of deleted.achievements) {
      await deleteUploadedAsset(ach.imageUrl);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to delete executive." }, { status: 500 });
  }
}
