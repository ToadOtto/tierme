"use client";

import React from "react";

export function MenuLoader() {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center backdrop-blur-md bg-black/25"
      role="status"
      aria-label="Loading"
    >
      <svg
        className="w-11 h-11 animate-spin"
        viewBox="0 0 48 48"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id="tierme-menu-spinner"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor="#ffabb0" />
            <stop offset="22%" stopColor="#ffcfa6" />
            <stop offset="44%" stopColor="#fff5b0" />
            <stop offset="66%" stopColor="#adf5b8" />
            <stop offset="84%" stopColor="#abd9ff" />
            <stop offset="100%" stopColor="#fab8fa" />
          </linearGradient>
        </defs>
        <circle
          cx="24"
          cy="24"
          r="19"
          fill="none"
          stroke="rgba(255, 255, 255, 0.12)"
          strokeWidth="3.5"
        />
        <circle
          cx="24"
          cy="24"
          r="19"
          fill="none"
          stroke="url(#tierme-menu-spinner)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="86 42"
        />
      </svg>
    </div>
  );
}
