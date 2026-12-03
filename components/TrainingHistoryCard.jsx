import React from "react";
import { Share2, FileDown, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import { BORDER, BAD, CARD, EXERCISE_TYPES } from "../constants";
import { useLang } from "../i18n/LangContext";
import { athleteCountKey } from "../i18n/dictionary";
import ThrowStrip from "./ui/ThrowStrip";
import StatCell from "./StatCell";
import TrainingBinaryViz from "./TrainingBinaryViz";
import { calcTrainingPlayerStats, calcTrainingTotals } from "../utils/trainingStats";

const fmtDate = (d) => {
  if (!d) return "";
  const dd = new Date(d);
  if (Number.isNaN(dd.getTime())) return d;
  return `${String(dd.getDate()).padStart(2, "0")}.${String(dd.getMonth() + 1).padStart(2, "0")}.${dd.getFullYear()}`;
};

const fmtDur = (s) => {
  if (s == null || Number.isNaN(s)) return "—";
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
};

export default function TrainingHistoryCard({ record, onShare, onDelete, onExport, expanded, setExpanded }) {
  const { t, lang } = useLang();
  const isExpanded = expanded === record.id;
  const actions = record.actions || [];
  const scale = record.scale || "binary";
  const players = record.players || [];
  const totals = calcTrainingTotals(actions, scale, lang);
  const typeCfg = EXERCISE_TYPES.find((x) => x.key === record.type);

  const summary = scale === "binary"
    ? `${t("train_hit")} ${totals.hits}/${totals.total} · ${totals.hitRate}`
    : `${t("train_sum")} ${totals.sum}/${totals.maxSum} · ${t("train_avg").toLowerCase()} ${totals.avgText}`;

  const statCells = (s) => (scale === "binary"
    ? [
        { key: "hit", label: t("train_hit"), value: `${s.hits}/${s.total}`, pctVal: s.hitRate },
        { key: "ratio", label: t("train_ratio"), value: s.ratio },
        { key: "streakHit", label: t("train_streak_hit"), value: `${s.streakHit}` },
        { key: "streakMiss", label: t("train_streak_miss"), value: `${s.streakMiss}` },
      ]
    : [
        { key: "success", label: t("train_scale_success"), value: `${s.successes}/${s.total}`, pctVal: s.hitRate },
        { key: "ratio", label: t("train_ratio"), value: s.ratio },
        { key: "streakSuccess", label: t("train_streak_success"), value: `${s.streakHit}` },
        { key: "streakFail", label: t("train_streak_fail"), value: `${s.streakMiss}` },
        { key: "sum", label: t("train_sum"), value: `${s.sum}/${s.maxSum}` },
        { key: "avg", label: t("train_avg"), value: s.avgText },
      ]);

  const renderCells = (s) => statCells(s).map((cell) => (
    <StatCell key={cell.key} label={cell.label} value={cell.value} pctVal={cell.pctVal} />
  ));

  return (
    <div className="rounded-lg border-2 p-3 bg-white" style={{ borderColor: BORDER }}>
      <div className="flex items-start justify-between mb-2">
        <div className="cursor-pointer flex-1 mr-2" onClick={() => setExpanded(record.id)}>
          <div className="text-[10px] uppercase opacity-60 flex items-center gap-1 flex-wrap">
            <span>{fmtDate(record.date)}</span>
            {record.durationSec != null && <span>· {fmtDur(record.durationSec)}</span>}
            <span>· {t(athleteCountKey(lang, players.length), { n: players.length })}</span>
            {typeCfg && (
              <span className="px-1.5 py-0.5 rounded font-bold tracking-wide" style={{ backgroundColor: CARD }}>
                {t(typeCfg.labelKey)}
              </span>
            )}
          </div>
          <div className="text-sm font-bold mb-0.5">{record.title || record.description || "—"}</div>
          {!isExpanded && <div className="text-xs opacity-70">{summary}</div>}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {onShare && (
            <button onClick={() => onShare(record)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} title={t("share_tip")}>
              <Share2 size={14} />
            </button>
          )}
          {onExport && (
            <button onClick={() => onExport(record)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} title={t("export_training_file_tip")}>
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
        <div className="mt-3 pt-3 border-t space-y-3" style={{ borderColor: BORDER }}>
          {record.description ? <div className="text-xs opacity-70 whitespace-pre-wrap">{record.description}</div> : null}
          {players.map((p, i) => {
            const pActions = actions.filter((a) => a.playerId === p.id);
            const s = calcTrainingPlayerStats(actions, p.id, scale, lang);
            return (
              <div key={p.id || i} className="rounded-lg border p-2" style={{ borderColor: BORDER }}>
                <div className="text-xs font-bold mb-2">{p.name || t("train_default_athlete", { n: i + 1 })}</div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  {renderCells(s)}
                </div>
                {scale === "binary" ? (
                  <TrainingBinaryViz actions={pActions} />
                ) : (
                  <>
                    <div className="text-[10px] uppercase tracking-wide opacity-60 mb-1">{t("train_sequence")}</div>
                    <ThrowStrip actions={pActions} scale={scale} />
                  </>
                )}
              </div>
            );
          })}
          {players.length >= 2 && (
            <div className="rounded-lg border p-2" style={{ borderColor: BORDER }}>
              <div className="text-xs font-bold mb-2">{t("total")}</div>
              <div className="grid grid-cols-2 gap-2">
                {renderCells(totals)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
