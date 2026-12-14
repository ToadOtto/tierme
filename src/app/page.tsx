"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe,
  Layers,
  ListOrdered,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import { TelegramGate } from "@/components/TelegramGate";
import { CreateListModal } from "@/components/CreateListModal";
import { api } from "@/lib/api-client";
import type { ListMode, TierList } from "@/lib/types";
import { triggerHaptic } from "@/lib/telegram-client";

export default function HomePage() {
  const router = useRouter();
  const {
    t,
    isReady,
    isAuthorized,
    isDevBypass,
    tgUser,
    startParam,
    showToast,
  } = useApp();

  const [lists, setLists] = useState<TierList[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<ListMode>("tier");
  const [createOpen, setCreateOpen] = useState(false);

  // Deep link support: https://t.me/<bot>?startapp=<slug>
  useEffect(() => {
    if (isReady && startParam && /^[a-z0-9_-]{4,32}$/i.test(startParam)) {
      router.replace(`/share/${startParam}`);
    }
  }, [isReady, startParam, router]);

  const loadLists = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getLists();
      setLists(res.lists);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [showToast, t.saveError]);

  useEffect(() => {
    if (isReady && isAuthorized) {
      loadLists();
    }
  }, [isReady, isAuthorized, loadLists]);

  const filteredLists = useMemo(() => {
    return lists.filter((l) => l.mode === activeTab);
  }, [lists, activeTab]);

  const handleCreateList = async (data: {
    title: string;
    mode: ListMode;
  }) => {
    try {
      const { list } = await api.createList(data);
      router.push(`/list/${list.id}`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
      throw err;
    }
  };

  const handleDeleteList = async (
    e: React.MouseEvent,
    listId: string
  ) => {
    e.stopPropagation();
    if (!window.confirm(t.deleteListConfirm)) return;
    try {
      await api.deleteList(listId);
      setLists((prev) => prev.filter((l) => l.id !== listId));
      triggerHaptic("medium");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    }
  };

  if (!isReady) {
    return (
      <div className="min-h-dvh flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin opacity-70" />
      </div>
    );
  }

  if (!isAuthorized) {
    return <TelegramGate />;
  }

  return (
    <div className="min-h-dvh pb-28">
      {/* Top sticky header */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bg) 88%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 via-amber-400 to-blue-500 flex items-center justify-center shrink-0 shadow-sm">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-extrabold text-base tracking-tight truncate">
                  {t.appName}
                </h1>
                {isDevBypass && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                    DEV
                  </span>
                )}
              </div>
              {tgUser && (
                <p className="text-[11px] opacity-60 truncate">
                  {tgUser.first_name}
                  {tgUser.username ? ` · @${tgUser.username}` : ""}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-4 space-y-5">
        {/* Top rounded segmented navbar: Tier Lists vs Rankings */}
        <div
          role="tablist"
          aria-label={t.myLists}
          className="max-w-sm mx-auto rounded-full p-1 border grid grid-cols-2 gap-1"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "tier"}
            onClick={() => {
              setActiveTab("tier");
              triggerHaptic("selection");
            }}
            className={`py-2 px-3 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "tier"
                ? "bg-neutral-700 text-white shadow-sm"
                : "opacity-65 hover:opacity-100"
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>{t.tabTierLists}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "rank"}
            onClick={() => {
              setActiveTab("rank");
              triggerHaptic("selection");
            }}
            className={`py-2 px-3 rounded-full text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
              activeTab === "rank"
                ? "bg-neutral-700 text-white shadow-sm"
                : "opacity-65 hover:opacity-100"
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            <span>{t.tabRankings}</span>
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-2xl border animate-pulse"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                }}
              />
            ))}
          </div>
        ) : filteredLists.length === 0 ? (
          <div
            className="rounded-2xl border p-8 text-center space-y-2 max-w-md mx-auto mt-8"
            style={{
              backgroundColor: "var(--bg-secondary)",
              borderColor: "var(--border)",
            }}
          >
            <div className="text-3xl opacity-80">
              {activeTab === "tier" ? "🗂️" : "🏆"}
            </div>
            <h2 className="text-base font-bold">
              {activeTab === "tier"
                ? t.emptyTierListsTitle
                : t.emptyRankingsTitle}
            </h2>
            <p className="text-xs sm:text-sm opacity-65 leading-relaxed">
              {activeTab === "tier"
                ? t.emptyTierListsDesc
                : t.emptyRankingsDesc}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredLists.map((list) => (
              <div
                key={list.id}
                onClick={() => router.push(`/list/${list.id}`)}
                className="group rounded-2xl border p-4 flex flex-col justify-between gap-3 hover:border-white/30 active:scale-[0.99] transition cursor-pointer shadow-sm"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-bold text-base leading-snug line-clamp-2 pt-0.5">
                    {list.title}
                  </h2>

                  <button
                    type="button"
                    onClick={(e) => handleDeleteList(e, list.id)}
                    className="p-1.5 -mr-1 -mt-1 rounded-lg opacity-50 hover:opacity-100 hover:text-red-400 hover:bg-red-500/15 transition cursor-pointer shrink-0"
                    title={t.deleteBtn}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Mini preview strip */}
                <div className="space-y-2.5">
                  {list.preview_items && list.preview_items.length > 0 ? (
                    <div className="flex items-center gap-1.5">
                      {list.preview_items.map((item) => (
                        <div
                          key={item.id}
                          className="w-9 h-9 rounded-lg overflow-hidden flex items-center justify-center text-sm shrink-0 ring-1 ring-white/15"
                          style={{
                            backgroundColor: item.image_url
                              ? "#111827"
                              : item.color || "#3b82f6",
                          }}
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span>{item.emoji || "⭐"}</span>
                          )}
                        </div>
                      ))}
                      {(list.item_count ?? 0) > 4 && (
                        <span className="text-xs opacity-60 font-semibold pl-1">
                          +{(list.item_count ?? 0) - 4}
                        </span>
                      )}
                    </div>
                  ) : list.mode === "tier" ? (
                    <div className="flex gap-1">
                      {(list.tiers ?? []).slice(0, 5).map((tier) => (
                        <span
                          key={tier.id}
                          className="h-2 flex-1 rounded-full opacity-80"
                          style={{ backgroundColor: tier.color }}
                        />
                      ))}
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between text-[11px] opacity-65 pt-0.5">
                    <span>{t.itemsCount(list.item_count ?? 0)}</span>
                    <span className="inline-flex items-center gap-1">
                      {list.is_public ? (
                        <>
                          <Globe className="w-3 h-3 text-emerald-400" />
                          {t.publicBadge}
                        </>
                      ) : (
                        <>
                          <Lock className="w-3 h-3" />
                          {t.privateBadge}
                        </>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Centered minimalist circular create button */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 pb-safe">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          aria-label={t.newList}
          title={t.newList}
          className="w-14 h-14 rounded-full bg-neutral-700/90 hover:bg-neutral-600 active:scale-95 text-neutral-100 border border-white/15 shadow-xl backdrop-blur-md flex items-center justify-center transition cursor-pointer"
        >
          <Plus className="w-6 h-6" strokeWidth={2.2} />
        </button>
      </div>

      <CreateListModal
        open={createOpen}
        defaultMode={activeTab}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateList}
      />
    </div>
  );
}
