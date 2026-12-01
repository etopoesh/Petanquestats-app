// Формирование текста статистики для "поделиться" и сам вызов системного шеринга.
// Это не React-компонент, поэтому язык берём напрямую из localStorage (тот же
// ключ, что использует LangContext), а не через хук.

import { FORMATS } from "../constants";
import { pct, calcPlayerStats, sumStats } from "../utils/stats";
import { translate, LANG_KEY, DEFAULT_LANG } from "../i18n/dictionary";
import { calcTrainingPlayerStats, calcTrainingTotals } from "../utils/trainingStats";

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

export function buildTrainingShareText(record) {
  const lang = currentLang();
  const t = (key, vars) => translate(lang, key, vars);
  const scale = record.scale || "binary";
  const actions = record.actions || [];
  const totals = calcTrainingTotals(actions, scale, lang);
  const started = record.startedAt ? new Date(record.startedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const finished = record.finishedAt ? new Date(record.finishedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
  const dur = record.durationSec != null ? ` · ${Math.floor(record.durationSec / 60)}:${String(record.durationSec % 60).padStart(2, "0")}` : "";

  const playerLines = (record.players || [])
    .map((p, i) => {
      const s = calcTrainingPlayerStats(actions, p.id, scale, lang);
      const name = p.name || t("train_default_athlete", { n: i + 1 });
      if (scale === "binary") {
        return `  ${name} — ${t("train_hit")} ${s.hits}/${s.total} (${s.hitRate}) · ${t("train_ratio")} ${s.ratio} · ${t("train_streak_hit")} ${s.streakHit} · ${t("train_streak_miss")} ${s.streakMiss}`;
      }
      return `  ${name} — ${t("train_sum")} ${s.sum}/${s.total * 5} · ${t("train_avg")} ${s.avgText}`;
    })
    .join("\n");

  let text = `${record.title || record.description || t("train_desc_title")} · ${fmtDate(record.date)}\n`;
  if (started) text += `${t("train_timer")}: ${started} – ${finished}${dur}\n`;
  text += `${scale === "binary" ? t("scale_binary") : t("scale_five")}\n`;
  text += `${t("hist_total_throws")}: ${actions.length}\n`;
  if (scale === "binary") {
    text += `${t("total")}: ${t("train_hit")} ${totals.hits}/${totals.total} (${totals.hitRate}) · ${t("train_ratio")} ${totals.ratio}\n`;
  } else {
    text += `${t("total")}: ${t("train_sum")} ${totals.sum}/${totals.total * 5} · ${t("train_avg")} ${totals.avgText}\n`;
  }
  if (playerLines) text += playerLines + "\n";
  return text.trim();
}

function fmtDate(d) {
  if (!d) return "";
  const dd = new Date(d);
  return `${String(dd.getDate()).padStart(2, "0")}.${String(dd.getMonth() + 1).padStart(2, "0")}.${dd.getFullYear()}`;
}
