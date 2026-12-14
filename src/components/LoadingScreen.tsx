"use client";

import React from "react";
import { Layers } from "lucide-react";
import { useApp } from "./AppProvider";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

export function LoadingScreen({ label }: { label?: string }) {
  const { t } = useApp();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      <LiquidRainbowCanvas />

      <div className="relative z-10 flex flex-col items-center gap-3 px-6 py-4 rounded-2xl bg-black/35 backdrop-blur-md border border-white/25 shadow-2xl text-white">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-300 via-amber-200 to-sky-300 flex items-center justify-center shadow-sm">
            <Layers className="w-5 h-5 text-slate-900" />
          </div>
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
