import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

interface DragItemProps {
    id: number;
}

export default function DragItem({ id }: DragItemProps) {
    const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
        useSortable({ id });
    const style = { transform: CSS.Transform.toString(transform), transition };
    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`row ${isDragging ? "dragging" : ""}`}
            {...attributes}
            {...listeners}
        >
            <span>#{id}</span>
        </div>
    );
}
