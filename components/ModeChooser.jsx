import { PINE, BAD, BORDER, INK } from "../constants";
import { useLang } from "../i18n/LangContext";

// Новое окно выбора режима: «Тренировка» или «Партия».
// Кнопки оформлены по образцу существующих кнопок приложения (LogScreen/SetupScreen).
export default function ModeChooser({ onPick }) {
  const { t } = useLang();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ backgroundColor: "rgba(233, 228, 216, 0.92)" }}>
      <div className="w-full max-w-sm rounded-lg border-2 p-4" style={{ borderColor: BORDER, backgroundColor: "white" }}>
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
    </div>
  );
}
