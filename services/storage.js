// Работа с хранилищем данных. Сейчас — localStorage.
// Когда появится сервер друга: меняется ТОЛЬКО этот файл (localStorage.* на fetch(...)),
// весь остальной код приложения обращается сюда, а не к localStorage напрямую.

import { CUR_KEY, HIST_KEY, TRAIN_HIST_KEY, TRAIN_CUR_KEY, EXERCISES_KEY, TEST_HIST_KEY, TEST_CUR_KEY, LAST_BACKUP_KEY } from "../constants";
import { normalizeTrainingRecord } from "../utils/trainingStats";
import { normalizeTestRecord } from "../utils/testStats";

export function loadCurrentMatch() {
  try {
    const raw = localStorage.getItem(CUR_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error("loadCurrentMatch failed", e);
    return null;
  }
}

export function saveCurrentMatch(match, geimState, throws, gameScores) {
  try {
    localStorage.setItem(CUR_KEY, JSON.stringify({ match, geimState, throws, gameScores }));
    return true;
  } catch (e) {
    console.error("saveCurrentMatch failed", e);
    return false;
  }
}

export function loadHistory() {
  try {
    const raw = localStorage.getItem(HIST_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error("loadHistory failed", e);
    return [];
  }
}

export function saveHistory(history) {
  try {
    localStorage.setItem(HIST_KEY, JSON.stringify(history));
    return true;
  } catch (e) {
    console.error("saveHistory failed", e);
    return false;
  }
}

export function loadTrainingHistory() {
  try {
    const raw = localStorage.getItem(TRAIN_HIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed.map(normalizeTrainingRecord);
    // persist normalized form (idempotent) to keep storage clean
    try { localStorage.setItem(TRAIN_HIST_KEY, JSON.stringify(normalized)); } catch {}
    return normalized;
  } catch (e) {
    console.error("loadTrainingHistory failed", e);
    return [];
  }
}

export function saveTrainingHistory(history) {
  try {
    localStorage.setItem(TRAIN_HIST_KEY, JSON.stringify(history));
    return true;
  } catch (e) {
    console.error("saveTrainingHistory failed", e);
    return false;
  }
}

export function loadTrainingCurrent() {
  try {
    const raw = localStorage.getItem(TRAIN_CUR_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error("loadTrainingCurrent failed", e);
    return null;
  }
}

export function saveTrainingCurrent(cur) {
  try {
    if (!cur) localStorage.removeItem(TRAIN_CUR_KEY);
    else localStorage.setItem(TRAIN_CUR_KEY, JSON.stringify(cur));
    return true;
  } catch (e) {
    console.error("saveTrainingCurrent failed", e);
    return false;
  }
}

export function loadExercises() {
  try {
    const raw = localStorage.getItem(EXERCISES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error("loadExercises failed", e);
    return [];
  }
}

export function saveExercises(exercises) {
  try {
    localStorage.setItem(EXERCISES_KEY, JSON.stringify(exercises || []));
    return true;
  } catch (e) {
    console.error("saveExercises failed", e);
    return false;
  }
}

export function loadTestHistory() {
  try {
    const raw = localStorage.getItem(TEST_HIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const normalized = parsed.map(normalizeTestRecord);
    try { localStorage.setItem(TEST_HIST_KEY, JSON.stringify(normalized)); } catch {}
    return normalized;
  } catch (e) {
    console.error("loadTestHistory failed", e);
    return [];
  }
}

export function saveTestHistory(history) {
  try {
    localStorage.setItem(TEST_HIST_KEY, JSON.stringify(history || []));
    return true;
  } catch (e) {
    console.error("saveTestHistory failed", e);
    return false;
  }
}

export function loadTestCurrent() {
  try {
    const raw = localStorage.getItem(TEST_CUR_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error("loadTestCurrent failed", e);
    return null;
  }
}

export function saveTestCurrent(cur) {
  try {
    if (!cur) localStorage.removeItem(TEST_CUR_KEY);
    else localStorage.setItem(TEST_CUR_KEY, JSON.stringify(cur));
    return true;
  } catch (e) {
    console.error("saveTestCurrent failed", e);
    return false;
  }
}

export function loadLastBackupAt() {
  try {
    return localStorage.getItem(LAST_BACKUP_KEY) || null;
  } catch (e) {
    console.error("loadLastBackupAt failed", e);
    return null;
  }
}

export function saveLastBackupAt(value) {
  try {
    if (value) localStorage.setItem(LAST_BACKUP_KEY, value);
    else localStorage.removeItem(LAST_BACKUP_KEY);
    return true;
  } catch (e) {
    console.error("saveLastBackupAt failed", e);
    return false;
  }
}
