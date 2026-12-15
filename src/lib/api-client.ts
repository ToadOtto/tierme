import { getAuthHeader } from "./telegram-client";
import type {
  CategoryId,
  ListMode,
  TelegramUser,
  TierDefinition,
  TierItem,
  TierList,
  TierListWithItems,
} from "./types";

async function apiFetch<T>(
  url: string,
  init: RequestInit = {},
  requireAuth = true
): Promise<T> {
  const headers = new Headers(init.headers);

  if (requireAuth) {
    const auth = getAuthHeader();
    if (!auth) {
      throw new Error("Telegram authentication required");
    }
    headers.set("Authorization", auth);
  }

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(url, {
    ...init,
    headers,
    cache: "no-store",
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  getLists: () =>
    apiFetch<{ lists: TierList[]; user: TelegramUser }>("/api/lists"),

  createList: (payload: {
    title: string;
    category?: CategoryId;
    mode: ListMode;
    tiers?: TierDefinition[];
  }) =>
    apiFetch<{ list: TierList }>("/api/lists", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  getList: (id: string) =>
    apiFetch<{ list: TierListWithItems }>(`/api/lists/${id}`),

  updateList: (
    id: string,
    payload: Partial<{
      title: string;
      category: CategoryId;
      mode: ListMode;
      tiers: TierDefinition[];
      is_public: boolean;
    }>
  ) =>
    apiFetch<{ list: TierList }>(`/api/lists/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteList: (id: string) =>
    apiFetch<{ ok: boolean }>(`/api/lists/${id}`, {
      method: "DELETE",
    }),

  reorderLists: (ids: string[]) =>
    apiFetch<{ ok: boolean }>("/api/lists", {
      method: "PUT",
      body: JSON.stringify({ ids }),
    }),

  createItem: (
    listId: string,
    payload: {
      title: string;
      image_url?: string | null;
      emoji?: string | null;
      color?: string | null;
      tier_id?: string | null;
      score?: number | null;
      note?: string | null;
    }
  ) =>
    apiFetch<{ item: TierItem }>(`/api/lists/${listId}/items`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  reorderItems: (
    listId: string,
    items: Array<{ id: string; tier_id: string | null; position: number }>
  ) =>
    apiFetch<{ ok: boolean }>(`/api/lists/${listId}/items`, {
      method: "PUT",
      body: JSON.stringify({ items }),
    }),

  updateItem: (
    listId: string,
    itemId: string,
    payload: Partial<{
      title: string;
      image_url: string | null;
      emoji: string | null;
      color: string | null;
      tier_id: string | null;
      position: number;
      score: number | null;
      note: string | null;
    }>
  ) =>
    apiFetch<{ item: TierItem }>(`/api/lists/${listId}/items/${itemId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteItem: (listId: string, itemId: string) =>
    apiFetch<{ ok: boolean }>(`/api/lists/${listId}/items/${itemId}`, {
      method: "DELETE",
    }),

  uploadImage: async (file: File, listId: string): Promise<string> => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("listId", listId);
    const res = await apiFetch<{ url: string }>("/api/upload", {
      method: "POST",
      body: formData,
    });
    return res.url;
  },

  getSharedList: (slug: string) =>
    apiFetch<{ list: TierListWithItems }>(`/api/share/${slug}`, {}, false),
};
