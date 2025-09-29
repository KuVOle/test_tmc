import React from "react";
import PaneLeft from "./components/PaneLeft";
import PaneRight from "./components/PaneRight";

export default function App() {
    return (
        <div className="app">
            <h1>Список из 1 000 000 элементов</h1>
            <p className="hint">
                Левое окно — доступные, правое — выбранные. Клик по элементу слева
                добавляет его справа. Справа можно перетаскивать (Drag&Drop). Поиск —
                по подстроке ID. Все изменения батчатся (1с), добавления — раз в 10с.
                Данные общие для всех.
            </p>
            <div className="grid">
                <PaneLeft />
                <PaneRight />
            </div>
        </div>
    );
}
