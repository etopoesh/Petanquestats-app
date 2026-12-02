import React from "react";
import { PINE, BORDER } from "../constants";
import { useLang } from "../i18n/LangContext";

// Главный экран: «Тренировка» или «Партия».
// Без фиксированного оверлея — иначе он закрывал бы язык сверху и копию снизу (§13.6–13.7).
export default function ModeChooser({ onPick }) {
  const { t } = useLang();

  return (
    <div className="rounded-lg border-2 p-4" style={{ borderColor: BORDER, backgroundColor: "white" }}>
      <div className="space-y-2">
        <button
          onClick={() => onPick("match")}
          className="w-full py-3 rounded-md font-bold text-white text-sm border-2"
          style={{ backgroundColor: PINE, borderColor: PINE }}
        >
          {t("match")}
        </button>
        <button
          onClick={() => onPick("train")}
          className="w-full py-3 rounded-md font-bold text-sm border-2"
          style={{ backgroundColor: "white", borderColor: PINE, color: PINE }}
        >
          {t("train")}
        </button>
      </div>
    </div>
  );
}
