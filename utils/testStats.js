// Чистая статистика теста на тир (FIPJP tir de précision, редакция 2020, §6 ТЗ).
// Производные не хранятся в TestRecord — считаются отсюда, по athleteId.

import { pct } from "./stats";
import { TEST_RULES } from "../constants";

export const TEST_MAX_POINTS = 100;
export const TEST_THROW_COUNT = 20;
export const TEST_DISTANCES = [6, 7, 8, 9];
export const TEST_EXERCISES_COUNT = 5;

// Допустимые очки броска в упражнении: 0, 1, 3, 5; в 5-м упражнении (кошонет) окно другое — 1 недопустимо.
export function isValidTestPoints(atelier, points) {
  const p = Number(points);
  if (![0, 1, 3, 5].includes(p)) return false;
  if (atelier === 5) return p !== 1;
  return true;
}

function distKey(d) {
  const n = Number(d);
  return Number.isFinite(n) ? String(n) : "";
}

// Статистика одного спортсмена по его броскам теста.
export function calcTestAthleteStats(throws, athleteId) {
  const acts = (throws || []).filter((a) => a && a.athleteId === athleteId);
  const n = acts.length;
  const total = acts.reduce((s, a) => s + (Number(a.points) || 0), 0);
  const hits = acts.filter((a) => (Number(a.points) || 0) > 0).length;
  const tens = acts.filter((a) => (Number(a.points) || 0) === 5).length;
  const threes = acts.filter((a) => (Number(a.points) || 0) === 3).length;

  const byDistance = {};
  const distanceKeys = TEST_DISTANCES.map(String);
  for (const dk of distanceKeys) {
    const subset = acts.filter((a) => distKey(a.distance) === dk);
    const subHits = subset.filter((a) => (Number(a.points) || 0) > 0).length;
    byDistance[dk] = {
      throws: subset.length,
      total: subset.reduce((s, a) => s + (Number(a.points) || 0), 0),
      hits: subHits,
      tens: subset.filter((a) => (Number(a.points) || 0) === 5).length,
      hitPercent: pct(subHits, subset.length),
      tensPercent: pct(subset.filter((a) => (Number(a.points) || 0) === 5).length, subset.length),
    };
  }

  const byExercise = {};
  const exIds = [];
  for (const a of acts) {
    const ex = Number(a.atelier);
    if (ex >= 1 && ex <= TEST_EXERCISES_COUNT && !exIds.includes(ex)) exIds.push(ex);
  }
  for (const ex of exIds) {
    const subset = acts.filter((a) => Number(a.atelier) === ex);
    byExercise[ex] = {
      throws: subset.length,
      total: subset.reduce((s, a) => s + (Number(a.points) || 0), 0),
      hits: subset.filter((a) => (Number(a.points) || 0) > 0).length,
      tens: subset.filter((a) => (Number(a.points) || 0) === 5).length,
      hitPercent: pct(subset.filter((a) => (Number(a.points) || 0) > 0).length, subset.length),
    };
  }

  return {
    athleteId,
    throws: n,
    total,
    hits,
    tens,
    threes,
    hitPercent: pct(hits, n),
    tensPercent: pct(tens, n),
    totalText: `${total}/${TEST_MAX_POINTS}`,
    byDistance,
    byExercise,
  };
}

// Нормализация TestRecord (schema v1): чистая идемпотентная миграция.
export function normalizeTestRecord(rec) {
  if (!rec || typeof rec !== "object") return rec;
  const athletes = Array.isArray(rec.athletes)
    ? rec.athletes.map((a, i) => ({
        id: a?.id ?? `t${rec.id ?? "x"}a${i + 1}`,
        name: typeof a === "string" ? a : (a?.name ?? ""),
      }))
    : [];
  const throws = Array.isArray(rec.throws)
    ? rec.throws.map((t, i) => ({
        id: t?.id ?? (rec.id || Date.now()) * 1000 + i,
        athleteId: t?.athleteId ?? athletes[0]?.id ?? null,
        atelier: Number(t?.atelier) || 1,
        distance: t?.distance == null ? "" : String(t.distance),
        points: Number(t?.points) || 0,
        ts: t?.ts || t?.timestamp || rec.startedAt || new Date().toISOString(),
      }))
    : [];
  return {
    schemaVersion: 1,
    kind: "test",
    testId: rec.testId || "tir",
    rules: rec.rules || "fipjp-2020",
    id: rec.id ?? Date.now(),
    date: rec.date || (rec.startedAt ? rec.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10)),
    startedAt: rec.startedAt || null,
    finishedAt: rec.finishedAt || null,
    durationSec: typeof rec.durationSec === "number" ? rec.durationSec : 0,
    athletes,
    throws,
  };
}

// Сводная статистика теста.
export function calcTestStats(throws) {
  const all = throws || [];
  const athletes = [...new Set(all.map((a) => a && a.athleteId).filter((x) => x != null))];
  const results = athletes.map((id) => calcTestAthleteStats(all, id));
  const total = results.reduce((s, r) => s + (Number(r.total) || 0), 0);
  const totalThrows = results.reduce((s, r) => s + (Number(r.throws) || 0), 0);
  const totalHits = results.reduce((s, r) => s + (Number(r.hits) || 0), 0);
  const totalTens = results.reduce((s, r) => s + (Number(r.tens) || 0), 0);
  const totalThrees = results.reduce((s, r) => s + (Number(r.threes) || 0), 0);

  const sorted = [...results].sort((a, b) => {
    const ta = Number(a.total) || 0;
    const tb = Number(b.total) || 0;
    if (tb !== ta) return tb - ta;
    if ((Number(b.tens) || 0) !== (Number(a.tens) || 0)) return (Number(b.tens) || 0) - (Number(a.tens) || 0);
    return (Number(b.threes) || 0) - (Number(a.threes) || 0);
  });

  return {
    results,
    sorted,
    total,
    totalThrows,
    totalHits,
    totalTens,
    totalThrees,
    hitPercent: pct(totalHits, totalThrows),
    tensPercent: pct(totalTens, totalThrows),
    totalText: `${total}/${TEST_MAX_POINTS}`,
    rules: TEST_RULES,
  };
}
