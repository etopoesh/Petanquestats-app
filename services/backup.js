// Резервное копирование. Два режима:
// 1) Полная копия — вся история + история тренировок + текущая партия в одном файле, импорт заменяет всё.
// 2) Файл одной партии/тренировки — можно переслать другу, импорт ДОБАВЛЯЕТ
//    запись в историю, ничего не стирая.
// Работает поверх storage.js — не трогает формат данных, просто упаковывает его.
// Сообщения об ошибках — кодами (errorCode), тексты берутся из словаря в UI-компонентах.

import { Capacitor } from "@capacitor/core";
import { Filesystem, Directory, Encoding } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { loadCurrentMatch, saveCurrentMatch, loadHistory, saveHistory, loadTrainingHistory, saveTrainingHistory, loadExercises, saveExercises, loadTestHistory, saveTestHistory, loadLastBackupAt, saveLastBackupAt } from "./storage";

const BACKUP_VERSION = 2;

function todayStamp() {
  return new Date().toISOString().slice(0, 10);
}

// Общая логика записи файла: на телефоне — Filesystem + системное "поделиться",
// в обычном браузере — скачивание через blob-ссылку.
async function writeAndShare(name, json, shareTitle) {
  if (Capacitor.isNativePlatform()) {
    try {
      const written = await Filesystem.writeFile({
        path: name,
        data: json,
        directory: Directory.Documents,
        encoding: Encoding.UTF8,
      });
      try {
        await Share.share({ title: shareTitle, url: written.uri, dialogTitle: shareTitle });
        return { ok: true, method: "filesystem+share", path: "Documents/" + name };
      } catch (shareErr) {
        return { ok: true, method: "filesystem-only", path: "Documents/" + name };
      }
    } catch (e) {
      console.error("writeAndShare (native) failed", e);
      return { ok: false, error: e };
    }
  }

  try {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return { ok: true, method: "download" };
  } catch (e) {
    console.error("writeAndShare (web) failed", e);
    return { ok: false, error: e };
  }
}

function readJsonFile(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        resolve({ ok: true, data: JSON.parse(reader.result) });
      } catch (e) {
        resolve({ ok: false, errorCode: "import_error_parse" });
      }
    };
    reader.onerror = () => resolve({ ok: false, errorCode: "import_error_read" });
    reader.readAsText(file);
  });
}

// ---------- Полная резервная копия ----------

export async function exportBackup() {
  const payload = {
    backupVersion: BACKUP_VERSION,
    kind: "full",
    exportedAt: new Date().toISOString(),
    current: loadCurrentMatch() || null,
    history: loadHistory() || [],
    trainingHistory: loadTrainingHistory() || [],
    exercises: loadExercises() || [],
    testHistory: loadTestHistory() || [],
  };
  const name = `petanque-backup-${todayStamp()}.json`;
  const result = await writeAndShare(name, JSON.stringify(payload, null, 2), "Petanque Stats — backup");
  if (result.ok) saveLastBackupAt(payload.exportedAt);
  return result;
}

export async function readBackupFile(file) {
  const res = await readJsonFile(file);
  if (!res.ok) return res;
  if (!("history" in res.data)) return { ok: false, errorCode: "import_error_not_backup" };
  return { ok: true, data: res.data };
}

// §13.7: один выбор файла — тип определяется по kind (full/match/training).
export async function readAnyBackupFile(file) {
  const res = await readJsonFile(file);
  if (!res.ok) return res;
  const data = res.data;
  if (data.kind === "training" && data.training) return { ok: true, kind: "training", record: data.training };
  if (data.kind === "test" && data.test) return { ok: true, kind: "test", record: data.test };
  if (data.kind === "match" && data.match) return { ok: true, kind: "match", record: data.match };
  if ("history" in data) return { ok: true, kind: "full", data };
  if (data.throws && data.team1Players) return { ok: true, kind: "match", record: data };
  return { ok: false, errorCode: "import_error_not_backup" };
}

export function applyBackup(data) {
  try {
    if (data.current && data.current.match) {
      saveCurrentMatch(data.current.match, data.current.geimState, data.current.throws, data.current.gameScores);
    } else {
      saveCurrentMatch(null, { geim: 1, team1Score: 0, team2Score: 0, distance: "" }, [], []);
    }
    saveHistory(data.history || []);
    if (Array.isArray(data.trainingHistory)) saveTrainingHistory(data.trainingHistory);
    if (Array.isArray(data.exercises)) saveExercises(data.exercises);
    if (Array.isArray(data.testHistory)) saveTestHistory(data.testHistory);
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e };
  }
}

// ---------- Файл одной партии ----------

export async function exportMatchRecord(record) {
  const payload = {
    backupVersion: BACKUP_VERSION,
    kind: "match",
    exportedAt: new Date().toISOString(),
    match: record,
  };
  const safeDate = (record.date || todayStamp()).replace(/[^0-9-]/g, "");
  const name = `petanque-match-${safeDate}-${record.id}.json`;
  return writeAndShare(name, JSON.stringify(payload, null, 2), "Petanque Stats — match");
}

export async function exportTrainingRecord(record) {
  const payload = {
    backupVersion: BACKUP_VERSION,
    kind: "training",
    exportedAt: new Date().toISOString(),
    training: record,
  };
  const safeDate = (record.date || todayStamp()).replace(/[^0-9-]/g, "");
  const name = `petanque-training-${safeDate}-${record.id}.json`;
  return writeAndShare(name, JSON.stringify(payload, null, 2), "Petanque Stats — training");
}

export async function exportTestRecord(record) {
  const payload = {
    backupVersion: BACKUP_VERSION,
    kind: "test",
    exportedAt: new Date().toISOString(),
    test: record,
  };
  const safeDate = (record.date || todayStamp()).replace(/[^0-9-]/g, "");
  const name = `petanque-test-${safeDate}-${record.id}.json`;
  return writeAndShare(name, JSON.stringify(payload, null, 2), "Petanque Stats — test");
}

export async function readMatchFile(file) {
  const res = await readJsonFile(file);
  if (!res.ok) return res;
  const data = res.data;
  if (data.kind === "training") return { ok: false, errorCode: "import_error_is_training" };
  const record = data.kind === "match" && data.match ? data.match : data.throws && data.team1Players ? data : null;
  if (!record) return { ok: false, errorCode: "import_error_not_match" };
  return { ok: true, record };
}

export async function readTrainingFile(file) {
  const res = await readJsonFile(file);
  if (!res.ok) return res;
  const data = res.data;
  if (data.kind === "match") return { ok: false, errorCode: "import_error_is_match" };
  const record = data.kind === "training" && data.training ? data.training : null;
  if (!record) return { ok: false, errorCode: "import_error_not_training" };
  return { ok: true, record };
}

export async function readTestFile(file) {
  const res = await readJsonFile(file);
  if (!res.ok) return res;
  const data = res.data;
  const record = data.kind === "test" && data.test ? data.test : null;
  if (!record) return { ok: false, errorCode: "import_error_not_test" };
  return { ok: true, record };
}

// Добавляет запись в историю, не трогая остальные. Новый id назначается только при коллизии (§5).
export function addRecordToHistory(record, currentHistory) {
  const history = currentHistory || [];
  const collides = history.some((r) => r.id === record.id);
  const withId = collides ? { ...record, id: Date.now() + Math.random() } : record;
  return [withId, ...history];
}

// Обратная совместимость: старое имя addMatchToHistory delegates to addRecordToHistory.
export function addMatchToHistory(record, currentHistory) {
  return addRecordToHistory(record, currentHistory);
}
