"use client";

import React, { useEffect, useRef } from "react";

const TIER_COLORS = [
  { id: "S", color: "#ff7f7f" },
  { id: "A", color: "#ffbf7f" },
  { id: "B", color: "#ffff7f" },
  { id: "C", color: "#7fff7f" },
  { id: "D", color: "#7fbfff" },
  { id: "E", color: "#7f7fff" },
  { id: "F", color: "#ff7fff" },
] as const;

const TILES = Array.from({ length: 12 }, (_, idx) => idx);
const VERTICAL_BLOCKS = [0, 1, 2] as const;

export function TierMarqueeBackground() {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const firstBlockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let rafId = 0;

    const updateScrollTransform = () => {
      rafId = 0;
      const container = scrollContainerRef.current;
      const firstBlock = firstBlockRef.current;
      if (!container || !firstBlock) return;

      const blockHeight = firstBlock.offsetHeight;
      if (blockHeight <= 0) return;

      // Block 0 and Block 2 have identical parity, so full cycle is 2 * blockHeight
      const period = blockHeight * 2;
      const scrollY = Math.max(0, window.scrollY || window.pageYOffset || 0);
      const offset = scrollY % period;
      container.style.transform = `translate3d(0, ${-offset}px, 0)`;
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateScrollTransform);
    };

    updateScrollTransform();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none"
      style={{ backgroundColor: "var(--bg)" }}
    >
      <div ref={scrollContainerRef} className="will-change-transform">
        {VERTICAL_BLOCKS.map((blockIdx) => (
          <div
            key={blockIdx}
            ref={blockIdx === 0 ? firstBlockRef : undefined}
            className="h-[100dvh] flex flex-col gap-2.5 sm:gap-3 pt-2.5 sm:pt-3"
          >
            {TIER_COLORS.map((tier, rowIdx) => {
              const isRight = (rowIdx + blockIdx) % 2 === 0;
              return (
                <div
                  key={`${blockIdx}-${tier.id}`}
                  className="flex-1 min-h-0 flex items-center overflow-hidden"
                >
                  <div
                    className={`tier-marquee-track ${
                      isRight ? "tier-marquee-right" : "tier-marquee-left"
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
                            className="h-full w-28 sm:w-44 shrink-0 rounded-2xl"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${tier.color} 20%, #0e1117)`,
                              border: `1px solid color-mix(in srgb, ${tier.color} 28%, transparent)`,
                              boxShadow:
                                "inset 0 1px 0 rgba(255, 255, 255, 0.04)",
                            }}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
