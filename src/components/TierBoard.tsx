"use client";

import React, { useCallback, useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Plus } from "lucide-react";
import { useApp } from "./AppProvider";
import { ItemCard } from "./ItemCard";
import type { TierDefinition, TierItem } from "@/lib/types";
import { triggerHaptic } from "@/lib/telegram-client";

const POOL_CONTAINER_ID = "__pool__";

interface SortableItemProps {
  item: TierItem;
  selected: boolean;
  readOnly: boolean;
  onSelect: (item: TierItem) => void;
}

function SortableTierItem({
  item,
  selected,
  readOnly,
  onSelect,
}: SortableItemProps) {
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
    opacity: isDragging ? 0.35 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <ItemCard
        item={item}
        selected={selected}
        onClick={readOnly ? undefined : () => onSelect(item)}
        dragHandleProps={readOnly ? undefined : { ...attributes, ...listeners }}
      />
    </div>
  );
}

interface TierRowProps {
  tier: TierDefinition;
  items: TierItem[];
  selectedItemId: string | null;
  readOnly: boolean;
  isDropTarget: boolean;
  emptyHint: string;
  onSelectItem: (item: TierItem) => void;
}

function TierRow({
  tier,
  items,
  selectedItemId,
  readOnly,
  isDropTarget,
  emptyHint,
  onSelectItem,
}: TierRowProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: tier.id,
    disabled: readOnly,
  });

  const highlighted = !readOnly && (isOver || isDropTarget);

  return (
    <div
      ref={setNodeRef}
      className={`flex items-stretch border-b last:border-b-0 transition-colors ${
        highlighted ? "bg-blue-500/15 ring-1 ring-inset ring-blue-400/50" : ""
      }`}
      style={{ borderColor: "var(--border)" }}
    >
      <div
        className="w-14 sm:w-20 shrink-0 flex items-center justify-center p-1.5 font-extrabold text-sm sm:text-base text-slate-950 text-center break-words leading-tight select-none"
        style={{ backgroundColor: tier.color }}
      >
        {tier.label}
      </div>

      <div className="flex-1 min-h-[88px] sm:min-h-[100px] p-2 flex flex-wrap items-center gap-2 content-start">
        <SortableContext
          items={items.map((i) => i.id)}
          strategy={rectSortingStrategy}
        >
          {items.map((item) => (
            <SortableTierItem
              key={item.id}
              item={item}
              selected={selectedItemId === item.id}
              readOnly={readOnly}
              onSelect={onSelectItem}
            />
          ))}
        </SortableContext>
        {items.length === 0 && !readOnly && (
          <span className="text-xs opacity-30 select-none pl-1">
            {emptyHint}
          </span>
        )}
      </div>
    </div>
  );
}

interface PoolDropzoneProps {
  items: TierItem[];
  selectedItemId: string | null;
  isDropTarget: boolean;
  onSelectItem: (item: TierItem) => void;
  onAddItem: () => void;
}

function UnrankedPool({
  items,
  selectedItemId,
  isDropTarget,
  onSelectItem,
  onAddItem,
}: PoolDropzoneProps) {
  const { t } = useApp();
  const { setNodeRef, isOver } = useDroppable({ id: POOL_CONTAINER_ID });

  const highlighted = isOver || isDropTarget;

  return (
    <div
      ref={setNodeRef}
      className={`rounded-2xl border p-3.5 transition-colors ${
        highlighted ? "ring-2 ring-blue-500 bg-blue-500/10" : ""
      }`}
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border)",
      }}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold">{t.unrankedPool}</h3>
          <span className="text-xs px-2 py-0.5 rounded-full bg-white/10 font-semibold">
            {items.length}
          </span>
        </div>

        <button
          type="button"
          onClick={onAddItem}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-blue-500 hover:bg-blue-600 active:scale-95 transition cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          {t.addItem}
        </button>
      </div>

      {items.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <SortableContext
            items={items.map((i) => i.id)}
            strategy={rectSortingStrategy}
          >
            {items.map((item) => (
              <SortableTierItem
                key={item.id}
                item={item}
                selected={selectedItemId === item.id}
                readOnly={false}
                onSelect={onSelectItem}
              />
            ))}
          </SortableContext>
        </div>
      ) : (
        <p className="text-xs opacity-60 py-3 text-center">{t.unrankedEmpty}</p>
      )}
    </div>
  );
}

interface TierBoardProps {
  title: string;
  tiers: TierDefinition[];
  items: TierItem[];
  readOnly?: boolean;
  selectedItemId?: string | null;
  boardRef?: React.RefObject<HTMLDivElement | null>;
  onSelectItem?: (item: TierItem) => void;
  onAddItem?: () => void;
  onItemsChange?: (nextItems: TierItem[]) => void;
}

export function TierBoard({
  title,
  tiers,
  items,
  readOnly = false,
  selectedItemId = null,
  boardRef,
  onSelectItem,
  onAddItem,
  onItemsChange,
}: TierBoardProps) {
  const { t } = useApp();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [overContainerId, setOverContainerId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    })
  );

  const sortedTiers = useMemo(
    () => [...tiers].sort((a, b) => a.order - b.order),
    [tiers]
  );

  const tierIdsSet = useMemo(
    () => new Set(sortedTiers.map((tr) => tr.id)),
    [sortedTiers]
  );

  const itemsByContainer = useMemo(() => {
    const map = new Map<string, TierItem[]>();
    for (const tier of sortedTiers) {
      map.set(tier.id, []);
    }
    map.set(POOL_CONTAINER_ID, []);

    const ordered = [...items].sort((a, b) => a.position - b.position);
    for (const item of ordered) {
      const containerKey =
        item.tier_id && tierIdsSet.has(item.tier_id)
          ? item.tier_id
          : POOL_CONTAINER_ID;
      map.get(containerKey)?.push(item);
    }
    return map;
  }, [items, sortedTiers, tierIdsSet]);

  const activeItem = useMemo(
    () => items.find((i) => i.id === activeId) ?? null,
    [items, activeId]
  );

  const findContainerOf = useCallback(
    (id: string): string | null => {
      if (id === POOL_CONTAINER_ID || tierIdsSet.has(id)) return id;
      const found = items.find((i) => i.id === id);
      if (!found) return null;
      return found.tier_id && tierIdsSet.has(found.tier_id)
        ? found.tier_id
        : POOL_CONTAINER_ID;
    },
    [items, tierIdsSet]
  );

  const collisionDetection = useCallback<CollisionDetection>(
    (args) => {
      const isContainer = (id: string) =>
        id === POOL_CONTAINER_ID || tierIdsSet.has(id);

      const pickPreferred = (
        collisions: ReturnType<CollisionDetection>
      ) => {
        if (collisions.length === 0) return [];
        const nonActive = collisions.filter(
          (c) => String(c.id) !== String(args.active.id)
        );
        const candidates = nonActive.length > 0 ? nonActive : collisions;
        const itemHit = candidates.find((c) => !isContainer(String(c.id)));
        if (itemHit) return [itemHit];
        const containerHit = candidates.find((c) => isContainer(String(c.id)));
        return containerHit ? [containerHit] : [candidates[0]];
      };

      const pointerHits = pointerWithin(args);
      if (pointerHits.length > 0) {
        return pickPreferred(pointerHits);
      }

      const rectHits = rectIntersection(args);
      if (rectHits.length > 0) {
        return pickPreferred(rectHits);
      }

      const cornerHits = closestCorners(args);
      const nonActiveCorners = cornerHits.filter(
        (c) => String(c.id) !== String(args.active.id)
      );
      return nonActiveCorners.length > 0 ? [nonActiveCorners[0]] : cornerHits;
    },
    [tierIdsSet]
  );

  const handleSelectItem = useCallback(
    (item: TierItem) => {
      if (activeId !== null) return;
      onSelectItem?.(item);
    },
    [activeId, onSelectItem]
  );

  const handleDragStart = (event: DragStartEvent) => {
    const id = String(event.active.id);
    setActiveId(id);
    setOverContainerId(findContainerOf(id));
    triggerHaptic("light");
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { over } = event;
    setOverContainerId(over ? findContainerOf(String(over.id)) : null);
  };

  const handleDragCancel = () => {
    setActiveId(null);
    setOverContainerId(null);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    setOverContainerId(null);
    if (readOnly || !onItemsChange) return;

    const { active, over } = event;
    if (!over) return;

    const draggedId = String(active.id);
    const overId = String(over.id);

    const sourceContainer = findContainerOf(draggedId);
    const targetContainer = findContainerOf(overId);
    if (!sourceContainer || !targetContainer) return;

    if (sourceContainer === targetContainer && overId === sourceContainer) {
      return;
    }

    const sourceList = [...(itemsByContainer.get(sourceContainer) ?? [])];
    const targetList =
      sourceContainer === targetContainer
        ? sourceList
        : [...(itemsByContainer.get(targetContainer) ?? [])];

    const oldIndex = sourceList.findIndex((i) => i.id === draggedId);
    if (oldIndex === -1) return;

    const updatedMap = new Map(itemsByContainer);

    if (sourceContainer === targetContainer) {
      const newIndex = sourceList.findIndex((i) => i.id === overId);
      if (newIndex === -1 || oldIndex === newIndex) return;
      updatedMap.set(sourceContainer, arrayMove(sourceList, oldIndex, newIndex));
    } else {
      const [moved] = sourceList.splice(oldIndex, 1);
      const nextTierId =
        targetContainer === POOL_CONTAINER_ID ? null : targetContainer;
      const movedUpdated: TierItem = { ...moved, tier_id: nextTierId };

      const overItemIndex = targetList.findIndex((i) => i.id === overId);
      if (overItemIndex >= 0) {
        targetList.splice(overItemIndex, 0, movedUpdated);
      } else {
        targetList.push(movedUpdated);
      }
      updatedMap.set(sourceContainer, sourceList);
      updatedMap.set(targetContainer, targetList);
    }

    const flattened: TierItem[] = [];
    for (const [containerId, list] of updatedMap.entries()) {
      const tierId = containerId === POOL_CONTAINER_ID ? null : containerId;
      list.forEach((item, idx) => {
        flattened.push({
          ...item,
          tier_id: tierId,
          position: idx,
        });
      });
    }

    triggerHaptic("selection");
    onItemsChange(flattened);
  };

  const poolItems = itemsByContainer.get(POOL_CONTAINER_ID) ?? [];

  const boardElement = (
    <div
      ref={boardRef}
      className="rounded-2xl border overflow-hidden shadow-lg"
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border)",
      }}
    >
      {/* Title strip inside exportable area */}
      <div
        className="px-3.5 py-2.5 border-b flex items-center justify-between gap-2"
        style={{
          backgroundColor: "var(--bg-section)",
          borderColor: "var(--border)",
        }}
      >
        <span className="font-bold text-sm sm:text-base truncate">{title}</span>
        <span className="text-[11px] font-semibold opacity-50 shrink-0">
          TierMe
        </span>
      </div>

      <div>
        {sortedTiers.map((tier) => (
          <TierRow
            key={tier.id}
            tier={tier}
            items={itemsByContainer.get(tier.id) ?? []}
            selectedItemId={selectedItemId}
            readOnly={readOnly}
            isDropTarget={overContainerId === tier.id}
            emptyHint={t.tierEmptyHint}
            onSelectItem={handleSelectItem}
          />
        ))}
      </div>
    </div>
  );

  if (readOnly) {
    return boardElement;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
    >
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="space-y-2">
          {boardElement}
          <p className="text-[11px] opacity-55 px-1 sm:hidden">
            {t.tapHintMobile}
          </p>
        </div>

        <div className="lg:sticky lg:top-20">
          <UnrankedPool
            items={poolItems}
            selectedItemId={selectedItemId}
            isDropTarget={overContainerId === POOL_CONTAINER_ID}
            onSelectItem={handleSelectItem}
            onAddItem={() => onAddItem?.()}
          />
        </div>
      </div>

      <DragOverlay>
        {activeItem ? (
          <div className="rotate-2 scale-105 shadow-2xl">
            <ItemCard item={activeItem} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
