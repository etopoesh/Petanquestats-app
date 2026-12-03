import React from "react";
import { PINE, INK, BORDER, CARD } from "../constants";

// SchemeView: статичная SVG-схема упражнения (§6.5).
// Данные: { circleCm:100, objects:[{kind,role,xCm,yCm}] }, центр (0,0), y вверх, стрелок внизу.
// Шар 7.4см, кошонет 3см. Цель — светлая с обводкой PINE; препятствия — тёмные; кошонет-цель — акцентный.

const BALL_R = 7.4 / 2;
const COCH_R = 3 / 2;

export default function SchemeView({ exercise, size = 120, highlightTarget = false, className = "" }) {
  const circleR = (exercise?.circleCm || 100) / 2;
  const pad = 6;
  const viewR = circleR + pad;
  const vb = [-viewR, -viewR, viewR * 2, viewR * 2].join(" ");
  const toSvgY = (yCm) => -yCm; // y вверх в данных -> вниз в SVG

  return (
    <svg
      width={size}
      height={size}
      viewBox={vb}
      className={className}
      aria-label="scheme"
      style={{ display: "block" }}
    >
      <circle cx={0} cy={0} r={circleR} fill="white" stroke={BORDER} strokeWidth={1.8} />
      {(exercise?.objects || []).map((obj, i) => {
        const r = obj.kind === "cochonnet" ? COCH_R : BALL_R;
        const isTarget = obj.role === "target";
        const isCoch = obj.kind === "cochonnet";
        let fill = "#3f3a36";
        let stroke = "#2b2724";
        let sw = 0.8;
        if (isTarget && isCoch) {
          fill = "#f7f3ea";
          stroke = PINE;
          sw = highlightTarget ? 2.2 : 1.8;
        } else if (isTarget) {
          fill = "#f7f3ea";
          stroke = PINE;
          sw = highlightTarget ? 2.2 : 1.8;
        } else if (isCoch) {
          fill = "#d4cec0";
          stroke = "#8a8375";
          sw = 1;
        } else {
          fill = "#55504a";
          stroke = "#35322e";
          sw = 0.8;
        }
        return (
          <circle
            key={i}
            cx={obj.xCm || 0}
            cy={toSvgY(obj.yCm || 0)}
            r={r}
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
        );
      })}
    </svg>
  );
}
