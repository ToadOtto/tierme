import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/telegram-auth";
import { getSupabaseAdmin, removeStorageImages } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string; itemId: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id: listId, itemId } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: list } = await supabase
      .from("tier_lists")
      .select("id")
      .eq("id", listId)
      .eq("owner_telegram_id", user.id)
      .single();

    if (!list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {};

    if (typeof body.title === "string") {
      const trimmed = body.title.trim().slice(0, 80);
      if (!trimmed) {
        return NextResponse.json(
          { error: "Title cannot be empty" },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (body.image_url !== undefined) {
      updates.image_url =
        typeof body.image_url === "string" && body.image_url.trim()
          ? body.image_url.trim()
          : null;
    }

    if (body.emoji !== undefined) {
      updates.emoji =
        typeof body.emoji === "string" && body.emoji.trim()
          ? body.emoji.trim().slice(0, 8)
          : null;
    }

    if (body.color !== undefined) {
      updates.color =
        typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)
          ? body.color
          : null;
    }

    if (body.tier_id !== undefined) {
      updates.tier_id =
        typeof body.tier_id === "string" && body.tier_id.trim()
          ? body.tier_id.trim().slice(0, 32)
          : null;
    }

    if (typeof body.position === "number" && Number.isFinite(body.position)) {
      updates.position = Math.max(0, Math.round(body.position));
    }

    if (body.score !== undefined) {
      if (body.score === null || body.score === "") {
        updates.score = null;
      } else {
        const n = Number(body.score);
        if (Number.isFinite(n)) {
          updates.score = Math.max(0, Math.min(10, Math.round(n * 10) / 10));
        }
      }
    }

    if (body.note !== undefined) {
      updates.note =
        typeof body.note === "string" && body.note.trim()
          ? body.note.trim().slice(0, 300)
          : null;
    }

    const { data: prevItem } = await supabase
      .from("tier_items")
      .select("image_url")
      .eq("id", itemId)
      .eq("list_id", listId)
      .single();

    const { data: item, error } = await supabase
      .from("tier_items")
      .update(updates)
      .eq("id", itemId)
      .eq("list_id", listId)
      .select("*")
      .single();

    if (error || !item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 });
    }

    // Clean up replaced image from storage
    if (
      prevItem?.image_url &&
      updates.image_url !== undefined &&
      prevItem.image_url !== updates.image_url
    ) {
      await removeStorageImages([prevItem.image_url as string]);
    }

    await supabase
      .from("tier_lists")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", listId);

    return NextResponse.json({ item });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id: listId, itemId } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: list } = await supabase
      .from("tier_lists")
      .select("id")
      .eq("id", listId)
      .eq("owner_telegram_id", user.id)
      .single();

    if (!list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const { data: existing } = await supabase
      .from("tier_items")
      .select("image_url")
      .eq("id", itemId)
      .eq("list_id", listId)
      .single();

    const { error } = await supabase
      .from("tier_items")
      .delete()
      .eq("id", itemId)
      .eq("list_id", listId);

    if (error) throw new Error(error.message);

    if (existing?.image_url) {
      await removeStorageImages([existing.image_url as string]);
    }

    await supabase
      .from("tier_lists")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", listId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
