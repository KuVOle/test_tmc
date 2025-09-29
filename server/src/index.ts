import express, { Request, Response } from "express";
import cors from "cors";
import morgan from "morgan";
import dotenv from 'dotenv'
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

type Mutation =
    | { type: "select"; payload: { ids: number[] } }
    | { type: "unselect"; payload: { ids: number[] } }
    | { type: "reorder"; payload: { draggedId: number; overId: number | null; placement: "before" | "after" } };

const BASE_MAX = 1_000_000;
let allIds: number[] = Array.from({ length: BASE_MAX }, (_, i) => i + 1);
let selectedOrder: number[] = [];
const selectedSet = new Set<number>();
const allIdSet = new Set<number>(allIds);

const addQueue = new Set<number>();
let mutationQueue: Mutation[] = [];

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan("dev"));


const isValidId = (x: unknown): x is number => Number.isInteger(x);

function pageFromAll(cursor: number, limit: number, filter: string, excludeSelected = true) {
    const res: number[] = [];
    const match = (id: number) => (filter ? String(id).includes(filter) : true);
    let i = Math.max(0, cursor);
    while (i < allIds.length && res.length < limit) {
        const id = allIds[i];
        if ((!excludeSelected || !selectedSet.has(id)) && match(id)) res.push(id);
        i++;
    }
    return { items: res, nextCursor: i >= allIds.length ? null : i };
}

function pageFromSelected(cursor: number, limit: number, filter: string) {
    const res: number[] = [];
    const match = (id: number) => (filter ? String(id).includes(filter) : true);
    let i = Math.max(0, cursor);
    while (i < selectedOrder.length && res.length < limit) {
        const id = selectedOrder[i];
        if (match(id)) res.push(id);
        i++;
    }
    return { items: res, nextCursor: i >= selectedOrder.length ? null : i };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);



app.get("/meta", (req: Request, res: Response) => {
    res.json({
        total: allIds.length,
        selected: selectedOrder.length,
        available: allIds.length - selectedOrder.length
    });
});

app.get("/left", (req: Request, res: Response) => {
    const cursor = Number(req.query.cursor ?? 0);
    const limit = Number(req.query.limit ?? 20);
    const filter = String(req.query.filter ?? "");
    res.json(pageFromAll(cursor, limit, filter));
});

app.get("/right", (req: Request, res: Response) => {
    const cursor = Number(req.query.cursor ?? 0);
    const limit = Number(req.query.limit ?? 20);
    const filter = String(req.query.filter ?? "");
    res.json(pageFromSelected(cursor, limit, filter));
});

app.post("/select", (req: Request, res: Response) => {
    const ids = (req.body?.ids ?? []).filter(isValidId);
    if (ids.length) mutationQueue.push({ type: "select", payload: { ids } });
    res.json({ queued: ids.length });
});

app.post("/unselect", (req: Request, res: Response) => {
    const ids = (req.body?.ids ?? []).filter(isValidId);
    if (ids.length) mutationQueue.push({ type: "unselect", payload: { ids } });
    res.json({ queued: ids.length });
});

app.post("/reorder", (req: Request, res: Response) => {
    const { draggedId, overId = null, placement = "after" } = req.body ?? {};
    if (!isValidId(draggedId)) return res.status(400).json({ error: "Invalid draggedId" });
    mutationQueue.push({ type: "reorder", payload: { draggedId, overId, placement } });
    res.json({ queued: true });
});

app.post("/add", (req: Request, res: Response) => {
    const ids = (req.body?.ids ?? []).filter(isValidId);
    ids.forEach((id: number) => addQueue.add(id));
    res.json({ queued: ids.length });
});

// app.use(express.static(path.join(__dirname, "../../client/dist")));
// app.get("/", (_, res) => {
//   res.sendFile(path.join(__dirname, "../../client/dist/index.html"));
// });

setInterval(() => {
    if (mutationQueue.length === 0) return;
    const batch = mutationQueue;
    mutationQueue = [];

    for (const op of batch) {
        if (op.type === "select") {
            for (const id of op.payload.ids) {
                if (allIdSet.has(id) && !selectedSet.has(id)) {
                    selectedSet.add(id);
                    selectedOrder.push(id);
                }
            }
        } else if (op.type === "unselect") {
            const ids = new Set(op.payload.ids);
            selectedOrder = selectedOrder.filter((id) => !ids.has(id));
            ids.forEach((id) => selectedSet.delete(id));
        } else if (op.type === "reorder") {
            const { draggedId, overId, placement } = op.payload;
            if (!selectedSet.has(draggedId)) continue;
            const from = selectedOrder.indexOf(draggedId);
            if (from === -1) continue;
            selectedOrder.splice(from, 1);
            let to = selectedOrder.length;
            if (overId != null) {
                const overIdx = selectedOrder.indexOf(overId);
                if (overIdx !== -1) to = placement === "before" ? overIdx : overIdx + 1;
            }
            selectedOrder.splice(to, 0, draggedId);
        }
    }
}, 1000);

setInterval(() => {
    if (addQueue.size === 0) return;
    const toAdd = [...addQueue].filter((id) => !allIdSet.has(id));
    addQueue.clear();
    if (!toAdd.length) return;
    toAdd.sort((a, b) => a - b);
    toAdd.forEach((id) => allIdSet.add(id));
    allIds = mergeSorted(allIds, toAdd);
}, 10_000);

function mergeSorted(a: number[], b: number[]): number[] {
    const res: number[] = [];
    let i = 0,
        j = 0;
    while (i < a.length && j < b.length) {
        if (a[i] <= b[j]) res.push(a[i++]);
        else res.push(b[j++]);
    }
    while (i < a.length) res.push(a[i++]);
    while (j < b.length) res.push(b[j++]);
    return res;
}

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
