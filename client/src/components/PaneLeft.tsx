import React, { useEffect, useRef, useState, useCallback } from "react";
import { fetchLeft, fetchMeta, MetaResponse, PageResponse } from "../api";
import { rq } from "../RequestQueue";
import ItemRow from "./ItemRow";
import { bus, fire } from "../bus";

export default function PaneLeft() {
    const [items, setItems] = useState<number[]>([]);
    const [nextCursor, setNextCursor] = useState<number | null>(0);
    const [filter, setFilter] = useState("");
    const [meta, setMeta] = useState<MetaResponse>({
        total: 0,
        selected: 0,
        available: 0
    });
    const scroller = useRef<HTMLDivElement | null>(null);
    const loadingRef = useRef(false);

    const resetAndLoad = useCallback(async () => {
        setItems([]);
        setNextCursor(0);
        const meta = await fetchMeta();
        setMeta(meta);
        const page: PageResponse = await fetchLeft({ cursor: 0, limit: 20, filter });
        setItems(page.items);
        setNextCursor(page.nextCursor);
    }, [filter]);

    useEffect(() => {
        resetAndLoad();
    }, [resetAndLoad]);

    const onScroll = async () => {
        const el = scroller.current;
        if (!el || loadingRef.current || nextCursor == null) return;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 50) {
            loadingRef.current = true;
            const page = await fetchLeft({ cursor: nextCursor, limit: 20, filter });
            setItems(prev => [...prev, ...page.items]);
            setNextCursor(page.nextCursor);
            loadingRef.current = false;
        }
    };

    const addToSelected = (id: number) => {
        rq.addSelect([id]); 
        fire("select:queued", { id });
        setItems(prev => prev.filter(x => x !== id)); 
        setTimeout(() => resetAndLoad(), 1200);
      };

    const onAddCustom = () => {
        const raw = prompt("Введите новый ID (целое число):");
        if (!raw) return;
        const id = Number(raw);
        if (!Number.isInteger(id)) return alert("Неверный ID");
        rq.addNewIds([id]);
    };

    return (
        <div className="pane">
            <div className="paneHeader">
                <div>
                    <strong>Доступные</strong>{" "}
                    <small>
                        ({meta.available} из {meta.total})
                    </small>
                </div>
                <button onClick={onAddCustom}>+ Добавить ID</button>
            </div>
            <input
                className="search"
                placeholder="Фильтр по ID"
                value={filter}
                onChange={e => setFilter(e.target.value)}
            />
            <div className="list" ref={scroller} onScroll={onScroll}>
                {items.map(id => (
                    <ItemRow key={id} id={id} onClick={() => addToSelected(id)} />
                ))}
                {nextCursor == null && <div className="end">— конец —</div>}
            </div>
        </div>
    );
}
