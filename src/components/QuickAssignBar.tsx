"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Pencil, Trash2, Undo2, X } from "lucide-react";
import { useApp } from "./AppProvider";
import type { TierDefinition, TierItem } from "@/lib/types";

interface QuickAssignBarProps {
  item: TierItem | null;
  tiers: TierDefinition[];
  onAssignTier: (itemId: string, tierId: string | null) => void;
  onMoveHorizontal: (itemId: string, dir: -1 | 1) => void;
  onEdit: (item: TierItem) => void;
  onDelete: (itemId: string) => void;
  onClose: () => void;
}

export function QuickAssignBar({
  item,
  tiers,
  onAssignTier,
  onMoveHorizontal,
  onEdit,
  onDelete,
  onClose,
}: QuickAssignBarProps) {
  const { t } = useApp();

  if (!item) return null;

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 pointer-events-none">
      {/* Mobile-only full item title bar above the assign bar */}
      <div className="sm:hidden px-3 pb-2">
        <div className="pointer-events-auto max-w-3xl mx-auto rounded-2xl border border-white/20 ring-1 ring-inset ring-white/10 bg-[#1f1f1f]/90 backdrop-blur-md px-3.5 py-2.5 shadow-xl">
          <div className="text-sm font-bold text-white leading-snug break-words">
            {item.title}
          </div>
        </div>
      </div>

      <div
        className="pointer-events-auto border-t shadow-2xl px-3 pt-3 pb-safe backdrop-blur-md"
        style={{
          backgroundColor: "color-mix(in srgb, var(--bg-secondary) 94%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-3xl mx-auto space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-xs opacity-65 shrink-0">{t.quickAssignTitle}</span>
              <span className="hidden sm:inline text-sm font-bold truncate">
                {item.title}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onMoveHorizontal(item.id, -1)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition cursor-pointer"
                title={t.moveLeft}
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onMoveHorizontal(item.id, 1)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition cursor-pointer"
                title={t.moveRight}
              >
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="p-1.5 rounded-lg hover:bg-white/10 transition cursor-pointer"
                title={t.editBtn}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                className="p-1.5 rounded-lg text-[#f49597] hover:bg-[#f49597]/15 transition cursor-pointer"
                title={t.deleteBtn}
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {tiers.map((tier) => {
              const active = item.tier_id === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => onAssignTier(item.id, tier.id)}
                  className={`min-w-[44px] h-10 px-2.5 rounded-xl font-extrabold text-sm text-slate-950 transition active:scale-95 cursor-pointer shrink-0 ${
                    active ? "ring-2 ring-white scale-[1.03]" : "opacity-90 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: tier.color }}
                >
                  {tier.label}
                </button>
              );
            })}

            {item.tier_id !== null && (
              <button
                type="button"
                onClick={() => onAssignTier(item.id, null)}
                className="h-10 px-3 rounded-xl text-xs font-semibold border hover:bg-white/10 transition flex items-center gap-1 shrink-0 cursor-pointer"
                style={{
                  backgroundColor: "var(--bg)",
                  borderColor: "var(--border)",
                }}
              >
                <Undo2 className="w-3.5 h-3.5" />
                {t.unrankAction}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
