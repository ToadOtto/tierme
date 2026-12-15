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
  position?: number;
  created_at: string;
  updated_at: string;
  item_count?: number;
  preview_items?: TierListPreviewItem[];
  tier_counts?: Record<string, number>;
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
  { id: "S", label: "S", color: "#f49597", order: 0 },
  { id: "A", label: "A", color: "#f6b889", order: 1 },
  { id: "B", label: "B", color: "#f6e38b", order: 2 },
  { id: "C", label: "C", color: "#a4e59e", order: 3 },
  { id: "D", label: "D", color: "#92c5f7", order: 4 },
];

export const TIER_COLOR_PRESETS = [
  "#f49597",
  "#f6b889",
  "#f6e38b",
  "#a4e59e",
  "#92c5f7",
  "#b9b4f8",
  "#f0b4ec",
  "#96e0d4",
  "#b8bcc4",
];

export const ITEM_COLOR_PRESETS = [
  "#7da8dc",
  "#9e90d8",
  "#d88fb8",
  "#df8488",
  "#e2a275",
  "#d9c26b",
  "#7ec487",
  "#74bfb5",
  "#8e949e",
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

export function buildTierDistributionGradient(
  tiers: TierDefinition[],
  tierCounts?: Record<string, number>
): string | null {
  const sorted = [...tiers].sort((a, b) => a.order - b.order);
  if (sorted.length === 0) return null;

  const rawActive = sorted
    .map((tier) => ({
      color: tier.color,
      count: Math.max(0, tierCounts?.[tier.id] ?? 0),
    }))
    .filter((entry) => entry.count > 0);

  const entries =
    rawActive.length > 0
      ? rawActive
      : sorted.map((tier) => ({ color: tier.color, count: 1 }));

  if (entries.length === 1) {
    const c = entries[0].color;
    return `linear-gradient(90deg, ${c} 0%, ${c} 100%)`;
  }

  const total = entries.reduce((sum, entry) => sum + entry.count, 0);
  const stops: string[] = [];
  let cursor = 0;

  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i];
    const width = (entry.count / total) * 100;
    const startPct = cursor;
    const endPct = i === entries.length - 1 ? 100 : cursor + width;
    cursor = endPct;

    const blend = Math.min(width * 0.25, 8);
    const startStop = i === 0 ? 0 : startPct + blend;
    const endStop = i === entries.length - 1 ? 100 : endPct - blend;

    stops.push(`${entry.color} ${startStop.toFixed(1)}%`);
    if (endStop > startStop + 0.2) {
      stops.push(`${entry.color} ${endStop.toFixed(1)}%`);
    }
  }

  return `linear-gradient(90deg, ${stops.join(", ")})`;
}
