import React from "react";
import { RotateCcw, X } from "lucide-react";
import { CARD, BORDER, INK } from "../../constants";

export default function ThrowLog({
  title,
  undoLabel,
  onUndo,
  undoDisabled,
  items,
  emptyText,
  onDelete,
  deleteTitle,
  maxHeight = "max-h-48",
  rowBackground = CARD,
}) {
  return (
    <div data-testid="throw-log" className="rounded-lg border-2 p-3 bg-white" style={{ borderColor: BORDER }}>
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs font-bold uppercase opacity-70">{title}</div>
        <button
          onClick={onUndo}
          disabled={undoDisabled}
          className="flex items-center gap-1 text-xs font-semibold opacity-70"
          style={{ color: INK, opacity: undoDisabled ? 0.5 : 1 }}
        >
          <RotateCcw size={13} /> {undoLabel}
        </button>
      </div>
      <div className={`space-y-1.5 ${maxHeight} overflow-y-auto`}>
        {items.length === 0 ? (
          <div className="text-xs italic opacity-50 px-2 py-3">{emptyText}</div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between text-xs px-2 py-1.5 rounded"
              style={{ backgroundColor: rowBackground }}
            >
              <div className="truncate mr-2">
                <span className="font-bold">{item.player}</span>
                {item.detail ? <span> {item.detail}</span> : null}
                {item.resultText ? <>{" — "}<span className="font-bold" style={{ color: item.resultColor }}>{item.resultText}</span></> : null}
                {item.suffix ? <span>{item.suffix}</span> : null}
                {item.distance ? <span className="opacity-60"> {item.distance}</span> : null}
              </div>
              {onDelete && (
                <button
                  onClick={() => onDelete(item.id)}
                  className="p-0.5 rounded hover:opacity-70 shrink-0"
                  style={{ color: "#999" }}
                  title={deleteTitle}
                  aria-label={deleteTitle}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
