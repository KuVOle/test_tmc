import React from "react";

interface ItemRowProps {
    id: number;
    onClick: () => void;
    selected?: boolean;
}

export default function ItemRow({ id, onClick, selected }: ItemRowProps) {
    return (
        <button
            className={`row ${selected ? "selected" : ""}`}
            onClick={onClick}
            title={`ID ${id}`}
        >
            <span>#{id}</span>
        </button>
    );
}
