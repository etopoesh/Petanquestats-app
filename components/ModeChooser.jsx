import React from "react";
import { PINE, BORDER, INK, BRONZE } from "../constants";
import { useLang } from "../i18n/LangContext";

// Главный экран: стопка из трёх режимов — сверху «Партия», ниже «Тест», внизу «Тренировка».
// Под названием короткая подпись. Метка «идёт» при незавершённой записи.
export default function ModeChooser({ onPick, inProgress = {} }) {
  const { t } = useLang();

  const modes = [
    { key: "match", label: t("match"), tag: t("mode_match_tag"), style: { backgroundColor: "#fff", borderColor: BORDER, color: INK } },
    { key: "test", label: t("test"), tag: t("mode_test_tag"), style: { backgroundColor: "#fff", borderColor: PINE, color: PINE } },
    { key: "train", label: t("train"), tag: t("mode_train_tag"), style: { backgroundColor: PINE, borderColor: PINE, color: "#fff" } },
  ];

  return (
    <div className="rounded-lg border-2 p-4" style={{ borderColor: BORDER, backgroundColor: "white" }}>
      <div className="space-y-2">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => onPick(m.key)}
            className="w-full py-3 rounded-md font-bold text-sm border-2 relative"
            style={m.style}
          >
            <div className="leading-tight">{m.label}</div>
            {inProgress[m.key] && (
              <span
                className="absolute top-1.5 right-2 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded"
                style={{ backgroundColor: m.key === "train" ? "rgba(255,255,255,0.2)" : "#efe9dc", color: m.key === "train" ? "#fff" : BRONZE }}
              >
                {t("mode_in_progress")}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
