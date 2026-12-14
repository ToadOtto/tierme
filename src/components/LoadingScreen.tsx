"use client";

import React from "react";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

export function LoadingScreen() {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden">
      <LiquidRainbowCanvas />

      <div className="relative z-10 select-none drop-shadow-[0_2px_12px_rgba(0,0,0,0.32)]">
        <div className="fx-aurora">TierMe</div>
      </div>
    </div>
  );
}
