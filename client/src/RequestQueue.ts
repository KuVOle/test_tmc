import {
    enqueueSelect,
    enqueueUnselect,
    enqueueReorder,
    enqueueAdd
} from "./api";

interface ReorderOp {
    draggedId: number;
    overId: number | null;
    placement: "before" | "after";
}

class RequestQueue {
    private pendingSelect = new Set<number>();
    private pendingUnselect = new Set<number>();
    private pendingReorders = new Map<number, ReorderOp>();
    private pendingAdds = new Set<number>();

    constructor() {
        setInterval(() => this.flushMutations(), 1000);
        setInterval(() => this.flushAdds(), 10_000);
    }

    addSelect(ids: number[]) {
        ids.forEach(id => {
            this.pendingUnselect.delete(id);
            this.pendingSelect.add(id);
        });
    }

    addUnselect(ids: number[]) {
        ids.forEach(id => {
            this.pendingSelect.delete(id);
            this.pendingUnselect.add(id);
        });
    }

    addReorder(draggedId: number, overId: number | null, placement: "before" | "after") {
        this.pendingReorders.set(draggedId, { draggedId, overId, placement });
    }

    addNewIds(ids: number[]) {
        ids.forEach(id => this.pendingAdds.add(id));
    }

    private async flushMutations() {
        const selects = [...this.pendingSelect];
        const unselects = [...this.pendingUnselect];
        const reorders = [...this.pendingReorders.values()];

        this.pendingSelect.clear();
        this.pendingUnselect.clear();
        this.pendingReorders.clear();

        try {
            if (selects.length) await enqueueSelect(selects);
            if (unselects.length) await enqueueUnselect(unselects);
            for (const r of reorders) {
                await enqueueReorder(r.draggedId, r.overId, r.placement);
            }
        } catch (e) {
            console.error("flushMutations error", e);
        }
    }

    private async flushAdds() {
        const adds = [...this.pendingAdds];
        this.pendingAdds.clear();
        if (!adds.length) return;
        try {
            await enqueueAdd(adds);
        } catch (e) {
            console.error("flushAdds error", e);
        }
    }
}

export const rq = new RequestQueue();
