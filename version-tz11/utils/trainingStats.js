// Чистая статистика тренировки. Производные не хранятся в записи.

import { pct } from "./stats";

const isBinaryHit = (a) => a?.value === 1 || a?.success === true;
const actionValue = (a) => (typeof a?.value === "number" ? a.value : a?.success ? 1 : 0);

export function formatAvg(n, lang = "ru") {
  if (n == null || Number.isNaN(n)) return "—";
  const s = Number(n).toFixed(1);
  return lang === "en" ? s : s.replace(".", ",");
}

export function formatRatio(hits, misses, lang = "ru") {
  const total = hits + misses;
  if (total === 0) return "—";
  if (misses === 0) return "∞";
  const s = (hits / misses).toFixed(1);
  return lang === "en" ? s : s.replace(".", ",");
}

export function calcStreaks(actions, predicate) {
  let bestTrue = 0;
  let bestFalse = 0;
  let curTrue = 0;
  let curFalse = 0;
  for (const a of actions || []) {
    if (predicate(a)) {
      curTrue += 1;
      curFalse = 0;
      if (curTrue > bestTrue) bestTrue = curTrue;
    } else {
      curFalse += 1;
      curTrue = 0;
      if (curFalse > bestFalse) bestFalse = curFalse;
    }
  }
  return { hit: bestTrue, miss: bestFalse };
}

export function calcTrainingPlayerStats(actions, playerId, scale = "binary", lang = "ru") {
  const acts = (actions || []).filter((a) => a.playerId === playerId);
  const total = acts.length;
  if (scale === "five") {
    const sum = acts.reduce((s, a) => s + (Number(a.value) || 0), 0);
    const avg = total ? sum / total : null;
    const distribution = [0, 1, 2, 3, 4, 5].map((v) => acts.filter((a) => Number(a.value) === v).length);
    return { total, sum, avg, avgText: formatAvg(avg, lang), distribution };
  }
  const hits = acts.filter(isBinaryHit).length;
  const misses = total - hits;
  const streaks = calcStreaks(acts, isBinaryHit);
  return {
    total,
    hits,
    misses,
    hitRate: pct(hits, total),
    ratio: formatRatio(hits, misses, lang),
    streakHit: streaks.hit,
    streakMiss: streaks.miss,
  };
}

export function calcTrainingTotals(actions, scale = "binary", lang = "ru") {
  const acts = actions || [];
  const total = acts.length;
  if (scale === "five") {
    const sum = acts.reduce((s, a) => s + (Number(a.value) || 0), 0);
    const avg = total ? sum / total : null;
    const distribution = [0, 1, 2, 3, 4, 5].map((v) => acts.filter((a) => Number(a.value) === v).length);
    return { total, sum, avg, avgText: formatAvg(avg, lang), distribution };
  }
  const hits = acts.filter(isBinaryHit).length;
  const misses = total - hits;
  const streaks = calcStreaks(acts, isBinaryHit);
  return {
    total,
    hits,
    misses,
    hitRate: pct(hits, total),
    ratio: formatRatio(hits, misses, lang),
    streakHit: streaks.hit,
    streakMiss: streaks.miss,
  };
}

export function normalizeTrainingRecord(rec) {
  if (!rec || typeof rec !== "object") return rec;
  if (rec.schemaVersion >= 2 && rec.kind === "training" && Array.isArray(rec.actions) && Array.isArray(rec.players)) {
    // strip derived/legacy fields, normalize actions
    const players = (rec.players || []).map((p, i) => ({
      id: p?.id ?? `p${i + 1}`,
      name: typeof p === "string" ? p : (p?.name ?? (p?.first ? `${p.first || ""} ${p.last || ""}`.trim() : "")),
    }));
    const playerById = new Map(players.map((p) => [p.id, p]));
    const actions = (rec.actions || []).map((a, i) => {
      const playerId = a?.playerId ?? players.find((p) => p.name === a?.player)?.id ?? players[0]?.id;
      const value = typeof a?.value === "number" ? a.value : (typeof a?.score === "number" ? a.score : (a?.success ? 1 : 0));
      return {
        id: a?.id ?? rec.id * 1000 + i,
        playerId,
        player: a?.player ?? playerById.get(playerId)?.name ?? "",
        value,
        distance: a?.distance == null ? "" : String(a.distance),
        ts: a?.ts || a?.timestamp || rec.startedAt || new Date().toISOString(),
      };
    });
    const scale = rec.scale || (actions.some((a) => a.value > 1) ? "five" : "binary");
    const { finalSuccesses, finalFails, totalScore, success, team1Name, team2Name, team1Players, team2Players, throws, gameScores, finalTeam1Score, finalTeam2Score, format, event, ...rest } = rec;
    return {
      ...rest,
      schemaVersion: 2,
      kind: "training",
      id: rec.id,
      date: rec.date || (rec.startedAt ? rec.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10)),
      startedAt: rec.startedAt || null,
      finishedAt: rec.finishedAt || null,
      durationSec: typeof rec.durationSec === "number" ? rec.durationSec : 0,
      title: rec.title || rec.description || rec.event || "",
      description: rec.description ?? "",
      exerciseId: rec.exerciseId ?? null,
      scale,
      players,
      actions,
    };
  }

  // legacy migration
  const playersRaw = rec.team1Players || rec.players || [];
  const players = playersRaw.map((p, i) => ({
    id: `m${rec.id || "x"}p${i + 1}`,
    name: typeof p === "string" ? p : (p?.name || `${p?.first || ""} ${p?.last || ""}`.trim()),
  })).filter((p) => p.name !== "" || playersRaw.length === 1);
  if (players.length === 0) players.push({ id: `m${rec.id || "x"}p1`, name: "" });
  const oldActions = Array.isArray(rec.actions) ? rec.actions : Array.isArray(rec.throws) ? rec.throws : [];
  const actions = oldActions.map((a, i) => {
    const playerName = a?.player || players[0]?.name || "";
    const playerId = players.find((p) => p.name === playerName)?.id || players[0]?.id;
    const value = typeof a?.value === "number" ? a.value : (typeof a?.score === "number" ? a.score : (a?.success ? 1 : 0));
    return {
      id: a?.id ?? (rec.id || Date.now()) * 1000 + i,
      playerId,
      player: playerName,
      value,
      distance: a?.distance == null ? "" : String(a.distance),
      ts: a?.ts || a?.timestamp || rec.startedAt || new Date().toISOString(),
    };
  });
  const scale = rec.scale || (actions.some((a) => a.value > 1) ? "five" : "binary");
  return {
    schemaVersion: 2,
    kind: "training",
    id: rec.id ?? Date.now(),
    date: rec.date || (rec.startedAt ? rec.startedAt.slice(0, 10) : new Date().toISOString().slice(0, 10)),
    startedAt: rec.startedAt || null,
    finishedAt: rec.finishedAt || null,
    durationSec: typeof rec.durationSec === "number" ? rec.durationSec : 0,
    title: rec.title || rec.description || rec.event || "",
    description: rec.description ?? "",
    exerciseId: rec.exerciseId ?? null,
    scale,
    players,
    actions,
  };
}
