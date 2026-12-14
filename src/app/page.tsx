"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Globe,
  Layers,
  ListOrdered,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MenuLoader } from "@/components/MenuLoader";
import { TelegramGate } from "@/components/TelegramGate";
import { CreateListModal } from "@/components/CreateListModal";
import { api } from "@/lib/api-client";
import {
  buildTierDistributionGradient,
  type ListMode,
  type TierList,
} from "@/lib/types";
import { triggerHaptic } from "@/lib/telegram-client";

export default function HomePage() {
  const router = useRouter();
  const {
    t,
    isReady,
    isAuthorized,
    startParam,
    hasBooted,
    markBooted,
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

  useEffect(() => {
    if (isReady && (!isAuthorized || !loading)) {
      markBooted();
    }
  }, [isReady, isAuthorized, loading, markBooted]);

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
    return hasBooted ? <MenuLoader /> : <LoadingScreen />;
  }

  if (!isAuthorized) {
    return <TelegramGate />;
  }

  if (loading && lists.length === 0) {
    return hasBooted ? <MenuLoader /> : <LoadingScreen />;
  }

  return (
    <div className="min-h-dvh pb-28">
      {/* Fixed scroll-locked top bar with mode switcher */}
      <header
        className="fixed top-0 inset-x-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bg) 78%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 py-2.5">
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
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-20 space-y-5">

        {/* Content */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-36 rounded-2xl border border-white/20 backdrop-blur-md bg-white/[0.06] animate-pulse"
              />
            ))}
          </div>
        ) : filteredLists.length === 0 ? (
          <div
            className="rounded-2xl border border-white/20 backdrop-blur-md bg-white/[0.06] p-8 text-center space-y-2 max-w-md mx-auto mt-8"
            style={{
              boxShadow:
                "0 10px 30px -6px rgba(0, 0, 0, 0.45), inset 0 1px 0 0 rgba(255, 255, 255, 0.22)",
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredLists.map((list) => {
              const photoItems = (list.preview_items ?? [])
                .filter((i) => Boolean(i.image_url))
                .slice(0, 4);
              const fallbackItems = (list.preview_items ?? []).slice(0, 4);
              const titleGradient =
                list.mode === "tier"
                  ? buildTierDistributionGradient(
                      list.tiers ?? [],
                      list.tier_counts
                    )
                  : null;

              return (
                <div
                  key={list.id}
                  onClick={() => router.push(`/list/${list.id}`)}
                  className="relative group rounded-2xl border border-white/25 hover:border-white/40 overflow-hidden flex flex-col active:scale-[0.99] transition duration-200 cursor-pointer backdrop-blur-md bg-white/[0.06]"
                  style={{
                    boxShadow:
                      "0 10px 30px -6px rgba(0, 0, 0, 0.45), 0 0 18px -4px rgba(255, 255, 255, 0.12), inset 0 1px 0 0 rgba(255, 255, 255, 0.32), inset 0 -1px 0 0 rgba(255, 255, 255, 0.1)",
                  }}
                >
                  {/* Dedicated top space for title */}
                  <div
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 border-b backdrop-blur-sm"
                    style={
                      titleGradient
                        ? {
                            backgroundImage: `linear-gradient(180deg, rgba(10, 13, 20, 0.36), rgba(10, 13, 20, 0.54)), ${titleGradient}`,
                            borderColor: "rgba(255, 255, 255, 0.22)",
                          }
                        : {
                            backgroundColor: "rgba(255, 255, 255, 0.08)",
                            borderColor: "rgba(255, 255, 255, 0.18)",
                          }
                    }
                  >
                    <h2 className="font-bold text-sm sm:text-base leading-snug truncate text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]">
                      {list.title}
                    </h2>

                    <button
                      type="button"
                      onClick={(e) => handleDeleteList(e, list.id)}
                      className="p-1 -mr-1 rounded-lg text-white/80 opacity-80 hover:opacity-100 hover:text-red-300 hover:bg-black/25 transition cursor-pointer shrink-0"
                      title={t.deleteBtn}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Full-bleed background images (up to 4 equal-width columns) */}
                  <div
                    className="relative h-28 sm:h-32 w-full overflow-hidden"
                    style={{ backgroundColor: "rgba(10, 13, 20, 0.45)" }}
                  >
                    {photoItems.length > 0 ? (
                      <div className="flex w-full h-full">
                        {photoItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex-1 min-w-0 h-full overflow-hidden"
                          >
                            <img
                              src={item.image_url!}
                              alt={item.title}
                              className="w-full h-full object-cover block"
                            />
                          </div>
                        ))}
                      </div>
                    ) : fallbackItems.length > 0 ? (
                      <div className="flex w-full h-full">
                        {fallbackItems.map((item) => (
                          <div
                            key={item.id}
                            className="flex-1 min-w-0 h-full flex items-center justify-center text-2xl"
                            style={{
                              backgroundColor: item.color || "#3b82f6",
                            }}
                          >
                            <span className="drop-shadow-xs">
                              {item.emoji || "⭐"}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : list.mode === "tier" ? (
                      <div className="w-full h-full flex items-center justify-center px-4 opacity-35">
                        <div className="w-full flex gap-1">
                          {(list.tiers ?? []).slice(0, 5).map((tier) => (
                            <span
                              key={tier.id}
                              className="h-2 flex-1 rounded-full"
                              style={{ backgroundColor: tier.color }}
                            />
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {/* Bottom overlay metadata */}
                    <div className="absolute inset-x-0 bottom-0 px-3 py-1.5 bg-gradient-to-t from-black/75 via-black/35 to-transparent flex items-center justify-between text-[11px] font-medium text-white/90">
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

                  {/* Subtle inner crystal bevel */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/20"
                  />
                </div>
              );
            })}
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
