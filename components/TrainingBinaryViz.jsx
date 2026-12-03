import React, { useMemo } from "react";
import { useLang } from "../i18n/LangContext";

const GOOD = "#3C7A4B";
const BAD = "#A23B32";
const BORDER = "#c9c2b0";
const PINE = "#2F5233";
const AMBER = "#C8860D";

function calcRuns(values) {
  const out = [];
  if (!values.length) return out;
  let s = 0;
  for (let i = 1; i <= values.length; i++) {
    if (i === values.length || values[i] !== values[s]) {
      out.push({ v: values[s], start: s, len: i - s });
      s = i;
    }
  }
  return out;
}

function StatCard({ value, label }) {
  return (
    <div className="rounded-lg border-2 p-2 text-center" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
      <div className="text-lg font-black leading-tight">{value}</div>
      <div className="text-[9px] uppercase tracking-wide opacity-60 mt-0.5">{label}</div>
    </div>
  );
}

function ThrowStripViz({ actions }) {
  const groups = [];
  actions.forEach((a) => {
    const d = a.distance == null || a.distance === "" ? "" : String(a.distance);
    const v = Number(a.value) > 0 ? 1 : 0;
    const last = groups[groups.length - 1];
    if (last && last.d === d) last.items.push({ v, id: a.id });
    else groups.push({ d, items: [{ v, id: a.id }] });
  });
  return (
    <div className="rounded-lg p-2 overflow-x-auto" style={{ backgroundColor: "#E9E4D8" }}>
      <div className="flex gap-x-2 items-end w-max min-w-full">
        {groups.map((g, gi) => (
          <div key={gi} className="flex flex-col items-start gap-0.5 shrink-0">
            {g.d ? <div className="text-[9px] font-bold opacity-60" style={{ lineHeight: 1 }}>{g.d} м</div> : <div className="text-[9px]" style={{ lineHeight: 1, opacity: 0 }}>&nbsp;</div>}
            <div className="flex gap-1 flex-nowrap">
              {g.items.map((it, i) => (
                <div key={it.id || i} className="w-4 h-4 rounded-sm shrink-0" style={{ backgroundColor: it.v ? GOOD : BAD }} title={it.v ? "1" : "0"} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LineChart({ values, cum, roll6, bursts, n }) {
  const W = 880, H = 330, padL = 50, padR = 18, padT = 16, padB = 30;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const step = plotW / Math.max(1, n);
  const x = (i) => padL + (i + 0.5) * step;
  const yPct = (p) => padT + plotH * (1 - p / 100);
  const levelY = (v) => (v ? padT + 2.5 : padT + plotH - 2.5);
  const runs = calcRuns(values);
  let cumD = "";
  cum.forEach((p, i) => { cumD += (cumD ? " L" : "M") + x(i).toFixed(1) + " " + yPct(p).toFixed(1); });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
      {bursts.map(([s, e], bi) => bi % 2 === 0 ? <rect key={bi} x={padL + s * step} y={padT} width={(e - s + 1) * step} height={plotH} fill={PINE} opacity={0.055} /> : null)}
      {[0, 50, 100].map((p) => {
        const y = yPct(p);
        return <g key={p}>
          <line x1={padL} x2={padL + plotW} y1={y} y2={y} stroke={BORDER} strokeWidth={p === 50 ? 1.2 : 1} strokeDasharray={p === 50 ? "4 4" : "none"} opacity={p === 50 ? 0.9 : 0.6} />
          <text x={padL - 8} y={y + 3.5} textAnchor="end" fontSize="10" fill="#262421" opacity="0.6" fontWeight={p === 50 ? 700 : 400}>{p}%</text>
        </g>;
      })}
      {Array.from({ length: n }, (_, i) => i).filter((i) => i % 10 === 9).map((i) => (
        <g key={i}><line x1={x(i)} x2={x(i)} y1={padT + plotH} y2={padT + plotH + 4} stroke={BORDER} /><text x={x(i)} y={padT + plotH + 17} textAnchor="middle" fontSize="10" fill="#262421" opacity="0.55">{i + 1}</text></g>
      ))}
      {values.map((v, i) => i === 0 || v === values[i - 1] ? null : <line key={"t"+i} x1={x(i) - step / 2} x2={x(i) - step / 2} y1={levelY(values[i - 1])} y2={levelY(v)} stroke="#8a867c" strokeWidth="1" opacity="0.45" />)}
      {runs.map((r, i) => <rect key={i} x={x(r.start) - step / 2} y={levelY(r.v) - 1.6} width={r.len * step} height={3.2} rx={1.6} fill={r.v ? GOOD : BAD} opacity="0.95" />)}
      {cumD && <path d={cumD} fill="none" stroke={PINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity="0.9" />}
    </svg>
  );
}

function RollingChart({ roll6, bursts, n, overallPct }) {
  const W = 880, H = 190, padL = 50, padR = 18, padT = 14, padB = 28;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const step = plotW / Math.max(1, n);
  const x = (i) => padL + (i + 0.5) * step;
  const yPct = (p) => padT + plotH * (1 - p / 100);
  const color = "#A9761F";
  let d = "";
  roll6.forEach((p, i) => { if (p == null) return; d += (d ? " L" : "M") + x(i).toFixed(1) + " " + yPct(p).toFixed(1); });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
      {bursts.map(([s, e], bi) => bi % 2 === 0 ? <rect key={bi} x={padL + s * step} y={padT} width={(e - s + 1) * step} height={plotH} fill={PINE} opacity={0.045} /> : null)}
      {[0, 100].map((p) => <g key={p}><line x1={padL} x2={padL + plotW} y1={yPct(p)} y2={yPct(p)} stroke={BORDER} strokeWidth="1" opacity="0.6" /><text x={padL - 8} y={yPct(p) + 3.5} textAnchor="end" fontSize="10" fill="#262421" opacity="0.6">{p}%</text></g>)}
      <line x1={padL} x2={padL + plotW} y1={yPct(overallPct)} y2={yPct(overallPct)} stroke={BORDER} strokeWidth="1.2" strokeDasharray="4 4" />
      {Array.from({ length: n }, (_, i) => i).filter((i) => i % 10 === 9).map((i) => <g key={i}><line x1={x(i)} x2={x(i)} y1={padT + plotH} y2={padT + plotH + 4} stroke={BORDER} /><text x={x(i)} y={padT + plotH + 17} textAnchor="middle" fontSize="10" fill="#262421" opacity="0.55">{i + 1}</text></g>)}
      {d && <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity="0.95" />}
      {roll6.map((p, i) => p == null ? null : <circle key={i} cx={x(i)} cy={yPct(p)} r={1.7} fill={color} />)}
    </svg>
  );
}

function StreakHistogram({ counts, maxLen, color, label }) {
  const W = 420, H = 190, padL = 28, padR = 10, padT = 24, padB = 44;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const lens = [];
  for (let k = 2; k <= Math.max(2, maxLen); k++) { if ((counts[k] || 0) > 0) lens.push(k); }
  if (lens.length === 0) return <div className="text-xs opacity-50 py-2 text-center">—</div>;
  const max = Math.max(1, ...lens.map((k) => counts[k] || 0));
  const slot = plotW / lens.length;
  const bw = Math.min(slot * 0.5, 40);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img">
      {lens.map((k, i) => {
        const c = counts[k] || 0;
        const h = (plotH * c) / max;
        const cx = padL + slot * (i + 0.5);
        return <g key={k}>
          <rect x={cx - bw / 2} y={padT + plotH - Math.max(h, 1)} width={bw} height={Math.max(h, 1)} rx={4} fill={color} opacity={0.92} />
          <text x={cx} y={padT + plotH - Math.max(h, 1) - 6} textAnchor="middle" fontSize="12" fontWeight="800" fill="#262421">{c}</text>
          <text x={cx} y={padT + plotH + 16} textAnchor="middle" fontSize="10.5" fill="#262421" opacity="0.6">{k}</text>
        </g>;
      })}
      <line x1={padL} x2={padL + plotW} y1={padT + plotH} y2={padT + plotH} stroke={BORDER} />
      <text x={padL + plotW / 2} y={H - 12} textAnchor="middle" fontSize="9.5" fill="#262421" opacity="0.45">{label}</text>
    </svg>
  );
}

export default function TrainingBinaryViz({ actions }) {
  const { t } = useLang();
  const data = useMemo(() => {
    const values = actions.map((a) => (Number(a.value) > 0 ? 1 : 0));
    const n = values.length;
    if (!n) return null;
    const successes = values.reduce((a, b) => a + b, 0);
    const pct = Math.round((100 * successes) / n);
    const runs = calcRuns(values);
    const hitCounts = {}, missCounts = {};
    let maxHit = 0, maxMiss = 0;
    runs.forEach((r) => {
      if (r.v) { maxHit = Math.max(maxHit, r.len); if (r.len >= 2) hitCounts[r.len] = (hitCounts[r.len] || 0) + 1; }
      else { maxMiss = Math.max(maxMiss, r.len); if (r.len >= 2) missCounts[r.len] = (missCounts[r.len] || 0) + 1; }
    });
    const cum = values.map((_, i) => (100 * values.slice(0, i + 1).reduce((a, b) => a + b, 0)) / (i + 1));
    const roll6 = values.map((_, i) => (i < 5 ? null : (100 * values.slice(i - 5, i + 1).reduce((a, b) => a + b, 0)) / 6));
    // bursts by time gap >= 5s
    const times = actions.map((a) => new Date(a.ts || a.date || 0).getTime());
    const bursts = [];
    let start = 0;
    for (let i = 1; i < n; i++) {
      if (times[i] && times[i - 1] && (times[i] - times[i - 1]) / 1000 >= 5) { bursts.push([start, i - 1]); start = i; }
    }
    bursts.push([start, n - 1]);
    return { values, n, successes, pct, hitCounts, missCounts, maxHit, maxMiss, cum, roll6, bursts };
  }, [actions]);

  if (!data) return null;
  const { values, n, successes, pct, hitCounts, missCounts, maxHit, maxMiss, cum, roll6, bursts } = data;

  return (
    <div className="space-y-3 mt-3">
      <div className="grid grid-cols-3 gap-2">
        <StatCard value={`${pct}%`} label={`${t("train_hit")} ${successes}/${n}`} />
        <StatCard value={String(maxHit)} label={t("train_streak_hit")} />
        <StatCard value={String(maxMiss)} label={t("train_streak_miss")} />
      </div>

      <div className="rounded-lg border-2 p-2" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
        <div className="text-[10px] font-bold uppercase tracking-wide opacity-60 mb-2">{t("train_sequence")}</div>
        <ThrowStripViz actions={actions} />
      </div>

      <div className="rounded-lg border-2 p-2" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
        <div className="text-[10px] font-bold uppercase tracking-wide opacity-60 mb-1">{t("train_hit_chart")}</div>
        <LineChart values={values} cum={cum} roll6={roll6} bursts={bursts} n={n} />
      </div>

      <div className="rounded-lg border-2 p-2" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
        <div className="text-[10px] font-bold uppercase tracking-wide opacity-60 mb-1">{t("train_rolling_6")}</div>
        <RollingChart roll6={roll6} bursts={bursts} n={n} overallPct={pct} />
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-lg border-2 p-2" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
          <div className="text-[10px] font-bold uppercase tracking-wide opacity-60 mb-1">{t("train_streak_hit")}</div>
          <StreakHistogram counts={hitCounts} maxLen={maxHit} color={GOOD} label={t("train_streak_len")} />
        </div>
        <div className="rounded-lg border-2 p-2" style={{ borderColor: BORDER, backgroundColor: "#F1EEE5" }}>
          <div className="text-[10px] font-bold uppercase tracking-wide opacity-60 mb-1">{t("train_streak_miss")}</div>
          <StreakHistogram counts={missCounts} maxLen={maxMiss} color={BAD} label={t("train_streak_len")} />
        </div>
      </div>
    </div>
  );
}
