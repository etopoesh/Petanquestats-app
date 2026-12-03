// Формирование текста статистики для "поделиться" и сам вызов системного шеринга.
// Это не React-компонент, поэтому язык берём напрямую из localStorage (тот же
// ключ, что использует LangContext), а не через хук.

import { EXERCISE_TYPES, FORMATS } from "../constants";
import { pct, calcPlayerStats, sumStats } from "../utils/stats";
import { translate, LANG_KEY, DEFAULT_LANG } from "../i18n/dictionary";
import { calcTrainingPlayerStats, calcTrainingTotals } from "../utils/trainingStats";
import { calcTestStats } from "../utils/testStats";

function currentLang() {
  try {
    return localStorage.getItem(LANG_KEY) || DEFAULT_LANG;
  } catch (e) {
    return DEFAULT_LANG;
  }
}

// Полная статистика (без разбивки по дистанции), без подписи разработчика
export function buildShareText(record) {
  const lang = currentLang();
  const t = (key, vars) => translate(lang, key, vars);

  const t1Name = record.team1Name || t("default_team1");
  const t2Name = record.team2Name || t("default_team2");
  const t1Players = record.team1Players || [];
  const t2Players = record.team2Players || [];
  const throwsList = record.throws || [];

  const line = (p) => {
    const s = calcPlayerStats(throwsList, p);
    let str = `  ${p} — ${t("tir")}: ${pct(s.tirSuccess, s.tirTotal)} (${s.tirSuccess}/${s.tirTotal}, ${t("carreau")} ${pct(s.carreau, s.tirTotal)}) · ${t("point")}: ${pct(
      s.pointSuccess,
      s.pointTotal
    )} (${s.pointSuccess}/${s.pointTotal})`;
    if (s.tirAuButTotal > 0) {
      str += ` · ${t("stat_tir_au_but")}: ${pct(s.tirAuButSuccess, s.tirAuButTotal)} (${s.tirAuButSuccess}/${s.tirAuButTotal})`;
    }
    return str;
  };

  const t1Total = sumStats(t1Players.map((p) => calcPlayerStats(throwsList, p)));
  const t2Total = sumStats(t2Players.map((p) => calcPlayerStats(throwsList, p)));

  const formatLabel = record.format && FORMATS[record.format] ? t(FORMATS[record.format].labelKey) : "";

  // Показываем количество бросков КАЖДОГО типа отдельно — без этого проценты не на что опереться.
  const teamLine = (name, s) =>
    `«${name}» — ${t("tir")}: ${s.tirTotal} (${pct(s.tirSuccess, s.tirTotal)}, ${t("carreau")} ${pct(s.carreau, s.tirTotal)}) · ${t("point")}: ${s.pointTotal} (${pct(
      s.pointSuccess,
      s.pointTotal
    )})${s.tirAuButTotal > 0 ? ` · ${t("stat_tir_au_but")}: ${s.tirAuButTotal} (${pct(s.tirAuButSuccess, s.tirAuButTotal)})` : ""}`;

  let text = `${record.event || t("share_default_match")} · ${formatLabel}\n`;
  text += `${t1Name} ${record.finalTeam1Score ?? 0} : ${record.finalTeam2Score ?? 0} ${t2Name}\n\n`;
  text += teamLine(t1Name, t1Total) + "\n";
  t1Players.forEach((p) => (text += line(p) + "\n"));
  text += `\n` + teamLine(t2Name, t2Total) + "\n";
  t2Players.forEach((p) => (text += line(p) + "\n"));

  return text.trim();
}

export async function shareRecord(record) {
  const lang = currentLang();
  const t = (key) => translate(lang, key);
  const text = buildShareText(record);
  if (navigator.share) {
    try {
      await navigator.share({ title: t("share_title"), text });
    } catch (e) {
      // пользователь закрыл системное окно — это нормально, не ошибка
    }
  } else if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      alert(t("share_copied"));
    } catch (e) {
      alert(text);
    }
  } else {
    alert(text);
  }
}

function trainingStatLine(name, s, scale, t) {
  if (scale === "binary") {
    return `${name}: ${t("train_hit").toLowerCase()} ${s.hits} ${t("train_of")} ${s.total} · ${t("train_streak_hit")} ${s.streakHit} · ${t("train_streak_miss")} ${s.streakMiss}`;
  }
  return `${name}: ${t("train_sum").toLowerCase()} ${s.sum} ${t("train_of")} ${s.maxSum} · ${t("train_avg").toLowerCase()} ${s.avgText} · ${t("train_scale_success").toLowerCase()} ${s.successes} ${t("train_of")} ${s.total} · ${t("train_streak_success")} ${s.streakHit} · ${t("train_streak_fail")} ${s.streakMiss}`;
}

export function buildTrainingShareText(record) {
  const lang = currentLang();
  const t = (key, vars) => translate(lang, key, vars);
  const scale = record.scale || "binary";
  const actions = record.actions || [];
  const totals = calcTrainingTotals(actions, scale, lang);
  const players = record.players || [];
  const typeCfg = EXERCISE_TYPES.find((x) => x.key === record.type);
  const started = record.startedAt ? new Date(record.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const finished = record.finishedAt ? new Date(record.finishedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";

  let text = `${t("train")}: ${record.title || "—"}`;
  if (typeCfg) text += ` · ${t(typeCfg.labelKey)}`;
  const date = fmtDate(record.date);
  if (date) text += ` · ${date}`;
  if (started) text += ` · ${started}–${finished}`;
  if (record.durationSec != null) text += ` · ${fmtDuration(record.durationSec)}`;
  text += "\n";

  const playerLines = players
    .map((p, i) => trainingStatLine(p.name || t("train_default_athlete", { n: i + 1 }), calcTrainingPlayerStats(actions, p.id, scale, lang), scale, t))
    .join("\n");
  if (playerLines) text += playerLines + "\n";
  if (players.length >= 2) text += `${t("total")}: ${trainingStatLine("", totals, scale, t).replace(/^: /, "")}\n`;
  return text.trim();
}

export function buildTestShareText(record) {
  const lang = currentLang();
  const t = (key, vars) => translate(lang, key, vars);
  const stats = calcTestStats(record.throws || []);
  let text = `${t("test")}: ${record.title || t("test_default_title")}`;
  const date = fmtDate(record.date);
  if (date) text += ` · ${date}`;
  text += "\n";
  const lines = (record.athletes || []).map((a, i) => {
    const s = stats.results.find((r) => r.athleteId === a.id) || { throws: 0, total: 0, hits: 0, tens: 0, threes: 0, hitPercent: "—", tensPercent: "—" };
    const name = a.name || t("train_default_athlete", { n: i + 1 });
    return `${name}: ${s.totalText} · ${t("test_hits")} ${s.hits} ${t("test_of")} ${s.throws} (${s.hitPercent}) · ${t("test_tens")} ${s.tens} ${t("test_of")} ${s.throws} (${s.tensPercent}) · ${t("test_threes")} ${s.threes}`;
  });
  if (lines.length) text += lines.join("\n") + "\n";
  if ((record.athletes || []).length >= 2) text += `${t("total")}: ${stats.totalText}\n`;
  return text.trim();
}

function fmtDuration(s) {
  if (s == null || Number.isNaN(s)) return "";
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function fmtDate(d) {
  if (!d) return "";
  const dd = new Date(d);
  return `${String(dd.getDate()).padStart(2, "0")}.${String(dd.getMonth() + 1).padStart(2, "0")}.${dd.getFullYear()}`;
}
