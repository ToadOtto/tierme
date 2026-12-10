import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret = process.env.HEALTH_CHECK_SECRET;
  if (secret) {
    const provided = request.headers.get("x-health-secret");
    if (provided !== secret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from("users")
      .select("telegram_id", { count: "exact", head: true });

    if (error) {
      return NextResponse.json(
        { ok: false, db: "error", message: error.message },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: true,
      db: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        db: "unconfigured",
        message: err instanceof Error ? err.message : "Health check failed",
      },
      { status: 503 }
    );
  }
}
