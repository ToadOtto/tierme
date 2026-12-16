"use client";

import React, { useEffect, useState } from "react";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

const DESKTOP_SHELL_QUERY = "(min-width: 760px) and (min-height: 520px)";

export function LiquidRainbowBackground() {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_SHELL_QUERY);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
    >
      <LiquidRainbowCanvas
        darkened
        scrollReactive={!isDesktop}
        speed={isDesktop ? 0.8 : 1}
      />
    </div>
  );
}
