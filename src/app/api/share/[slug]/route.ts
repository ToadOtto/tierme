import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ slug: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const supabase = getSupabaseAdmin();

    const { data: list, error } = await supabase
      .from("tier_lists")
      .select(
        "id, slug, title, category, mode, tiers, is_public, created_at, updated_at, owner_telegram_id"
      )
      .eq("slug", slug)
      .eq("is_public", true)
      .single();

    if (error || !list) {
      return NextResponse.json(
        { error: "Public tier list not found" },
        { status: 404 }
      );
    }

    const [{ data: items, error: itemsError }, { data: owner }] =
      await Promise.all([
        supabase
          .from("tier_items")
          .select("*")
          .eq("list_id", list.id)
          .order("position", { ascending: true })
          .order("created_at", { ascending: true }),
        supabase
          .from("users")
          .select("first_name, username")
          .eq("telegram_id", list.owner_telegram_id)
          .single(),
      ]);

    if (itemsError) throw new Error(itemsError.message);

    return NextResponse.json({
      list: {
        ...list,
        items: items ?? [],
        owner: owner ?? { first_name: "Telegram User", username: null },
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
