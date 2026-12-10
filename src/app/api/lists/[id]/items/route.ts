import { NextResponse } from "next/server";
import { authenticateRequest } from "@/lib/telegram-auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { handleApiError } from "@/lib/api-error";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

async function assertListOwnership(listId: string, telegramId: number) {
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from("tier_lists")
    .select("id")
    .eq("id", listId)
    .eq("owner_telegram_id", telegramId)
    .single();
  return Boolean(data);
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id: listId } = await context.params;

    if (!(await assertListOwnership(listId, user.id))) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    const title =
      typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";
    if (!title) {
      return NextResponse.json(
        { error: "Item title is required" },
        { status: 400 }
      );
    }

    const tierId =
      typeof body.tier_id === "string" && body.tier_id.trim()
        ? body.tier_id.trim().slice(0, 32)
        : null;

    const imageUrl =
      typeof body.image_url === "string" && body.image_url.trim()
        ? body.image_url.trim()
        : null;

    const emoji =
      typeof body.emoji === "string" && body.emoji.trim()
        ? body.emoji.trim().slice(0, 8)
        : null;

    const color =
      typeof body.color === "string" && /^#[0-9a-fA-F]{6}$/.test(body.color)
        ? body.color
        : null;

    const note =
      typeof body.note === "string" && body.note.trim()
        ? body.note.trim().slice(0, 300)
        : null;

    const scoreRaw =
      body.score !== undefined && body.score !== null && body.score !== ""
        ? Number(body.score)
        : null;
    const score =
      scoreRaw !== null && Number.isFinite(scoreRaw)
        ? Math.max(0, Math.min(10, Math.round(scoreRaw * 10) / 10))
        : null;

    const supabase = getSupabaseAdmin();

    // Put at end of the target tier/pool
    let maxPosQuery = supabase
      .from("tier_items")
      .select("position")
      .eq("list_id", listId)
      .order("position", { ascending: false })
      .limit(1);

    if (tierId === null) {
      maxPosQuery = maxPosQuery.is("tier_id", null);
    } else {
      maxPosQuery = maxPosQuery.eq("tier_id", tierId);
    }

    const { data: maxRows } = await maxPosQuery;
    const nextPosition =
      typeof body.position === "number" && Number.isInteger(body.position)
        ? body.position
        : maxRows && maxRows.length > 0
          ? (maxRows[0].position as number) + 1
          : 0;

    const { data: item, error } = await supabase
      .from("tier_items")
      .insert({
        list_id: listId,
        title,
        image_url: imageUrl,
        emoji,
        color,
        tier_id: tierId,
        position: nextPosition,
        score,
        note,
      })
      .select("*")
      .single();

    if (error || !item) {
      throw new Error(error?.message ?? "Failed to create item");
    }

    await supabase
      .from("tier_lists")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", listId);

    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const user = authenticateRequest(request);
    const { id: listId } = await context.params;

    if (!(await assertListOwnership(listId, user.id))) {
      return NextResponse.json({ error: "List not found" }, { status: 404 });
    }

    const body = await request.json().catch(() => null);
    if (!body || !Array.isArray(body.items)) {
      return NextResponse.json(
        { error: "Expected items array" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const updates = (
      body.items as Array<{
        id: string;
        tier_id: string | null;
        position: number;
      }>
    )
      .filter((entry) => entry && typeof entry.id === "string")
      .slice(0, 500);

    await Promise.all(
      updates.map((entry) =>
        supabase
          .from("tier_items")
          .update({
            tier_id:
              typeof entry.tier_id === "string" && entry.tier_id.trim()
                ? entry.tier_id.trim().slice(0, 32)
                : null,
            position:
              typeof entry.position === "number" && Number.isFinite(entry.position)
                ? Math.max(0, Math.round(entry.position))
                : 0,
          })
          .eq("id", entry.id)
          .eq("list_id", listId)
      )
    );

    await supabase
      .from("tier_lists")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", listId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
