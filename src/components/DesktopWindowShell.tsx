"use client";

import React, { useEffect, useState } from "react";
import { LiquidRainbowCanvas } from "./LiquidRainbowCanvas";

const DESKTOP_SHELL_QUERY = "(min-width: 760px) and (min-height: 520px)";

export function DesktopWindowShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_SHELL_QUERY);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  return (
    <div className="desktop-app-stage relative z-10 min-h-dvh">
      <div className="desktop-app-shell">
        <div className="desktop-app-viewport">
          {isDesktop && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-0 overflow-hidden pointer-events-none select-none"
            >
              <LiquidRainbowCanvas
                darkened
                scrollReactive
                speed={1}
                brightnessBoost={1.15}
                contrastBoost={1.15}
                timeOffset={17.3}
              />
            </div>
          )}
          <div
            id="app-scroll-container"
            className="desktop-app-scroll relative z-10"
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
