"use client";

import React, { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { ITEM_COLOR_PRESETS, type ListMode, type TierItem } from "@/lib/types";
import { compressImageFile } from "@/lib/image-compress";
import { api } from "@/lib/api-client";
import { triggerHaptic } from "@/lib/telegram-client";

const QUICK_EMOJIS = [
  "🎮",
  "⚔️",
  "⛩️",
  "🎬",
  "📺",
  "🍜",
  "🍕",
  "☕",
  "🎧",
  "⭐",
  "🔥",
  "💎",
];

interface ItemModalProps {
  open: boolean;
  listId: string;
  mode: ListMode;
  editingItem?: TierItem | null;
  onClose: () => void;
  onSave: (data: {
    title: string;
    image_url: string | null;
    emoji: string | null;
    color: string;
    score: number | null;
    note: string | null;
  }) => Promise<void>;
  onDelete?: (itemId: string) => Promise<void>;
}

export function ItemModal({
  open,
  listId,
  mode,
  editingItem,
  onClose,
  onSave,
  onDelete,
}: ItemModalProps) {
  const { t, showToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [emoji, setEmoji] = useState("⭐");
  const [color, setColor] = useState(ITEM_COLOR_PRESETS[0]);
  const [score, setScore] = useState("");
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setTitle(editingItem.title);
      setImageUrl(editingItem.image_url);
      setEmoji(editingItem.emoji ?? "");
      setColor(editingItem.color ?? ITEM_COLOR_PRESETS[0]);
      setScore(editingItem.score !== null ? String(editingItem.score) : "");
      setNote(editingItem.note ?? "");
    } else {
      setTitle("");
      setImageUrl(null);
      setEmoji("⭐");
      setColor(
        ITEM_COLOR_PRESETS[
          Math.floor(Math.random() * ITEM_COLOR_PRESETS.length)
        ]
      );
      setScore("");
      setNote("");
    }
  }, [open, editingItem]);

  if (!open) return null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;
    setUploading(true);
    try {
      const compressed = await compressImageFile(rawFile);
      const uploadedUrl = await api.uploadImage(compressed, listId);
      setImageUrl(uploadedUrl);
      triggerHaptic("success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || submitting || uploading) return;

    setSubmitting(true);
    try {
      const parsedScore =
        score.trim() !== "" && Number.isFinite(Number(score))
          ? Math.max(0, Math.min(10, Math.round(Number(score) * 10) / 10))
          : null;

      await onSave({
        title: trimmed,
        image_url: imageUrl,
        emoji: emoji.trim() || null,
        color,
        score: parsedScore,
        note: note.trim() || null,
      });
      triggerHaptic("success");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem || !onDelete) return;
    if (!window.confirm(t.deleteItemConfirm)) return;
    setSubmitting(true);
    try {
      await onDelete(editingItem.id);
      triggerHaptic("medium");
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 pb-safe shadow-2xl max-h-[92dvh] overflow-y-auto"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">
            {editingItem ? t.editItemTitle : t.addItemTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Preview + photo upload */}
          <div className="flex items-center gap-3.5">
            <div
              className="w-20 h-20 rounded-xl overflow-hidden shrink-0 flex flex-col items-center justify-center text-center relative border"
              style={{
                backgroundColor: imageUrl ? "#111827" : color,
                borderColor: "var(--border)",
              }}
            >
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <>
                  {emoji && <span className="text-2xl leading-none">{emoji}</span>}
                  <span className="text-[10px] font-bold text-white px-1 mt-1 line-clamp-2">
                    {title || "Preview"}
                  </span>
                </>
              )}
            </div>

            <div className="flex-1 space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider opacity-70">
                {t.itemPhotoLabel}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border hover:bg-white/5 transition cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--bg)",
                    borderColor: "var(--border)",
                  }}
                >
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  {uploading
                    ? t.uploadingPhoto
                    : imageUrl
                      ? t.changePhoto
                      : t.uploadPhoto}
                </button>
                {imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl(null)}
                    className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-red-400 hover:bg-red-500/10 transition cursor-pointer"
                  >
                    {t.removePhoto}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Name */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
              {t.itemNameLabel}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={t.itemNamePlaceholder}
              maxLength={80}
              required
              autoFocus
              className="w-full rounded-xl px-3.5 py-2.5 text-sm border outline-none focus:ring-2 focus:ring-blue-500/60"
              style={{
                backgroundColor: "var(--bg)",
                borderColor: "var(--border)",
              }}
            />
          </div>

          {/* Emoji + Color (when no photo) */}
          {!imageUrl && (
            <>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                  {t.emojiLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={emoji}
                    onChange={(e) => setEmoji(e.target.value)}
                    maxLength={6}
                    className="w-12 text-center rounded-xl py-1.5 text-lg border outline-none"
                    style={{
                      backgroundColor: "var(--bg)",
                      borderColor: "var(--border)",
                    }}
                  />
                  <div className="flex gap-1 overflow-x-auto no-scrollbar py-0.5">
                    {QUICK_EMOJIS.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setEmoji(em)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0 cursor-pointer transition ${
                          emoji === em ? "bg-blue-500/25 ring-1 ring-blue-500" : "hover:bg-white/10"
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                  {t.colorLabel}
                </label>
                <div className="flex flex-wrap gap-2">
                  {ITEM_COLOR_PRESETS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setColor(c)}
                      className={`w-7 h-7 rounded-full cursor-pointer transition ${
                        color === c
                          ? "ring-2 ring-white ring-offset-2 ring-offset-slate-900 scale-110"
                          : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Optional score & note (always visible in rank mode, compact in tier mode) */}
          {mode === "rank" && (
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                  {t.scoreLabel}
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  step={0.5}
                  value={score}
                  onChange={(e) => setScore(e.target.value)}
                  placeholder="9.5"
                  className="w-full rounded-xl px-3.5 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-500/60"
                  style={{
                    backgroundColor: "var(--bg)",
                    borderColor: "var(--border)",
                  }}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider opacity-70 mb-1.5">
                  {t.noteLabel}
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t.notePlaceholder}
                  rows={2}
                  maxLength={300}
                  className="w-full rounded-xl px-3.5 py-2 text-sm border outline-none focus:ring-2 focus:ring-blue-500/60 resize-none"
                  style={{
                    backgroundColor: "var(--bg)",
                    borderColor: "var(--border)",
                  }}
                />
              </div>
            </div>
          )}

          <div className="flex items-center gap-2 pt-2">
            {editingItem && onDelete && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={submitting}
                className="p-2.5 rounded-xl text-red-400 border border-red-500/30 hover:bg-red-500/15 transition cursor-pointer"
                title={t.deleteBtn}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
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
              disabled={!title.trim() || submitting || uploading}
              className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 disabled:opacity-50 transition cursor-pointer shadow-md"
            >
              {submitting ? t.saving : t.saveBtn}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
