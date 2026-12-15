"use client";

import React, { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ArrowDown,
  ArrowUp,
  GripVertical,
  Pencil,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { useApp } from "./AppProvider";
import { BodyPortal } from "./BodyPortal";
import type { TierItem } from "@/lib/types";
import { triggerHaptic } from "@/lib/telegram-client";

function rankBadgeStyle(rank: number): string {
  if (rank === 1)
    return "bg-gradient-to-br from-[#f9e79f] to-[#f4d06f] text-neutral-900";
  if (rank === 2)
    return "bg-gradient-to-br from-[#e4e7ec] to-[#c4cad4] text-neutral-900";
  if (rank === 3)
    return "bg-gradient-to-br from-[#ebb38b] to-[#d9956c] text-neutral-900";
  return "bg-white/10 text-current";
}

interface RankRowProps {
  item: TierItem;
  index: number;
  total: number;
  readOnly: boolean;
  onMove?: (index: number, dir: -1 | 1) => void;
  onEdit?: (item: TierItem) => void;
  onDelete?: (itemId: string) => void;
}

function SortableRankRow({
  item,
  index,
  total,
  readOnly,
  onMove,
  onEdit,
  onDelete,
}: RankRowProps) {
  const { t } = useApp();
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.id,
    disabled: readOnly,
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
    borderColor: "var(--border)",
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className="flex items-center gap-2.5 sm:gap-3.5 p-2.5 sm:p-3 border-b last:border-b-0 transition-colors hover:bg-white/[0.02]"
    >
      {!readOnly && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="p-1 opacity-45 hover:opacity-100 cursor-grab active:cursor-grabbing touch-none shrink-0"
          aria-label="Drag"
        >
          <GripVertical className="w-4 h-4" />
        </button>
      )}

      {/* Position medal */}
      <div
        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl font-extrabold text-sm flex items-center justify-center shrink-0 ${rankBadgeStyle(
          index + 1
        )}`}
      >
        #{index + 1}
      </div>

      {/* Thumbnail */}
      <div
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl overflow-hidden shrink-0 flex items-center justify-center ring-1 ring-white/15"
        style={{ backgroundColor: item.image_url ? "#1a1a1a" : item.color || "#7da8dc" }}
      >
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={item.title}
            crossOrigin="anonymous"
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-xl">{item.emoji || "⭐"}</span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-sm sm:text-base truncate">
            {item.title}
          </span>
          {item.score !== null && (
            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#f6e38b]/20 text-[#f6e38b] shrink-0">
              <Star className="w-3 h-3 fill-[#f6e38b] text-[#f6e38b]" />
              {item.score}/10
            </span>
          )}
        </div>
        {item.note && (
          <p className="text-xs opacity-70 line-clamp-2 mt-0.5">{item.note}</p>
        )}
      </div>

      {/* Actions */}
      {!readOnly && (
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove?.(index, -1)}
            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 cursor-pointer"
            title={t.moveUp}
          >
            <ArrowUp className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={index === total - 1}
            onClick={() => onMove?.(index, 1)}
            className="p-1.5 rounded-lg hover:bg-white/10 disabled:opacity-25 cursor-pointer"
            title={t.moveDown}
          >
            <ArrowDown className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onEdit?.(item)}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
            title={t.editBtn}
          >
            <Pencil className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(item.id)}
            className="p-1.5 rounded-lg text-[#f49597] hover:bg-[#f49597]/15 cursor-pointer hidden sm:inline-flex"
            title={t.deleteBtn}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

interface RankBoardProps {
  title: string;
  items: TierItem[];
  readOnly?: boolean;
  boardRef?: React.RefObject<HTMLDivElement | null>;
  onAddItem?: () => void;
  onEditItem?: (item: TierItem) => void;
  onDeleteItem?: (itemId: string) => void;
  onItemsChange?: (nextItems: TierItem[]) => void;
}

export function RankBoard({
  title,
  items,
  readOnly = false,
  boardRef,
  onAddItem,
  onEditItem,
  onDeleteItem,
  onItemsChange,
}: RankBoardProps) {
  const { t } = useApp();
  const [activeId, setActiveId] = useState<string | null>(null);

  const ordered = useMemo(
    () => [...items].sort((a, b) => a.position - b.position),
    [items]
  );

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const commitOrder = (nextList: TierItem[]) => {
    const normalized = nextList.map((item, idx) => ({
      ...item,
      tier_id: "ranked",
      position: idx,
    }));
    triggerHaptic("selection");
    onItemsChange?.(normalized);
  };

  const handleMove = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= ordered.length) return;
    commitOrder(arrayMove(ordered, index, target));
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(String(event.active.id));
    triggerHaptic("light");
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = ordered.findIndex((i) => i.id === active.id);
    const newIndex = ordered.findIndex((i) => i.id === over.id);
    if (oldIndex === -1 || newIndex === -1) return;
    commitOrder(arrayMove(ordered, oldIndex, newIndex));
  };

  const activeItem = ordered.find((i) => i.id === activeId) ?? null;

  return (
    <div className="max-w-3xl mx-auto space-y-3">
      {!readOnly && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onAddItem}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-neutral-900 bg-[#92c5f7] hover:bg-[#a6cff9] active:scale-95 transition cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            {t.addItem}
          </button>
        </div>
      )}

      <div
        ref={boardRef}
        className="rounded-2xl border overflow-hidden"
        style={{
          borderColor: "var(--border)",
        }}
      >
        <div
          className="px-4 py-3 border-b flex items-center justify-between gap-2 bg-[#323232]/75 backdrop-blur-md"
          style={{
            borderColor: "var(--border)",
          }}
        >
          <span className="font-bold text-sm sm:text-base truncate">
            {title}
          </span>
          <span className="text-[11px] font-semibold opacity-50 shrink-0">
            TierMe
          </span>
        </div>

        <div style={{ backgroundColor: "var(--bg-secondary)" }}>
          {ordered.length === 0 ? (
            <div className="py-10 px-4 text-center">
              {!readOnly && (
                <button
                  type="button"
                  onClick={onAddItem}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-neutral-900 bg-[#92c5f7] hover:bg-[#a6cff9] cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  {t.addItem}
                </button>
              )}
            </div>
          ) : (
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
              onDragCancel={() => setActiveId(null)}
            >
              <SortableContext
                items={ordered.map((i) => i.id)}
                strategy={verticalListSortingStrategy}
              >
                {ordered.map((item, idx) => (
                  <SortableRankRow
                    key={item.id}
                    item={item}
                    index={idx}
                    total={ordered.length}
                    readOnly={readOnly}
                    onMove={handleMove}
                    onEdit={onEditItem}
                    onDelete={onDeleteItem}
                  />
                ))}
              </SortableContext>

              <BodyPortal>
                <DragOverlay>
                  {activeItem ? (
                    <div
                      className="px-4 py-3 rounded-xl border shadow-2xl font-bold text-sm"
                      style={{
                        backgroundColor: "var(--bg-section)",
                        borderColor: "var(--border)",
                      }}
                    >
                      {activeItem.title}
                    </div>
                  ) : null}
                </DragOverlay>
              </BodyPortal>
            </DndContext>
          )}
        </div>
      </div>
    </div>
  );
}
