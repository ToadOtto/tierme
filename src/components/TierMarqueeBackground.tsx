"use client";

import React from "react";

const TIER_ROWS = [
  { id: "S", color: "#ff7f7f", direction: "right" as const },
  { id: "A", color: "#ffbf7f", direction: "left" as const },
  { id: "B", color: "#ffff7f", direction: "right" as const },
  { id: "C", color: "#7fff7f", direction: "left" as const },
  { id: "D", color: "#7fbfff", direction: "right" as const },
  { id: "E", color: "#7f7fff", direction: "left" as const },
  { id: "F", color: "#ff7fff", direction: "right" as const },
] as const;

const TILES = Array.from({ length: 14 }, (_, idx) => idx);

export function TierMarqueeBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none flex flex-col gap-2.5 sm:gap-3 py-2.5 sm:py-3"
      style={{ backgroundColor: "var(--bg)" }}
    >
      {TIER_ROWS.map((row) => (
        <div
          key={row.id}
          className="flex-1 min-h-0 flex items-center overflow-hidden"
        >
          <div
            className={`tier-marquee-track ${
              row.direction === "right"
                ? "tier-marquee-right"
                : "tier-marquee-left"
            }`}
          >
            {[0, 1].map((copy) => (
              <div
                key={copy}
                className="flex shrink-0 items-stretch h-full gap-2.5 sm:gap-3 pr-2.5 sm:pr-3"
              >
                {TILES.map((tile) => (
                  <div
                    key={tile}
                    className="h-full w-28 sm:w-40 shrink-0 rounded-2xl"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${row.color} 20%, #0e1117)`,
                      border: `1px solid color-mix(in srgb, ${row.color} 28%, transparent)`,
                      boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
