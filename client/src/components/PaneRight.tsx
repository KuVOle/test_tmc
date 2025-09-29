import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  verticalListSortingStrategy
} from "@dnd-kit/sortable";
import { fetchRight, PageResponse } from "../api";
import { rq } from "../RequestQueue";
import DragItem from "./DragItem";
import { bus, fire } from "../bus";

export default function PaneRight() {
  const [items, setItems] = useState<number[]>([]);
  const [nextCursor, setNextCursor] = useState<number | null>(0);
  const [filter, setFilter] = useState("");
  const scroller = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);

  const resetAndLoad = useCallback(async () => {
    setItems([]);
    setNextCursor(0);
    const page: PageResponse = await fetchRight({ cursor: 0, limit: 20, filter });
    setItems(page.items);
    setNextCursor(page.nextCursor);
  }, [filter]);

  useEffect(() => {
    resetAndLoad();
  }, [resetAndLoad]);

  useEffect(() => {
    const onSelect = (e: Event) => {
      const { id } = (e as CustomEvent<{ id: number }>).detail;
      if (filter && !String(id).includes(filter)) return;
      setItems(prev => (prev.includes(id) ? prev : [...prev, id]));
      setTimeout(() => resetAndLoad(), 1200);
    };
    bus.addEventListener("select:queued", onSelect as EventListener);
    return () => bus.removeEventListener("select:queued", onSelect as EventListener);
  }, [filter, resetAndLoad]);

  const onScroll = async () => {
    const el = scroller.current;
    if (!el || loadingRef.current || nextCursor == null) return;
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 50) {
      loadingRef.current = true;
      const page = await fetchRight({ cursor: nextCursor, limit: 20, filter });
      setItems(prev => [...prev, ...page.items]);
      setNextCursor(page.nextCursor);
      loadingRef.current = false;
    }
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = items.indexOf(active.id);
    const newIndex = items.indexOf(over.id);
    if (oldIndex !== -1 && newIndex !== -1) {
      setItems(list => arrayMove(list, oldIndex, newIndex));
    }
    rq.addReorder(active.id, over.id, newIndex < oldIndex ? "before" : "after");
  };

  const handleRemove = (id: number) => {
    setItems(prev => prev.filter(x => x !== id));       
    rq.addUnselect([id]);                               
    fire("unselect:queued", { id });                   
    setTimeout(() => resetAndLoad(), 1200);             
  };

  return (
    <div className="pane">
      <div className="paneHeader">
        <div>
          <strong>Выбранные</strong>
        </div>
        <button onClick={() => setFilter("")}>Сбросить фильтр</button>
      </div>
      <input
        className="search"
        placeholder="Фильтр по ID"
        value={filter}
        onChange={e => setFilter(e.target.value)}
      />
      <div className="list" ref={scroller} onScroll={onScroll}>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext items={items} strategy={verticalListSortingStrategy}>
            {items.map(id => (
              <div key={id} onClick={() => handleRemove(id)}>
                <DragItem id={id} />
              </div>
            ))}
          </SortableContext>
        </DndContext>
        {nextCursor == null && <div className="end">— конец —</div>}
      </div>
    </div>
  );
}
