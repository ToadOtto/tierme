"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { TIER_COLOR_PRESETS, type TierDefinition } from "@/lib/types";

interface TierSettingsModalProps {
  open: boolean;
  tiers: TierDefinition[];
  onClose: () => void;
  onSave: (tiers: TierDefinition[]) => Promise<void>;
}

export function TierSettingsModal({
  open,
  tiers,
  onClose,
  onSave,
}: TierSettingsModalProps) {
  const { t } = useApp();
  const [draft, setDraft] = useState<TierDefinition[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setDraft(tiers.map((row) => ({ ...row })));
    }
  }, [open, tiers]);

  if (!open) return null;

  const updateRow = (index: number, patch: Partial<TierDefinition>) => {
    setDraft((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  };

  const moveRow = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= draft.length) return;
    setDraft((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next.map((r, i) => ({ ...r, order: i }));
    });
  };

  const deleteRow = (index: number) => {
    if (draft.length <= 1) return;
    setDraft((prev) =>
      prev.filter((_, i) => i !== index).map((r, i) => ({ ...r, order: i }))
    );
  };

  const addRow = () => {
    if (draft.length >= 10) return;
    const id = `T${Date.now().toString(36).slice(-4)}`;
    const color = TIER_COLOR_PRESETS[draft.length % TIER_COLOR_PRESETS.length];
    setDraft((prev) => [
      ...prev,
      { id, label: "NEW", color, order: prev.length },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const cleaned = draft.map((row, idx) => ({
        ...row,
        label: row.label.trim() || row.id,
        order: idx,
      }));
      await onSave(cleaned);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 pb-safe shadow-2xl max-h-[88dvh] flex flex-col"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">{t.tierSettingsTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
          {draft.map((row, index) => (
            <div
              key={row.id}
              className="p-2.5 rounded-xl border space-y-2"
              style={{
                backgroundColor: "var(--bg)",
                borderColor: "var(--border)",
              }}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center font-extrabold text-xs text-slate-950"
                  style={{ backgroundColor: row.color }}
                >
                  {row.label.slice(0, 3)}
                </span>
                <input
                  type="text"
                  value={row.label}
                  maxLength={20}
                  placeholder={t.tierLabelPlaceholder}
                  onChange={(e) => updateRow(index, { label: e.target.value })}
                  className="flex-1 min-w-0 rounded-lg px-2.5 py-1.5 text-sm border outline-none focus:ring-1 focus:ring-blue-500"
                  style={{
                    backgroundColor: "var(--bg-secondary)",
                    borderColor: "var(--border)",
                  }}
                />
                <button
                  type="button"
                  disabled={index === 0}
                  onClick={() => moveRow(index, -1)}
                  className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={index === draft.length - 1}
                  onClick={() => moveRow(index, 1)}
                  className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={draft.length <= 1}
                  onClick={() => deleteRow(index)}
                  className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 disabled:opacity-30 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {TIER_COLOR_PRESETS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => updateRow(index, { color: c })}
                    className={`w-5 h-5 rounded-full cursor-pointer transition ${
                      row.color === c
                        ? "ring-2 ring-white scale-110"
                        : "opacity-70 hover:opacity-100"
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={addRow}
          disabled={draft.length >= 10}
          className="mt-3 w-full py-2 rounded-xl text-xs font-semibold border border-dashed hover:bg-white/5 transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-40"
          style={{ borderColor: "var(--border)" }}
        >
          <Plus className="w-4 h-4" />
          {t.addTierRow}
        </button>

        <div className="flex gap-2.5 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-sm font-medium border hover:bg-white/5 cursor-pointer"
            style={{ borderColor: "var(--border)" }}
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:opacity-50 cursor-pointer"
          >
            {saving ? t.saving : t.saveBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
