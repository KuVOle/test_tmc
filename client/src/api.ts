import axios from "axios";

export interface PageResponse {
    items: number[];
    nextCursor: number | null;
}

export interface MetaResponse {
    total: number;
    selected: number;
    available: number;
}

const api = axios.create({ baseURL: "http://localhost:3001" });

export const fetchLeft = (params: {
    cursor?: number;
    limit?: number;
    filter?: string;
}): Promise<PageResponse> => api.get("/left", { params }).then(r => r.data);

export const fetchRight = (params: {
    cursor?: number;
    limit?: number;
    filter?: string;
}): Promise<PageResponse> => api.get("/right", { params }).then(r => r.data);

export const fetchMeta = (): Promise<MetaResponse> =>
    api.get("/meta").then(r => r.data);

export const enqueueSelect = (ids: number[]) =>
    api.post("/select", { ids }).then(r => r.data);

export const enqueueUnselect = (ids: number[]) =>
    api.post("/unselect", { ids }).then(r => r.data);

export const enqueueReorder = (
    draggedId: number,
    overId: number | null,
    placement: "before" | "after"
) => api.post("/reorder", { draggedId, overId, placement }).then(r => r.data);

export const enqueueAdd = (ids: number[]) =>
    api.post("/add", { ids }).then(r => r.data);
