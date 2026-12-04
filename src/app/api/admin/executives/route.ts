import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { createExecutive, listExecutives } from "@/lib/db";
import { ensureSeeded } from "@/lib/seed";
import { validateExecutivePayload } from "@/lib/validators";

export async function GET() {
  try {
    await requireAdminSession();
    await ensureSeeded();
    const executives = await listExecutives();
    return NextResponse.json({ executives });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json({ error: "Failed to load executives." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const raw = (await request.json()) as Record<string, unknown>;
    const payload = validateExecutivePayload(raw);
    const created = await createExecutive(payload);
    return NextResponse.json({ executive: created }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Failed to create executive.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
