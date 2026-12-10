import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/telegram-auth";
import { getSupabaseAdmin, removeStorageImages } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";
import { isValidCategory, isValidMode, sanitizeTiers } from "@/lib/types";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: list, error } = await supabase
      .from("tier_lists")
      .select("*")
      .eq("id", id)
      .eq("owner_telegram_id", user.id)
      .single();

    if (error || !list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const { data: items, error: itemsError } = await supabase
      .from("tier_items")
      .select("*")
      .eq("list_id", id)
      .order("position", { ascending: true })
      .order("created_at", { ascending: true });

    if (itemsError) throw new Error(itemsError.message);

    return NextResponse.json({
      list: {
        ...list,
        items: items ?? [],
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };

    if (typeof body.title === "string") {
      const trimmed = body.title.trim().slice(0, 100);
      if (!trimmed) {
        return NextResponse.json(
          { error: "Title cannot be empty" },
          { status: 400 }
        );
      }
      updates.title = trimmed;
    }

    if (body.category !== undefined) {
      if (!isValidCategory(body.category)) {
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
      }
      updates.category = body.category;
    }

    if (body.mode !== undefined) {
      if (!isValidMode(body.mode)) {
        return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
      }
      updates.mode = body.mode;
    }

    if (body.tiers !== undefined) {
      updates.tiers = sanitizeTiers(body.tiers);
    }

    if (typeof body.is_public === "boolean") {
      updates.is_public = body.is_public;
    }

    const supabase = getSupabaseAdmin();
    const { data: list, error } = await supabase
      .from("tier_lists")
      .update(updates)
      .eq("id", id)
      .eq("owner_telegram_id", user.id)
      .select("*")
      .single();

    if (error || !list) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    return NextResponse.json({ list });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id } = await context.params;
    const supabase = getSupabaseAdmin();

    // Verify ownership first
    const { data: existing } = await supabase
      .from("tier_lists")
      .select("id")
      .eq("id", id)
      .eq("owner_telegram_id", user.id)
      .single();

    if (!existing) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const { data: items } = await supabase
      .from("tier_items")
      .select("image_url")
      .eq("list_id", id);

    const { error } = await supabase
      .from("tier_lists")
      .delete()
      .eq("id", id)
      .eq("owner_telegram_id", user.id);

    if (error) throw new Error(error.message);

    if (items && items.length > 0) {
      await removeStorageImages(items.map((i) => i.image_url as string | null));
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
