"use client";

import React, { useState } from "react";
import { Layers, ListOrdered, X } from "lucide-react";
import { useApp } from "./AppProvider";
import {
  CATEGORY_EMOJI,
  CATEGORY_IDS,
  type CategoryId,
  type ListMode,
} from "@/lib/types";
import { triggerHaptic } from "@/lib/telegram-client";

interface CreateListModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (data: {
    title: string;
    category: CategoryId;
    mode: ListMode;
  }) => Promise<void>;
}

export function CreateListModal({
  open,
  onClose,
  onCreate,
}: CreateListModalProps) {
  const { t } = useApp();
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CategoryId>("games");
  const [mode, setMode] = useState<ListMode>("tier");
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    try {
      await onCreate({ title: trimmed, category, mode });
      triggerHaptic("success");
      setTitle("");
      setCategory("games");
      setMode("tier");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 pb-safe shadow-2xl max-h-[90dvh] overflow-y-auto"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{t.createModalTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
            aria-label={t.cancelBtn}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
              {t.listTitleLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.listTitlePlaceholder}
              maxLength={100}
              autoFocus
              required
              className="w-full rounded-xl px-3.5 py-2.5 text-sm border outline-none focus:ring-2 focus:ring-blue-500/60"
              style={{
                backgroundColor: "var(--bg)",
                borderColor: "var(--border)",
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
              {t.modeLabel}
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setMode("tier");
                  triggerHaptic("selection");
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  mode === "tier"
                    ? "border-blue-500 bg-blue-500/15 ring-1 ring-blue-500"
                    : "opacity-75 hover:opacity-100"
                }`}
                style={
                  mode === "tier" ? undefined : { borderColor: "var(--border)" }
                }
              >
                <Layers className="w-5 h-5 mb-1.5 text-blue-400" />
                <div className="font-semibold text-sm">{t.modeTier}</div>
                <div className="text-[11px] opacity-70 leading-snug mt-0.5">
                  {t.modeTierDesc}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMode("rank");
                  triggerHaptic("selection");
                }}
                className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                  mode === "rank"
                    ? "border-blue-500 bg-blue-500/15 ring-1 ring-blue-500"
                    : "opacity-75 hover:opacity-100"
                }`}
                style={
                  mode === "rank" ? undefined : { borderColor: "var(--border)" }
                }
              >
                <ListOrdered className="w-5 h-5 mb-1.5 text-amber-400" />
                <div className="font-semibold text-sm">{t.modeRank}</div>
                <div className="text-[11px] opacity-70 leading-snug mt-0.5">
                  {t.modeRankDesc}
                </div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
              {t.categoryLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_IDS.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    setCategory(cat);
                    triggerHaptic("selection");
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition cursor-pointer inline-flex items-center gap-1.5 ${
                    category === cat
                      ? "bg-blue-500 text-white border-blue-500 shadow-sm"
                      : "hover:bg-white/5"
                  }`}
                  style={
                    category === cat
                      ? undefined
                      : {
                          backgroundColor: "var(--bg)",
                          borderColor: "var(--border)",
                        }
                  }
                >
                  <span>{CATEGORY_EMOJI[cat]}</span>
                  <span>{t.categories[cat]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium border hover:bg-white/5 transition cursor-pointer"
              style={{ borderColor: "var(--border)" }}
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={!title.trim() || submitting}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:opacity-50 transition cursor-pointer shadow-md"
            >
              {submitting ? t.saving : t.createBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
