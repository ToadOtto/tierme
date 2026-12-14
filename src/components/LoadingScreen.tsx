"use client";

import React from "react";
import { useApp } from "./AppProvider";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

export function LoadingScreen({ label }: { label?: string }) {
  const { t } = useApp();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      <LiquidRainbowCanvas />

      <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-black/35 backdrop-blur-md border border-white/25 shadow-2xl text-white">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo.png"
            alt={t.appName}
            className="w-9 h-9 rounded-xl object-cover ring-1 ring-white/25"
          />
          <span className="text-xl font-extrabold tracking-tight">
            {t.appName}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-medium text-white/85">
          <span className="w-1.5 h-1.5 rounded-full bg-white/90 animate-pulse" />
          <span>{label ?? t.loading}</span>
        </div>
      </div>
    </div>
  );
}
