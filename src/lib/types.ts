export type CategoryId =
  | "games"
  | "anime"
  | "shows"
  | "food"
  | "movies"
  | "music"
  | "other";

export type ListMode = "tier" | "rank";

export interface TierDefinition {
  id: string;
  label: string;
  color: string;
  order: number;
}

export interface TierItem {
  id: string;
  list_id: string;
  title: string;
  image_url: string | null;
  emoji: string | null;
  color: string | null;
  tier_id: string | null;
  position: number;
  score: number | null;
  note: string | null;
  created_at: string;
}

export interface TierListPreviewItem {
  id: string;
  title: string;
  image_url: string | null;
  emoji: string | null;
  color: string | null;
}

export interface TierList {
  id: string;
  owner_telegram_id: number;
  slug: string;
  title: string;
  category: CategoryId;
  mode: ListMode;
  tiers: TierDefinition[];
  is_public: boolean;
  created_at: string;
  updated_at: string;
  item_count?: number;
  preview_items?: TierListPreviewItem[];
}

export interface TierListWithItems extends TierList {
  items: TierItem[];
  owner?: {
    first_name: string;
    username: string | null;
  };
}

export interface TelegramUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  language_code?: string;
}

export const CATEGORY_IDS: readonly CategoryId[] = [
  "games",
  "anime",
  "shows",
  "food",
  "movies",
  "music",
  "other",
] as const;

export const CATEGORY_EMOJI: Record<CategoryId, string> = {
  games: "🎮",
  anime: "⛩️",
  shows: "📺",
  food: "🍜",
  movies: "🎬",
  music: "🎧",
  other: "✨",
};

export const DEFAULT_TIERS: TierDefinition[] = [
  { id: "S", label: "S", color: "#ff595e", order: 0 },
  { id: "A", label: "A", color: "#ff924c", order: 1 },
  { id: "B", label: "B", color: "#ffca3a", order: 2 },
  { id: "C", label: "C", color: "#8ac926", order: 3 },
  { id: "D", label: "D", color: "#1982c4", order: 4 },
];

export const TIER_COLOR_PRESETS = [
  "#ff595e",
  "#ff924c",
  "#ffca3a",
  "#8ac926",
  "#1982c4",
  "#6a4c93",
  "#e056fd",
  "#00b894",
  "#636e72",
];

export const ITEM_COLOR_PRESETS = [
  "#3b82f6",
  "#8b5cf6",
  "#ec4899",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#14b8a6",
  "#64748b",
];

export function isValidCategory(value: unknown): value is CategoryId {
  return (
    typeof value === "string" &&
    (CATEGORY_IDS as readonly string[]).includes(value)
  );
}

export function isValidMode(value: unknown): value is ListMode {
  return value === "tier" || value === "rank";
}

export function sanitizeTiers(input: unknown): TierDefinition[] {
  if (!Array.isArray(input) || input.length === 0) {
    return DEFAULT_TIERS.map((t) => ({ ...t }));
  }

  const seen = new Set<string>();
  const cleaned: TierDefinition[] = [];

  for (let i = 0; i < Math.min(input.length, 12); i++) {
    const raw = input[i] as Partial<TierDefinition> | null;
    if (!raw || typeof raw !== "object") continue;

    const rawId =
      typeof raw.id === "string" && raw.id.trim().length > 0
        ? raw.id.trim().slice(0, 32)
        : `tier_${i}`;
    if (seen.has(rawId)) continue;
    seen.add(rawId);

    const label =
      typeof raw.label === "string" && raw.label.trim().length > 0
        ? raw.label.trim().slice(0, 20)
        : rawId;

    const color =
      typeof raw.color === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.color)
        ? raw.color
        : TIER_COLOR_PRESETS[i % TIER_COLOR_PRESETS.length];

    cleaned.push({
      id: rawId,
      label,
      color,
      order: cleaned.length,
    });
  }

  return cleaned.length > 0 ? cleaned : DEFAULT_TIERS.map((t) => ({ ...t }));
}

export function generateSlug(length = 8): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let result = "";
  const bytes = new Uint8Array(length);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) {
      result += alphabet[bytes[i] % alphabet.length];
    }
  } else {
    for (let i = 0; i < length; i++) {
      result += alphabet[Math.floor(Math.random() * alphabet.length)];
    }
  }
  return result;
}
