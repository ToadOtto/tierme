"use client";

import React, { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { Download, Layers, Loader2, Send } from "lucide-react";
import { toPng } from "html-to-image";
import { useApp } from "@/components/AppProvider";
import { LanguageToggle } from "@/components/LanguageToggle";
import { LoadingScreen } from "@/components/LoadingScreen";
import { MenuLoader } from "@/components/MenuLoader";
import { TierBoard } from "@/components/TierBoard";
import { RankBoard } from "@/components/RankBoard";
import { api } from "@/lib/api-client";
import type { TierListWithItems } from "@/lib/types";

export default function SharedListPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const { t, hasBooted, markBooted, showToast } = useApp();

  const [list, setList] = useState<TierListWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [exporting, setExporting] = useState(false);

  const boardRef = useRef<HTMLDivElement | null>(null);

  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(
    /^@/,
    ""
  );
  const botUrl = botUsername ? `https://t.me/${botUsername}` : null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getSharedList(slug)
      .then((res) => {
        if (!cancelled) {
          setList(res.list);
          setNotFound(false);
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (!loading) {
      markBooted();
    }
  }, [loading, markBooted]);

  const handleExportPng = async () => {
    if (!boardRef.current || !list) return;
    setExporting(true);
    try {
      const dataUrl = await toPng(boardRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: "#000000",
      });
      const link = document.createElement("a");
      link.download = `tierme-${list.slug}.png`;
      link.href = dataUrl;
      link.click();
      showToast(t.pngSaved, "success");
    } catch {
      showToast(t.saveError, "error");
    } finally {
      setExporting(false);
    }
  };

  if (loading) {
    return hasBooted ? <MenuLoader /> : <LoadingScreen />;
  }

  if (notFound || !list) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-5 relative">
        <div className="absolute top-4 right-4">
          <LanguageToggle />
        </div>
        <div
          className="max-w-md w-full rounded-2xl border p-7 text-center space-y-4"
          style={{
            backgroundColor: "var(--bg-secondary)",
            borderColor: "var(--border)",
          }}
        >
          <div className="text-4xl">🔒</div>
          <h1 className="text-xl font-bold">{t.shareNotFoundTitle}</h1>
          <p className="text-sm opacity-75">{t.shareNotFoundDesc}</p>
          {botUrl && (
            <a
              href={botUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 transition"
            >
              <Send className="w-4 h-4" />
              {t.createOwnList}
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-12">
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor:
            "color-mix(in srgb, var(--bg) 90%, transparent)",
          borderColor: "var(--border)",
        }}
      >
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500 via-amber-400 to-blue-500 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <div className="font-bold text-sm truncate">
                {list.title}
              </div>
              <div className="text-[11px] opacity-65 truncate">
                {t.sharedBy}{" "}
                {list.owner?.username
                  ? `@${list.owner.username}`
                  : list.owner?.first_name}{" "}
                · {t.readOnlyHint}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <LanguageToggle />
            <button
              type="button"
              onClick={handleExportPng}
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border hover:bg-white/5 transition cursor-pointer"
              style={{
                backgroundColor: "var(--bg-secondary)",
                borderColor: "var(--border)",
              }}
            >
              {exporting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
              PNG
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-3 sm:px-4 pt-5 space-y-6">
        {list.mode === "tier" ? (
          <TierBoard
            title={list.title}
            tiers={list.tiers}
            items={list.items}
            readOnly
            boardRef={boardRef}
          />
        ) : (
          <RankBoard
            title={list.title}
            items={list.items}
            readOnly
            boardRef={boardRef}
          />
        )}

        {botUrl && (
          <div className="flex justify-center pt-2">
            <a
              href={botUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-white bg-blue-500 hover:bg-blue-600 transition shadow-md"
            >
              <Send className="w-4 h-4" />
              {t.createOwnList}
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
