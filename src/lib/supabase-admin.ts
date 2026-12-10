import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { TelegramUser } from "./types";

let cachedClient: SupabaseClient | null = null;

export const STORAGE_BUCKET = "item-images";

export function getSupabaseAdmin(): SupabaseClient {
  if (cachedClient) return cachedClient;

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables"
    );
  }

  cachedClient = createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedClient;
}

export async function ensureTelegramUser(user: TelegramUser): Promise<void> {
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from("users").upsert(
    {
      telegram_id: user.id,
      username: user.username ?? null,
      first_name: user.first_name,
      photo_url: user.photo_url ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "telegram_id" }
  );

  if (error) {
    throw new Error(`Failed to upsert user: ${error.message}`);
  }
}

export function extractStoragePath(imageUrl: string | null): string | null {
  if (!imageUrl) return null;
  const marker = `/storage/v1/object/public/${STORAGE_BUCKET}/`;
  const idx = imageUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(imageUrl.slice(idx + marker.length));
}

export async function removeStorageImages(urls: (string | null)[]): Promise<void> {
  const paths = urls
    .map(extractStoragePath)
    .filter((p): p is string => Boolean(p));

  if (paths.length === 0) return;

  try {
    const supabase = getSupabaseAdmin();
    await supabase.storage.from(STORAGE_BUCKET).remove(paths);
  } catch {
    // Best-effort cleanup; ignore storage errors on delete
  }
}
