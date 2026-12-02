import React from "react";
import { ChevronLeft } from "lucide-react";
import { INK } from "../../constants";
import { useLang } from "../../i18n/LangContext";

export default function BackButton({ onClick, className = "" }) {
  const { t } = useLang();
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1 text-xs font-semibold opacity-70 ${className}`.trim()}
      style={{ color: INK }}
    >
      <ChevronLeft size={14} /> {t("back")}
    </button>
  );
}
