"use client";

import React, { useEffect, useState } from "react";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import { useApp } from "./AppProvider";
import { getTelegramWebApp } from "@/lib/telegram-client";

export function DesktopWindowShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useApp();
  const [expanded, setExpanded] = useState(false);
  const [inTelegram, setInTelegram] = useState(false);

  useEffect(() => {
    setInTelegram(Boolean(getTelegramWebApp()?.initData));
  }, []);

  const handleMinimize = () => {
    try {
      const tg = getTelegramWebApp();
      tg?.exitFullscreen?.();
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore fullscreen exit errors
    }
    setExpanded(false);
  };

  const handleToggleExpand = () => {
    setExpanded((prev) => {
      const next = !prev;
      if (next) {
        try {
          const tg = getTelegramWebApp();
          if (
            tg &&
            !tg.isFullscreen &&
            typeof tg.requestFullscreen === "function"
          ) {
            tg.requestFullscreen();
          }
        } catch {
          // Ignore fullscreen request errors
        }
      }
      return next;
    });
  };

  const handleClose = () => {
    try {
      const tg = getTelegramWebApp();
      if (tg?.close) {
        tg.close();
      } else {
        window.close();
      }
    } catch {
      // Ignore close errors
    }
  };

  return (
    <>
      <div className="desktop-window-bar" role="banner">
        <div className="flex items-center gap-2">
          <img
            src="/logo.png"
            alt={t.appName}
            className="w-5 h-5 rounded-md object-cover ring-1 ring-white/20"
          />
          <span className="text-xs font-bold tracking-tight text-white/90">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleMinimize}
            title={t.windowMinimize}
            aria-label={t.windowMinimize}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/12 transition cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleToggleExpand}
            title={expanded ? t.windowRestore : t.windowMaximize}
            aria-label={expanded ? t.windowRestore : t.windowMaximize}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:text-white hover:bg-white/12 transition cursor-pointer"
          >
            {expanded ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>

          {!inTelegram && (
            <button
              type="button"
              onClick={handleClose}
              title={t.windowClose}
              aria-label={t.windowClose}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-white/75 hover:bg-[#f49597]/25 hover:text-[#f49597] transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div
        className={`desktop-app-stage relative z-10 min-h-dvh ${
          expanded ? "is-expanded" : ""
        }`}
      >
        <div className="desktop-app-shell">
          <div id="app-scroll-container" className="desktop-app-scroll">
            {children}
          </div>
        </div>
      </div>
    </>
  );
}
