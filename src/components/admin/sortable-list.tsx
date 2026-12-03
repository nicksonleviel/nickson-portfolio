"use client";

import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Keyboard- and pointer-accessible sortable list. Rows render through
 * `renderRow`, which receives the drag handle to place where it wants.
 */
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  renderRow,
  className,
}: {
  items: T[];
  onReorder: (next: T[]) => void;
  renderRow: (item: T, handle: ReactNode, state: { dragging: boolean }) => ReactNode;
  className?: string;
}) {
  // dnd-kit generates ids from a module counter, which differs between the server
  // render and hydration. A stable React id removes the hydration mismatch.
  const dndId = useId();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = items.findIndex((i) => i.id === active.id);
    const to = items.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;
    onReorder(arrayMove(items, from, to));
  }

  return (
    <DndContext id={dndId} sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
      <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
        <ul className={cn("space-y-2", className)}>
          {items.map((item) => (
            <SortableRow key={item.id} id={item.id} render={(handle, state) => renderRow(item, handle, state)} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}

function SortableRow({
  id,
  render,
}: {
  id: string;
  render: (handle: ReactNode, state: { dragging: boolean }) => ReactNode;
}) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id });
  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      {...listeners}
      aria-label="Drag to reorder. Use space, then arrow keys."
      className="grid size-9 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-foreground active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </button>
  );
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn("relative transition-shadow", isDragging && "z-10 rounded-lg shadow-2xl ring-1 ring-accent")}
    >
      {render(handle, { dragging: isDragging })}
    </li>
  );
}
