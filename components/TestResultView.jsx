import React, { useState } from "react";
import { BORDER, CARD, SCALE_COLORS, PINE, INK } from "../constants";
import { useLang } from "../i18n/LangContext";
import { calcTestAthleteStats, calcTestStats, TEST_DISTANCES, TEST_MAX_POINTS } from "../utils/testStats";
import { TIR_EXERCISES, getTirExercise } from "../utils/tirDefinition";
import SchemeView from "./SchemeView";
import StatCell from "./StatCell";

function Square({ value, size = "w-5 h-5" }) {
  const v = Number(value) || 0;
  const color = SCALE_COLORS[v] || SCALE_COLORS[0];
  return (
    <div
      data-testid="test-square"
      data-value={v}
      className={`${size} rounded-sm text-[10px] font-bold text-white flex items-center justify-center`}
      style={{ backgroundColor: color }}
      title={String(v)}
    >
      {v}
    </div>
  );
}

export default function TestResultView({ record, compact = false }) {
  const { t } = useLang();
  const athletes = record?.athletes || [];
  const throws = record?.throws || [];
  const [selectedAthleteId, setSelectedAthleteId] = useState(athletes[0]?.id || null);
  const [expandedEx, setExpandedEx] = useState(null);
  const statsAll = calcTestStats(throws);

  const activeId = selectedAthleteId && athletes.some((a) => a.id === selectedAthleteId) ? selectedAthleteId : athletes[0]?.id;
  const active = athletes.find((a) => a.id === activeId) || athletes[0];
  const activeStats = active ? calcTestAthleteStats(throws, active.id) : null;

  const distLabels = TEST_DISTANCES.map(String);

  const renderAthlete = (ath, st) => {
    if (!ath || !st) return null;
    return (
      <div className="space-y-3">
        <div className="text-2xl font-black" style={{ letterSpacing: "-0.02em" }}>
          {t("total")} {st.total}/{TEST_MAX_POINTS}
        </div>

        <div className="rounded-lg border p-2" style={{ borderColor: BORDER, backgroundColor: "#fff" }}>
          <div className="grid gap-1 mb-1" style={{ gridTemplateColumns: "44px repeat(4, 28px) 1fr" }}>
            <div />
            {distLabels.map((d) => (
              <div key={d} className="text-[10px] font-bold text-center opacity-60">{d} м</div>
            ))}
            <div />
          </div>
          <div className="space-y-1">
            {TIR_EXERCISES.map((ex) => {
              const byEx = (throws || []).filter((x) => x.athleteId === ath.id && Number(x.atelier) === ex.atelier);
              const sumEx = byEx.reduce((s, x) => s + (Number(x.points) || 0), 0);
              const isOpen = expandedEx === `${ath.id}-${ex.atelier}`;
              return (
                <div key={ex.atelier}>
                  <button
                    type="button"
                    onClick={() => setExpandedEx(isOpen ? null : `${ath.id}-${ex.atelier}`)}
                    className="w-full grid gap-1 items-center rounded px-1 py-1 hover:opacity-90"
                    style={{ gridTemplateColumns: "44px repeat(4, 28px) 1fr" }}
                  >
                    <div className="flex justify-center"><SchemeView exercise={{ circleCm: 100, objects: ex.objects }} size={36} /></div>
                    {distLabels.map((d) => {
                      const thr = byEx.find((x) => String(x.distance) === d);
                      return <div key={d} className="flex justify-center">{thr ? <Square value={thr.points} /> : <div className="w-5 h-5 rounded-sm border" style={{ borderColor: BORDER }} />}</div>;
                    })}
                    <div className="text-xs font-bold text-right pr-1">{sumEx}/20</div>
                  </button>
                  {isOpen && (
                    <div className="px-2 pb-2 flex justify-center">
                      <div className="rounded-md border p-2 bg-white" style={{ borderColor: BORDER }}>
                        <SchemeView exercise={{ circleCm: 100, objects: ex.objects }} size={compact ? 180 : 220} highlightTarget />
                        <div className="text-[10px] text-center opacity-60 mt-1">{t("train_distance")} {byEx[0]?.distance || ""} м</div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <div className="grid gap-1 mt-1 pt-1 border-t" style={{ gridTemplateColumns: "44px repeat(4, 28px) 1fr", borderColor: BORDER }}>
            <div />
            {distLabels.map((d) => {
              const byD = (throws || []).filter((x) => x.athleteId === ath.id && String(x.distance) === d);
              const sumD = byD.reduce((s, x) => s + (Number(x.points) || 0), 0);
              return <div key={d} className="text-[10px] font-bold text-center">{sumD}/25</div>;
            })}
            <div />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <StatCell label={t("test_hits")} value={`${st.hits}/${st.throws}`} pctVal={st.hitPercent} />
          <StatCell label={t("test_fives")} value={`${st.tens}/${st.throws}`} pctVal={st.tensPercent} />
        </div>

        <div className="rounded-lg border p-2 bg-white" style={{ borderColor: BORDER }}>
          <div className="text-[11px] font-semibold uppercase tracking-wide mb-1.5 opacity-60">{t("train_distance")}</div>
          <div className="grid grid-cols-4 gap-2">
            {distLabels.map((d) => {
              const ds = st.byDistance?.[d] || { total: 0, hitPercent: "—", tensPercent: "—" };
              return (
                <div key={d} className="rounded p-2 text-center" style={{ backgroundColor: CARD }}>
                  <div className="text-[10px] font-bold">{d} м</div>
                  <div className="text-[11px] font-black">{ds.total}/25</div>
                  <div className="text-[9px] opacity-60">{t("test_hits")} {ds.hitPercent}</div>
                  <div className="text-[9px] opacity-60">{t("test_fives")} {ds.tensPercent}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-3">
      {athletes.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {athletes.map((a, i) => (
            <button
              key={a.id}
              onClick={() => setSelectedAthleteId(a.id)}
              className="px-3 py-1.5 rounded-full text-xs font-bold border-2"
              style={{ borderColor: activeId === a.id ? PINE : BORDER, backgroundColor: activeId === a.id ? PINE : "white", color: activeId === a.id ? "white" : INK }}
            >
              {a.name || t("train_default_athlete", { n: i + 1 })}
            </button>
          ))}
        </div>
      )}
      {renderAthlete(active, activeStats)}
      {athletes.length > 1 && (
        <div className="rounded-lg border p-2 bg-white" style={{ borderColor: BORDER }}>
          <div className="text-[11px] font-semibold uppercase tracking-wide mb-1.5 opacity-60">{t("total")}</div>
          <div className="space-y-1">
            {[...athletes]
              .map((a, i) => ({ a, i, st: calcTestAthleteStats(throws, a.id) }))
              .sort((x, y) => (y.st.total - x.st.total) || (y.st.tens - x.st.tens) || (y.st.threes - x.st.threes))
              .map(({ a, i, st }) => (
                <div key={a.id} className="grid grid-cols-2 gap-2 text-xs px-2 py-1.5 rounded" style={{ backgroundColor: CARD }}>
                  <div className="font-semibold truncate">{a.name || t("train_default_athlete", { n: i + 1 })}</div>
                  <div className="font-bold">{st.total}/{TEST_MAX_POINTS}</div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

