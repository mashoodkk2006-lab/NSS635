import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/auth";
import { saveUploadedFile, type UploadCategory } from "@/lib/storage";

export async function POST(request: Request) {
  try {
    await requireAdminSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const categoryRaw = formData.get("category");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const category: UploadCategory =
      categoryRaw === "logos" || categoryRaw === "achievements" ? categoryRaw : "profiles";

    const url = await saveUploadedFile(file, category, {
      allowSvg: category === "logos",
    });

    return NextResponse.json({ url });
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
