import React from "react";
import { CARD, GOOD, BAD, SCALE_COLORS } from "../../constants";

function groupByDistance(actions) {
  const groups = [];
  for (const a of actions || []) {
    const d = a?.distance == null ? "" : String(a.distance);
    const last = groups[groups.length - 1];
    if (last && last.distance === d) last.items.push(a);
    else groups.push({ distance: d, items: [a] });
  }
  return groups;
}

export default function ThrowStrip({ actions, scale = "binary" }) {
  const groups = groupByDistance(actions);
  return (
    <div className="rounded-lg p-2 overflow-x-auto" style={{ backgroundColor: CARD }}>
      <div className="flex gap-x-2 gap-y-1 items-end w-max min-w-full">
        {groups.map((g, gi) => (
          <div key={gi} className="flex flex-col items-start gap-0.5 shrink-0">
            {g.distance ? (
              <div className="text-[9px] font-bold opacity-60" style={{ lineHeight: 1 }}>{g.distance} м</div>
            ) : <div className="text-[9px]" style={{ lineHeight: 1, opacity: 0 }}>&nbsp;</div>}
            <div className="flex gap-1 flex-nowrap">
              {g.items.map((a) => {
                const value = typeof a.value === "number" ? a.value : (a.success ? 1 : 0);
                const color = scale === "five" ? (SCALE_COLORS[value] || SCALE_COLORS[0]) : (value === 1 || a.success ? GOOD : BAD);
                if (scale === "five") {
                  return (
                    <div
                      key={a.id}
                      data-testid="throw-square"
                      data-value={value}
                      className="w-5 h-5 rounded-sm text-[10px] font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: color }}
                      title={String(value)}
                    >
                      {value}
                    </div>
                  );
                }
                return (
                  <div
                    key={a.id}
                    data-testid="throw-square"
                    data-value={value}
                    className="w-4 h-4 rounded-sm"
                    style={{ backgroundColor: color }}
                    title={value === 1 ? "1" : "0"}
                  />
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
