"use client";

import React from "react";

const LIQUID_BLOBS = [
  {
    id: "S",
    color: "#ff7f7f",
    anim: "liquid-drift-a",
    duration: "14s",
    delay: "-2s",
    style: { top: "-10%", left: "-15%", width: "85vw", height: "34vh" },
  },
  {
    id: "A",
    color: "#ffbf7f",
    anim: "liquid-drift-b",
    duration: "17s",
    delay: "-6s",
    style: { top: "6%", right: "-15%", width: "85vw", height: "34vh" },
  },
  {
    id: "B",
    color: "#ffff7f",
    anim: "liquid-drift-c",
    duration: "15s",
    delay: "-4s",
    style: { top: "22%", left: "-10%", width: "85vw", height: "34vh" },
  },
  {
    id: "C",
    color: "#7fff7f",
    anim: "liquid-drift-a",
    duration: "19s",
    delay: "-9s",
    style: { top: "38%", right: "-12%", width: "85vw", height: "34vh" },
  },
  {
    id: "D",
    color: "#7fbfff",
    anim: "liquid-drift-b",
    duration: "16s",
    delay: "-3s",
    style: { top: "54%", left: "-15%", width: "85vw", height: "34vh" },
  },
  {
    id: "E",
    color: "#7f7fff",
    anim: "liquid-drift-c",
    duration: "18s",
    delay: "-11s",
    style: { top: "68%", right: "-12%", width: "85vw", height: "34vh" },
  },
  {
    id: "F",
    color: "#ff7fff",
    anim: "liquid-drift-a",
    duration: "20s",
    delay: "-7s",
    style: { top: "82%", left: "-10%", width: "90vw", height: "36vh" },
  },
] as const;

export function LiquidBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Layer 1: Flowing top-to-bottom base vertical gradient */}
      <div className="liquid-base absolute inset-0" />

      {/* Layer 2: 7 morphing & swirling liquid blobs in S->F order */}
      <div
        className="absolute inset-0"
        style={{ filter: "blur(56px) saturate(1.25)" }}
      >
        {LIQUID_BLOBS.map((blob) => (
          <div
            key={blob.id}
            className="liquid-blob"
            style={{
              ...blob.style,
              background: `radial-gradient(circle at 50% 50%, ${blob.color} 0%, ${blob.color}cc 45%, transparent 78%)`,
              animation: `${blob.anim} ${blob.duration} ease-in-out ${blob.delay} infinite`,
            }}
          />
        ))}
      </div>

      {/* Layer 3: Contrast veil so UI text and cards remain crisp */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(10, 13, 20, 0.48)" }}
      />
    </div>
  );
}
