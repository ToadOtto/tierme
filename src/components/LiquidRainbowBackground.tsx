"use client";

import React from "react";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

export function LiquidRainbowBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      <LiquidRainbowCanvas darkened scrollReactive />
    </div>
  );
}
