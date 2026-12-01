import React from "react";
import { BORDER, PINE } from "../../constants";

// Панель подтверждения, как у партии (confirmEndMatch / «Конец гейма»):
// рамка PINE, фон #dfe6df, кнопки «Да…» / «Отмена».
export default function ConfirmPanel({ isOpen, title, onConfirm, onCancel, children }) {
  if (!isOpen) return null;
  return (
    <div className="mb-4 p-3 rounded-md border-2 text-sm" style={{ borderColor: PINE, backgroundColor: "#dfe6df" }}>
      <div className="font-semibold mb-2">{title}</div>
      {children && <div className="mb-2">{children}</div>}
      <div className="flex gap-2">
        <button onClick={onConfirm} className="px-3 py-1.5 rounded text-white text-xs font-bold" style={{ backgroundColor: PINE }}>
          Да, закончить
        </button>
        <button onClick={onCancel} className="px-3 py-1.5 rounded text-xs font-bold border-2" style={{ borderColor: BORDER }}>
          Отмена
        </button>
      </div>
    </div>
  );
}
