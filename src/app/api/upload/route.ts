import crypto from "crypto";
import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/telegram-auth";
import { getSupabaseAdmin, STORAGE_BUCKET } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_MIME: Record<string, string> = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
};

export async function POST(request: Request) {
  try {
    const user = authenticateRequest(request);
    const formData = await request.formData();
    const file = formData.get("file");
    const listIdRaw = formData.get("listId");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Image file is required" },
        { status: 400 }
      );
    }

    const ext = ALLOWED_MIME[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: "Unsupported image type. Use WebP, JPG, PNG, or GIF." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Image exceeds 2 MB limit" },
        { status: 400 }
      );
    }

    const safeListId =
      typeof listIdRaw === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(listIdRaw)
        ? listIdRaw
        : "misc";

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const path = `${user.id}/${safeListId}/${crypto.randomUUID()}.${ext}`;

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(path, buffer, {
        contentType: file.type,
        cacheControl: "31536000",
        upsert: false,
      });

    if (error) {
      throw new Error(`Upload failed: ${error.message}`);
    }

    const { data: publicData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(path);

    return NextResponse.json({ url: publicData.publicUrl }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
