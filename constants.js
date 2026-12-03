// Цвета, форматы игры, ключи хранилища, зоны дистанции.
// Меняется редко — но на это ссылается почти весь остальной код.
// Названия форматов/зон переведены через словарь (см. i18n/dictionary.js),
// здесь остаётся только структурная информация.

export const INK = "#262421";
export const PAPER = "#E9E4D8";
export const PINE = "#2F5233";
export const PINE_DARK = "#1F3A24";
export const BRONZE = "#B07A3E";
export const GOOD = "#3C7A4B";
export const BAD = "#A23B32";
export const YELLOW = "#C8860D";
export const CARD = "#F1EEE5";
export const BORDER = "#c9c2b0";

// balls = сколько шаров бросает КАЖДЫЙ игрок за гейм (не команда)
// labelKey — ключ перевода названия формата (t(labelKey))
export const FORMATS = {
  triplet: { labelKey: "format_triplet", team1: 3, team2: 3, balls: 2 },
  doublet: { labelKey: "format_doublet", team1: 2, team2: 2, balls: 3 },
  tete: { labelKey: "format_tete", team1: 1, team2: 1, balls: 3 },
};

export const CUR_KEY = "petanque_current_v2";
export const HIST_KEY = "petanque_history_v2";
export const TRAIN_HIST_KEY = "petanque_training_history_v2";
export const TRAIN_CUR_KEY = "petanque_training_current_v1";
export const EXERCISES_KEY = "petanque_exercises_v1";
export const TEST_HIST_KEY = "petanque_test_history_v1";
export const TEST_CUR_KEY = "petanque_test_current_v1";
export const LAST_BACKUP_KEY = "petanque_last_backup_at";

// Правила теста на тир (FIPJP «тir de précision», редакция 2020). Версию фиксируем —
// если правила изменятся, старые результаты не пересчитываются.
export const TEST_RULES = "fipjp-2020";

// Типы упражнений (§13.4). Тип обязателен только при сохранении в библиотеку.
export const EXERCISE_TYPES = [
  { key: "tir", labelKey: "train_type_tir" },
  { key: "point", labelKey: "train_type_point" },
  { key: "tactic", labelKey: "train_type_tactic" },
];

// Этапы партии (по счёту на начало гэйма).
// Начало: ни одна команда не набрала 7. Середина: одна набрала 7, но никто не набрал 10. Завершение: одна набрала 10+.
export const STAGES = [
  { key: "start", labelKey: "stage_start_label", hintKey: "stage_start_hint", shortKey: "stage_start_short", test: (s1, s2) => Math.max(s1, s2) < 7 },
  { key: "middle", labelKey: "stage_middle_label", hintKey: "stage_middle_hint", shortKey: "stage_middle_short", test: (s1, s2) => Math.max(s1, s2) >= 7 && Math.max(s1, s2) < 10 },
  { key: "finish", labelKey: "stage_finish_label", hintKey: "stage_finish_hint", shortKey: "stage_finish_short", test: (s1, s2) => Math.max(s1, s2) >= 10 },
];

// Backward-compat alias (old name used by distance zones).
export const DIST_ZONES = STAGES;

// Цвета шкалы 0–5 (§3.5): градиент от BAD к GOOD через палитру приложения.
export const SCALE_COLORS = {
  0: "#A23B32", // BAD
  1: "#B4592F", // между BAD и BRONZE
  2: "#B07A3E", // BRONZE
  3: "#C8860D", // YELLOW
  4: "#7F8F3E", // между YELLOW и GOOD
  5: "#3C7A4B", // GOOD
};
