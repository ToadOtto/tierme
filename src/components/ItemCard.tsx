"use client";

import React from "react";
import type { TierItem } from "@/lib/types";

interface ItemCardProps {
  item: TierItem;
  selected?: boolean;
  compact?: boolean;
  onClick?: () => void;
  dragHandleProps?: React.HTMLAttributes<HTMLDivElement>;
}

export function ItemCard({
  item,
  selected = false,
  compact = false,
  onClick,
  dragHandleProps,
}: ItemCardProps) {
  const sizeClass = compact
    ? "w-[66px] h-[66px] sm:w-[76px] sm:h-[76px]"
    : "w-[74px] h-[74px] sm:w-[86px] sm:h-[86px]";

  const bgColor = item.color || "#3b82f6";

  return (
    <div
      {...dragHandleProps}
      onClick={onClick}
      className={`${sizeClass} relative rounded-xl overflow-hidden select-none shrink-0 flex flex-col justify-end transition-transform active:scale-95 cursor-pointer group ${
        selected
          ? "ring-2 ring-white ring-offset-2 ring-offset-neutral-900 scale-[1.03] z-10"
          : "ring-1 ring-white/15 hover:ring-white/35"
      }`}
      style={{
        backgroundColor: item.image_url ? "#1a1a1a" : bgColor,
        touchAction: dragHandleProps ? "none" : "manipulation",
        WebkitUserSelect: "none",
        WebkitTouchCallout: "none",
      }}
      title={item.title}
    >
      {item.image_url ? (
        <>
          <img
            src={item.image_url}
            alt={item.title}
            draggable={false}
            crossOrigin="anonymous"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent px-1.5 pt-4 pb-1 opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none">
            <span className="block text-[10px] sm:text-[11px] font-semibold text-white leading-tight line-clamp-2 text-center drop-shadow">
              {item.title}
            </span>
          </div>
        </>
      ) : (
        <div className="w-full h-full p-1.5 flex flex-col items-center justify-center text-center bg-gradient-to-b from-white/10 to-black/25">
          {item.emoji && (
            <span className="text-xl sm:text-2xl leading-none mb-1 drop-shadow-xs">
              {item.emoji}
            </span>
          )}
          <span className="text-[10px] sm:text-[11px] font-bold text-white leading-tight line-clamp-3 break-words drop-shadow-xs">
            {item.title}
          </span>
        </div>
      )}
    </div>
  );
}
