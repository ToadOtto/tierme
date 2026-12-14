import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/telegram-auth";
import { ensureTelegramUser, getSupabaseAdmin } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";
import {
  DEFAULT_TIERS,
  generateSlug,
  isValidCategory,
  isValidMode,
  sanitizeTiers,
  type TierListPreviewItem,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const user = authenticateRequest(request);
    await ensureTelegramUser(user);

    const supabase = getSupabaseAdmin();
    const { data: lists, error } = await supabase
      .from("tier_lists")
      .select("*")
      .eq("owner_telegram_id", user.id)
      .order("updated_at", { ascending: false });

    if (error) throw new Error(error.message);

    const listIds = (lists ?? []).map((l) => l.id as string);
    const imageItemsByList = new Map<string, TierListPreviewItem[]>();
    const fallbackItemsByList = new Map<string, TierListPreviewItem[]>();
    const countsByList = new Map<string, number>();
    const tierCountsByList = new Map<string, Record<string, number>>();

    if (listIds.length > 0) {
      const { data: items, error: itemsError } = await supabase
        .from("tier_items")
        .select("id, list_id, title, image_url, emoji, color, tier_id, position")
        .in("list_id", listIds)
        .order("position", { ascending: true });

      if (itemsError) throw new Error(itemsError.message);

      for (const item of items ?? []) {
        const lid = item.list_id as string;
        countsByList.set(lid, (countsByList.get(lid) ?? 0) + 1);

        if (typeof item.tier_id === "string" && item.tier_id.trim().length > 0) {
          const perTier = tierCountsByList.get(lid) ?? {};
          perTier[item.tier_id] = (perTier[item.tier_id] ?? 0) + 1;
          tierCountsByList.set(lid, perTier);
        }

        const preview: TierListPreviewItem = {
          id: item.id,
          title: item.title,
          image_url: item.image_url,
          emoji: item.emoji,
          color: item.color,
        };

        if (typeof item.image_url === "string" && item.image_url.trim().length > 0) {
          const imgs = imageItemsByList.get(lid) ?? [];
          if (imgs.length < 4) {
            imgs.push(preview);
            imageItemsByList.set(lid, imgs);
          }
        } else {
          const fallbacks = fallbackItemsByList.get(lid) ?? [];
          if (fallbacks.length < 4) {
            fallbacks.push(preview);
            fallbackItemsByList.set(lid, fallbacks);
          }
        }
      }
    }

    const enriched = (lists ?? []).map((l) => {
      const imgs = imageItemsByList.get(l.id) ?? [];
      const fallbacks = fallbackItemsByList.get(l.id) ?? [];
      return {
        ...l,
        item_count: countsByList.get(l.id) ?? 0,
        preview_items: imgs.length > 0 ? imgs : fallbacks,
        tier_counts: tierCountsByList.get(l.id) ?? {},
      };
    });

    return NextResponse.json({ lists: enriched, user });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: Request) {
  try {
    const user = authenticateRequest(request);
    await ensureTelegramUser(user);

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const title =
      typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
    if (!title) {
      return NextResponse.json(
        { error: "Title is required" },
        { status: 400 }
      );
    }

    const category = isValidCategory(body.category) ? body.category : "other";
    const mode = isValidMode(body.mode) ? body.mode : "tier";
    const tiers = body.tiers ? sanitizeTiers(body.tiers) : DEFAULT_TIERS;
    const isPublic = Boolean(body.is_public);

    const supabase = getSupabaseAdmin();

    let created = null;
    let lastError: string | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      const slug = generateSlug(8);
      const { data, error } = await supabase
        .from("tier_lists")
        .insert({
          owner_telegram_id: user.id,
          slug,
          title,
          category,
          mode,
          tiers,
          is_public: isPublic,
        })
        .select("*")
        .single();

      if (!error && data) {
        created = data;
        break;
      }
      lastError = error?.message ?? "Insert failed";
      if (error?.code !== "23505") break; // retry only on unique slug conflict
    }

    if (!created) {
      throw new Error(lastError ?? "Failed to create tier list");
    }

    return NextResponse.json({ list: created }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
