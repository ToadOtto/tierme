"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Loader2,
  Share2,
  SlidersHorizontal,
} from "lucide-react";
import { useApp } from "@/components/AppProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MenuLoader } from "@/components/MenuLoader";
import { TelegramGate } from "@/components/TelegramGate";
import { TierBoard } from "@/components/TierBoard";
import { RankBoard } from "@/components/RankBoard";
import { QuickAssignBar } from "@/components/QuickAssignBar";
import { ItemModal } from "@/components/ItemModal";
import { TierSettingsModal } from "@/components/TierSettingsModal";
import { ShareExportModal } from "@/components/ShareExportModal";
import { api } from "@/lib/api-client";
import {
  getTelegramWebApp,
  triggerHaptic,
} from "@/lib/telegram-client";
import type {
  TierDefinition,
  TierItem,
  TierListWithItems,
} from "@/lib/types";

export default function ListEditorPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const listId = params.id;
  const {
    t,
    isReady,
    isAuthorized,
    hasBooted,
    markBooted,
    showToast,
  } = useApp();

  const [list, setList] = useState<TierListWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">(
    "idle"
  );
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);

  const [itemModalOpen, setItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<TierItem | null>(null);
  const [tierSettingsOpen, setTierSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");

  const boardRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Telegram native BackButton integration
  useEffect(() => {
    const tg = getTelegramWebApp();
    if (!tg?.BackButton) return;
    const goBack = () => router.push("/");
    tg.BackButton.show();
    tg.BackButton.onClick(goBack);
    return () => {
      tg.BackButton?.offClick(goBack);
      tg.BackButton?.hide();
    };
  }, [router]);

  const loadList = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getList(listId);
      setList(res.list);
      setTitleDraft(res.list.title);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
      router.replace("/");
    } finally {
      setLoading(false);
    }
  }, [listId, router, showToast, t.saveError]);

  useEffect(() => {
    if (isReady && isAuthorized) {
      loadList();
    }
  }, [isReady, isAuthorized, loadList]);

  useEffect(() => {
    if (isReady && (!isAuthorized || (!loading && list))) {
      markBooted();
    }
  }, [isReady, isAuthorized, loading, list, markBooted]);

  const persistOrderDebounced = useCallback(
    (nextItems: TierItem[]) => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      setSaveState("saving");
      saveTimerRef.current = window.setTimeout(async () => {
        try {
          await api.reorderItems(
            listId,
            nextItems.map((i) => ({
              id: i.id,
              tier_id: i.tier_id,
              position: i.position,
            }))
          );
          setSaveState("saved");
        } catch (err) {
          setSaveState("idle");
          showToast(
            err instanceof Error ? err.message : t.saveError,
            "error"
          );
        }
      }, 350);
    },
    [listId, showToast, t.saveError]
  );

  const handleItemsChange = (nextItems: TierItem[]) => {
    setList((prev) => (prev ? { ...prev, items: nextItems } : prev));
    persistOrderDebounced(nextItems);
  };

  const handleAssignTier = (itemId: string, tierId: string | null) => {
    if (!list) return;
    const targetItem = list.items.find((i) => i.id === itemId);
    if (!targetItem) return;

    const others = list.items.filter((i) => i.id !== itemId);
    const sameTargetCount = others.filter((i) => i.tier_id === tierId).length;
    const updatedItem: TierItem = {
      ...targetItem,
      tier_id: tierId,
      position: sameTargetCount,
    };

    // Re-normalize positions per container
    const grouped = new Map<string, TierItem[]>();
    for (const item of [...others, updatedItem]) {
      const key = item.tier_id ?? "__pool__";
      const arr = grouped.get(key) ?? [];
      arr.push(item);
      grouped.set(key, arr);
    }

    const normalized: TierItem[] = [];
    for (const arr of grouped.values()) {
      arr
        .sort((a, b) => a.position - b.position)
        .forEach((item, idx) => normalized.push({ ...item, position: idx }));
    }

    triggerHaptic("selection");
    handleItemsChange(normalized);
  };

  const handleMoveHorizontal = (itemId: string, dir: -1 | 1) => {
    if (!list) return;
    const target = list.items.find((i) => i.id === itemId);
    if (!target) return;

    const siblings = list.items
      .filter((i) => i.tier_id === target.tier_id)
      .sort((a, b) => a.position - b.position);

    const idx = siblings.findIndex((i) => i.id === itemId);
    const nextIdx = idx + dir;
    if (idx === -1 || nextIdx < 0 || nextIdx >= siblings.length) return;

    const swapped = [...siblings];
    [swapped[idx], swapped[nextIdx]] = [swapped[nextIdx], swapped[idx]];
    const updatedSiblings = swapped.map((item, pos) => ({
      ...item,
      position: pos,
    }));

    const rest = list.items.filter((i) => i.tier_id !== target.tier_id);
    triggerHaptic("selection");
    handleItemsChange([...rest, ...updatedSiblings]);
  };

  const handleSaveItem = async (data: {
    title: string;
    image_url: string | null;
    emoji: string | null;
    color: string;
    score: number | null;
    note: string | null;
  }) => {
    if (!list) return;
    if (editingItem) {
      const { item } = await api.updateItem(list.id, editingItem.id, data);
      setList((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((i) => (i.id === item.id ? item : i)),
            }
          : prev
      );
      setSaveState("saved");
    } else {
      const { item } = await api.createItem(list.id, {
        ...data,
        tier_id: list.mode === "rank" ? "ranked" : null,
      });
      setList((prev) =>
        prev ? { ...prev, items: [...prev.items, item] } : prev
      );
      setSaveState("saved");
    }
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!list) return;
    try {
      await api.deleteItem(list.id, itemId);
      setList((prev) =>
        prev
          ? { ...prev, items: prev.items.filter((i) => i.id !== itemId) }
          : prev
      );
      if (selectedItemId === itemId) setSelectedItemId(null);
      setSaveState("saved");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    }
  };

  const handleSaveTiers = async (nextTiers: TierDefinition[]) => {
    if (!list) return;
    setSaveState("saving");
    try {
      const { list: updated } = await api.updateList(list.id, {
        tiers: nextTiers,
      });
      setList((prev) => (prev ? { ...prev, tiers: updated.tiers } : prev));
      setSaveState("saved");
    } catch (err) {
      setSaveState("idle");
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    }
  };

  const handleTogglePublic = async (nextPublic: boolean) => {
    if (!list) return;
    const { list: updated } = await api.updateList(list.id, {
      is_public: nextPublic,
    });
    setList((prev) =>
      prev ? { ...prev, is_public: updated.is_public } : prev
    );
  };

  const handleSaveTitle = async () => {
    setEditingTitle(false);
    if (!list) return;
    const trimmed = titleDraft.trim();
    if (!trimmed || trimmed === list.title) {
      setTitleDraft(list.title);
      return;
    }
    setSaveState("saving");
    try {
      const { list: updated } = await api.updateList(list.id, {
        title: trimmed,
      });
      setList((prev) => (prev ? { ...prev, title: updated.title } : prev));
      setSaveState("saved");
    } catch (err) {
      setTitleDraft(list.title);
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

  if (loading || !list) {
    return hasBooted ? <MenuLoader /> : <LoadingScreen />;
  }

  const selectedItem =
    list.mode === "tier"
      ? list.items.find((i) => i.id === selectedItemId) ?? null
      : null;

  return (
    <div
      className={`min-h-dvh ${selectedItem ? "pb-48 sm:pb-36" : "pb-12"}`}
    >
      {/* Editor Header */}
      <header
        className="sticky z-30 border-b backdrop-blur-md"
        style={{
          top: "var(--app-top-inset)",
          backgroundColor:
            "color-mix(in srgb, var(--bg) 90%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-6xl mx-auto px-3 sm:px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => router.push("/")}
              className="p-2 -ml-1 rounded-xl hover:bg-white/10 transition cursor-pointer shrink-0"
              aria-label={t.backBtn}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex-1">
              {editingTitle ? (
                <input
                  type="text"
                  value={titleDraft}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  onBlur={handleSaveTitle}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") handleSaveTitle();
                    if (e.key === "Escape") {
                      setTitleDraft(list.title);
                      setEditingTitle(false);
                    }
                  }}
                  autoFocus
                  maxLength={100}
                  className="w-full max-w-xs text-sm font-bold rounded-lg px-2 py-1 border outline-none focus:ring-1 focus:ring-[#92c5f7]/60"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border)",
                  }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingTitle(true)}
                  className="text-left block max-w-full cursor-pointer group"
                >
                  <div className="font-bold text-sm sm:text-base truncate group-hover:text-[#92c5f7] transition">
                    {list.title}
                  </div>
                </button>
              )}

              <div className="flex items-center gap-2 text-[11px] opacity-60">
                <span>
                  {list.mode === "tier" ? t.modeTier : t.modeRank} ·{" "}
                  {t.itemsCount(list.items.length)}
                </span>
                {saveState === "saving" && (
                  <span className="inline-flex items-center gap-1 text-[#92c5f7]">
                    <Loader2 className="w-3 h-3 animate-spin" />
                    {t.saving}
                  </span>
                )}
                {saveState === "saved" && (
                  <span className="inline-flex items-center gap-0.5 text-[#a4e59e]">
                    <Check className="w-3 h-3" />
                    {t.saved}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <div className="hidden sm:block">
              <LanguageToggle />
            </div>

            {list.mode === "tier" && (
              <button
                type="button"
                onClick={() => setTierSettingsOpen(true)}
                className="p-2 rounded-xl border hover:bg-white/5 transition cursor-pointer"
                style={{
                  backgroundColor: "var(--bg-secondary)",
                  borderColor: "var(--border)",
                }}
                title={t.tierSettings}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={() => setShareOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-neutral-900 bg-[#92c5f7] hover:bg-[#a6cff9] transition cursor-pointer shadow-xs"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t.shareTitle}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-3 sm:px-4 pt-4">
        {list.mode === "tier" ? (
          <TierBoard
            title={list.title}
            tiers={list.tiers}
            items={list.items}
            boardRef={boardRef}
            selectedItemId={selectedItemId}
            onSelectItem={(item) => {
              setSelectedItemId((prev) => (prev === item.id ? null : item.id));
              triggerHaptic("selection");
            }}
            onAddItem={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
            onItemsChange={handleItemsChange}
          />
        ) : (
          <RankBoard
            title={list.title}
            items={list.items}
            boardRef={boardRef}
            onAddItem={() => {
              setEditingItem(null);
              setItemModalOpen(true);
            }}
            onEditItem={(item) => {
              setEditingItem(item);
              setItemModalOpen(true);
            }}
            onDeleteItem={(itemId) => {
              if (window.confirm(t.deleteItemConfirm)) {
                handleDeleteItem(itemId);
              }
            }}
            onItemsChange={handleItemsChange}
          />
        )}
      </main>

      {list.mode === "tier" && (
        <QuickAssignBar
          item={selectedItem}
          tiers={[...list.tiers].sort((a, b) => a.order - b.order)}
          onAssignTier={handleAssignTier}
          onMoveHorizontal={handleMoveHorizontal}
          onEdit={(item) => {
            setEditingItem(item);
            setItemModalOpen(true);
          }}
          onDelete={(itemId) => {
            if (window.confirm(t.deleteItemConfirm)) {
              handleDeleteItem(itemId);
            }
          }}
          onClose={() => setSelectedItemId(null)}
        />
      )}

      <ItemModal
        open={itemModalOpen}
        listId={list.id}
        mode={list.mode}
        editingItem={editingItem}
        onClose={() => {
          setItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        onDelete={handleDeleteItem}
      />

      <TierSettingsModal
        open={tierSettingsOpen}
        tiers={list.tiers}
        onClose={() => setTierSettingsOpen(false)}
        onSave={handleSaveTiers}
      />

      <ShareExportModal
        open={shareOpen}
        title={list.title}
        slug={list.slug}
        isPublic={list.is_public}
        boardRef={boardRef}
        onClose={() => setShareOpen(false)}
        onTogglePublic={handleTogglePublic}
      />
    </div>
  );
}
