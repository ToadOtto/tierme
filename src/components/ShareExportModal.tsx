"use client";

import React, { useState } from "react";
import { Check, Copy, Download, Globe, Loader2, Send, X } from "lucide-react";
import { toPng } from "html-to-image";
import { useApp } from "./AppProvider";
import { getTelegramWebApp, triggerHaptic } from "@/lib/telegram-client";

interface ShareExportModalProps {
  open: boolean;
  title: string;
  slug: string;
  isPublic: boolean;
  boardRef: React.RefObject<HTMLDivElement | null>;
  onClose: () => void;
  onTogglePublic: (nextPublic: boolean) => Promise<void>;
}

export function ShareExportModal({
  open,
  title,
  slug,
  isPublic,
  boardRef,
  onClose,
  onTogglePublic,
}: ShareExportModalProps) {
  const { t, showToast } = useApp();
  const [toggling, setToggling] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  if (!open) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  const webShareUrl = `${origin}/share/${slug}`;
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(
    /^@/,
    ""
  );
  const tgDeepLink = botUsername
    ? `https://t.me/${botUsername}?startapp=${slug}`
    : webShareUrl;

  const handleToggle = async () => {
    setToggling(true);
    try {
      await onTogglePublic(!isPublic);
      triggerHaptic("selection");
    } finally {
      setToggling(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(webShareUrl);
      setCopied(true);
      triggerHaptic("success");
      showToast(t.linkCopied, "success");
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast(webShareUrl, "info");
    }
  };

  const handleShareTelegram = () => {
    const shareTarget = `https://t.me/share/url?url=${encodeURIComponent(
      tgDeepLink
    )}&text=${encodeURIComponent(title)}`;
    const tg = getTelegramWebApp();
    if (tg?.openTelegramLink) {
      tg.openTelegramLink(shareTarget);
    } else {
      window.open(shareTarget, "_blank", "noopener,noreferrer");
    }
  };

  const handleExportPng = async () => {
    const node = boardRef.current;
    if (!node) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(node, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#000000",
      });
      const link = document.createElement("a");
      const safeName = title
        .toLowerCase()
        .replace(/[^a-z0-9а-яё_-]+/gi, "-")
        .slice(0, 40);
      link.download = `tierme-${safeName || slug}.png`;
      link.href = dataUrl;
      link.click();
      triggerHaptic("success");
      showToast(t.pngSaved, "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : t.saveError,
        "error"
      );
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4">
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border p-5 pb-safe shadow-2xl space-y-4"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{t.shareTitle}</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg opacity-70 hover:opacity-100 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Public toggle */}
        <div
          className="p-3.5 rounded-xl border flex items-center justify-between gap-3"
          style={{
            backgroundColor: "var(--bg)",
            borderColor: "var(--border)",
          }}
        >
          <div className="flex items-start gap-2.5">
            <Globe className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-semibold">{t.publicAccessLabel}</div>
              <div className="text-xs opacity-70">{t.publicAccessDesc}</div>
            </div>
          </div>
          <button
            type="button"
            disabled={toggling}
            onClick={handleToggle}
            role="switch"
            aria-checked={isPublic}
            className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
              isPublic ? "bg-blue-500" : "bg-neutral-700"
            }`}
          >
            <div
              className={`w-5 h-5 rounded-full bg-white transition-transform ${
                isPublic ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        {isPublic && (
          <div className="space-y-2.5">
            <div
              className="text-xs px-3 py-2 rounded-xl border truncate opacity-80 select-all"
              style={{
                backgroundColor: "var(--bg)",
                borderColor: "var(--border)",
              }}
            >
              {webShareUrl}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold border hover:bg-white/5 transition flex items-center justify-center gap-1.5 cursor-pointer"
                style={{ borderColor: "var(--border)" }}
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {t.copyLink}
              </button>
              <button
                type="button"
                onClick={handleShareTelegram}
                className="py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600 transition flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {t.shareInTelegram}
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={handleExportPng}
          disabled={exporting}
          className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold border hover:bg-white/5 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          style={{
            backgroundColor: "var(--bg)",
            borderColor: "var(--border)",
          }}
        >
          {exporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          {exporting ? t.exportingPng : t.exportPng}
        </button>
      </div>
    </div>
  );
}
