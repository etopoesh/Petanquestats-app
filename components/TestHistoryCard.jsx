import React from "react";
import { Share2, FileDown, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { BORDER, BAD, CARD } from "../constants";
import { useLang } from "../i18n/LangContext";
import { calcTestAthleteStats, TEST_MAX_POINTS } from "../utils/testStats";
import TestResultView from "./TestResultView";

const fmtDate = (d) => {
  if (!d) return "";
  const dd = new Date(d);
  if (Number.isNaN(dd.getTime())) return d;
  return `${String(dd.getDate()).padStart(2, "0")}.${String(dd.getMonth() + 1).padStart(2, "0")}.${dd.getFullYear()}`;
};

export default function TestHistoryCard({ record, onShare, onDelete, onExport, expanded, setExpanded }) {
  const { t } = useLang();
  const isExpanded = expanded === record.id;
  const athletes = record.athletes || [];
  const throws = record.throws || [];

  const summary = athletes.length <= 1
    ? (() => { const a = athletes[0]; const st = a ? calcTestAthleteStats(throws, a.id) : { total: 0 }; return `${st.total}/${TEST_MAX_POINTS}`; })()
    : athletes.map((a, i) => {
        const st = calcTestAthleteStats(throws, a.id);
        const name = a.name || t("train_default_athlete", { n: i + 1 });
        return `${name} ${st.total}`;
      }).join(" · ");

  return (
    <div className="rounded-lg border-2 p-3 bg-white" style={{ borderColor: BORDER }}>
      <div className="flex items-start justify-between mb-2">
        <div className="cursor-pointer flex-1 mr-2" onClick={() => setExpanded(record.id)}>
          <div className="text-[10px] uppercase opacity-60 flex items-center gap-1 flex-wrap">
            <span>{fmtDate(record.date)}</span>
            <span>· {t("test_title")}</span>
          </div>
          <div className="text-sm font-bold mb-0.5">
            {athletes.length === 1 ? (athletes[0].name || t("train_default_athlete", { n: 1 })) : t("test_title")}
          </div>
          {!isExpanded && <div className="text-xs opacity-70">{summary}</div>}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onShare && (
            <button onClick={() => onShare(record)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} title={t("share_tip")}>
              <Share2 size={14} />
            </button>
          )}
          {onExport && (
            <button onClick={() => onExport(record)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} title={t("export_file_tip")}>
              <FileDown size={14} />
            </button>
          )}
          {onDelete && (
            <button onClick={() => onDelete(record.id)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER, color: BAD }} title={t("delete_tip")}>
              <Trash2 size={14} />
            </button>
          )}
          <button onClick={() => setExpanded(record.id)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} title={t("details_tip")}>
            {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>
      {isExpanded && (
        <div className="mt-3 pt-3 border-t" style={{ borderColor: BORDER }}>
          <TestResultView record={record} compact />
        </div>
      )}
    </div>
  );
}
