import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronUp, Plus, ClipboardList, BarChart3, History, X } from "lucide-react";
import { BAD, BORDER, CARD, EXERCISE_TYPES, GOOD, INK, PINE, PINE_DARK, SCALE_COLORS } from "../constants";
import { useLang } from "../i18n/LangContext";
import LabeledInput from "../components/LabeledInput";
import StatCell from "../components/StatCell";
import ConfirmPanel from "../components/ui/ConfirmPanel";
import SectionLabel from "../components/ui/SectionLabel";
import ChoiceButton from "../components/ui/ChoiceButton";
import PlayerInput from "../components/ui/PlayerInput";
import ThrowLog from "../components/ui/ThrowLog";
import ThrowStrip from "../components/ui/ThrowStrip";
import { pct } from "../utils/stats";
import { calcTrainingPlayerStats, calcTrainingTotals } from "../utils/trainingStats";
import { loadTrainingCurrent, saveTrainingCurrent, loadExercises, saveExercises } from "../services/storage";

const DISTANCES = ["6", "7", "8", "9", "10"];

const fmtTime = (s) => {
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

const nextId = () => Date.now() + Math.random();
const nameOf = (p) => (typeof p === "string" ? p : p?.name || "");

export default function TrainingScreen({
  onSaved,
  onExitToModes,
  onOpenHistory,
  historyLength = 0,
  phase: controlledPhase,
  setPhase: setControlledPhase,
  tab: controlledTab,
  setTab: setControlledTab,
}) {
  const { t, lang } = useLang();
  const [localPhase, setLocalPhase] = useState("describe");
  const [localTab, setLocalTab] = useState("train");
  const phase = controlledPhase ?? localPhase;
  const tab = controlledTab ?? localTab;
  const setPhase = setControlledPhase ?? setLocalPhase;
  const setTab = setControlledTab ?? setLocalTab;

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [exerciseId, setExerciseId] = useState(null);
  const [exerciseType, setExerciseType] = useState("");
  const [exercises, setExercises] = useState([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [exerciseSearch, setExerciseSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [players, setPlayers] = useState([{ id: nextId(), name: "" }]);
  const [actions, setActions] = useState([]);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [startedAt, setStartedAt] = useState(null);
  const [running, setRunning] = useState(false);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [scoring, setScoring] = useState("binary");
  const [distance, setDistance] = useState("");
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmDeleteExerciseId, setConfirmDeleteExerciseId] = useState(null);
  const [confirmReplaceExercise, setConfirmReplaceExercise] = useState(false);
  const [expandedStats, setExpandedStats] = useState({});
  const didLoadRef = useRef(false);

  useEffect(() => {
    setExercises(loadExercises());
  }, []);

  useEffect(() => {
    if (didLoadRef.current) return;
    const cur = loadTrainingCurrent();
    if (cur) {
      didLoadRef.current = true;
      setTitle(cur.title ?? cur.description ?? "");
      setDescription(cur.description ?? "");
      setExerciseId(cur.exerciseId ?? null);
      setExerciseType(cur.type ?? "");
      if (Array.isArray(cur.players) && cur.players.length) setPlayers(cur.players);
      if (Array.isArray(cur.actions)) setActions(cur.actions);
      if (typeof cur.secondsLeft === "number") setSecondsLeft(cur.secondsLeft);
      if (typeof cur.currentIdx === "number") setCurrentIdx(cur.currentIdx);
      if (cur.scoring) setScoring(cur.scoring);
      if (cur.distance !== undefined) setDistance(cur.distance);
      if (cur.startedAt) setStartedAt(cur.startedAt);
      if (cur.running !== undefined) setRunning(cur.running);
      if (cur.phase) setPhase(cur.phase);
      if (cur.tab) setTab(cur.tab);
    } else {
      didLoadRef.current = true;
    }
  }, []); // eslint-disable-line

  useEffect(() => {
    if (!didLoadRef.current) return;
    const tmr = setTimeout(() => {
      const hasMeaningful =
        (actions && actions.length > 0) ||
        startedAt ||
        running ||
        (title && title.trim()) ||
        (description && description.trim()) ||
        (Array.isArray(players) && players.some((p) => (typeof p === "string" ? p.trim() : (p?.name || "").trim())));
      if (!hasMeaningful) {
        saveTrainingCurrent(null);
        return;
      }
      saveTrainingCurrent({
        title, description, exerciseId, type: exerciseType, players, actions, secondsLeft, startedAt,
        currentIdx, scoring, phase, tab, running, distance,
      });
    }, 150);
    return () => clearTimeout(tmr);
  }, [title, description, exerciseId, exerciseType, players, actions, secondsLeft, startedAt, currentIdx, scoring, phase, tab, running, distance]);

  useEffect(() => {
    if (phase !== "train" || !running) return;
    const iv = setInterval(() => setSecondsLeft((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [phase, running]);

  const hasPlayers = players.some((p) => nameOf(p).trim());
  const selectedPlayer = players[currentIdx] || players[0];

  const athleteName = (p, i) => nameOf(p).trim() || t("train_default_athlete", { n: i + 1 });

  const logAction = (value) => {
    if (!hasPlayers || !selectedPlayer) return;
    const p = selectedPlayer;
    const idx = players.findIndex((x) => x.id === p.id);
    setActions((prev) => [...prev, {
      id: nextId(),
      playerId: p.id,
      player: athleteName(p, idx >= 0 ? idx : 0),
      value,
      distance,
      ts: new Date().toISOString(),
    }]);
  };

  const undoLast = () => setActions((prev) => prev.slice(0, -1));
  const deleteAction = (id) => setActions((prev) => prev.filter((a) => a.id !== id));

  const startExercise = () => {
    if (!title.trim()) return;
    setActions([]);
    setSecondsLeft(0);
    setStartedAt(new Date().toISOString());
    setDistance("");
    setRunning(true);
    setCurrentIdx(0);
    setTab("train");
    setPhase("train");
  };

  const finishTraining = () => { setRunning(false); setConfirmEnd(true); };
  const cancelEnd = () => { setConfirmEnd(false); setRunning(true); };

  const saveTraining = () => {
    const record = {
      schemaVersion: 2,
      kind: "training",
      id: nextId(),
      date: new Date().toISOString().slice(0, 10),
      startedAt,
      finishedAt: new Date().toISOString(),
      durationSec: startedAt ? Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000)) : secondsLeft,
      title: title.trim(),
      description: description.trim(),
      exerciseId: exerciseId ?? null,
      type: exerciseType || null,
      scale: scoring,
      players: players.map((p, i) => ({ id: p.id, name: athleteName(p, i) })),
      actions: actions.map((a) => ({ id: a.id, playerId: a.playerId, player: a.player, value: a.value, distance: a.distance || "", ts: a.ts })),
    };
    saveTrainingCurrent(null);
    setConfirmEnd(false);
    if (onSaved) onSaved(record);
  };

  const resetTraining = () => {
    setConfirmReset(false);
    setRunning(false);
    setActions([]);
    setSecondsLeft(0);
    setStartedAt(null);
    setDistance("");
    setCurrentIdx(0);
    setTab("train");
    setPhase("describe");
    setTitle("");
    setDescription("");
    setExerciseId(null);
    setExerciseType("");
    setPlayers([{ id: nextId(), name: "" }]);
    setScoring("binary");
    saveTrainingCurrent(null);
  };

  const addPlayer = () => setPlayers((ps) => [...ps, { id: nextId(), name: "" }]);
  const removePlayer = (id) => {
    if (players.length <= 1) return;
    const idx = players.findIndex((p) => p.id === id);
    const next = players.filter((p) => p.id !== id);
    setPlayers(next);
    if (currentIdx >= next.length) setCurrentIdx(Math.max(0, next.length - 1));
    else if (idx >= 0 && idx < currentIdx) setCurrentIdx(currentIdx - 1);
  };

  const selectExercise = (ex) => {
    const now = new Date().toISOString();
    persistExercises(exercises.map((e) => e.id === ex.id ? { ...e, lastUsedAt: now } : e));
    setExerciseId(ex.id);
    setTitle(ex.name || "");
    setDescription(ex.description || "");
    setExerciseType(ex.type || "");
    setScoring(ex.scale || "binary");
    setLibraryOpen(false);
  };

  const clearExercise = () => {
    setExerciseId(null);
    setTitle("");
    setDescription("");
    setExerciseType("");
  };

  const typeLabel = (type) => {
    const cfg = EXERCISE_TYPES.find((x) => x.key === type);
    return cfg ? t(cfg.labelKey) : t("train_type_none");
  };

  const persistExercises = (next) => { setExercises(next); saveExercises(next); };

  const saveExerciseNew = (replaceId = null) => {
    if (!title.trim() || !exerciseType) return;
    const now = new Date().toISOString();
    if (replaceId) {
      const next = exercises.map((ex) => ex.id === replaceId ? { ...ex, name: title.trim(), description: description.trim(), scale: scoring, type: exerciseType, updatedAt: now } : ex);
      persistExercises(next);
      setExerciseId(replaceId);
      setConfirmReplaceExercise(false);
      return;
    }
    const ex = { id: nextId(), name: title.trim(), description: description.trim(), scale: scoring, type: exerciseType, createdAt: now, updatedAt: now };
    persistExercises([ex, ...exercises]);
    setExerciseId(ex.id);
  };

  const upsertExercise = () => {
    if (!title.trim() || !exerciseType) return;
    const existingByName = exercises.find((e) => e.name.trim().toLowerCase() === title.trim().toLowerCase() && e.id !== exerciseId);
    if (existingByName) { setConfirmReplaceExercise(existingByName.id); return; }
    if (exerciseId) {
      const now = new Date().toISOString();
      const next = exercises.map((ex) => ex.id === exerciseId ? { ...ex, name: title.trim(), description: description.trim(), scale: scoring, type: exerciseType, updatedAt: now } : ex);
      persistExercises(next);
    } else {
      saveExerciseNew(null);
    }
  };

  const deleteExercise = (id) => {
    persistExercises(exercises.filter((e) => e.id !== id));
    if (exerciseId === id) setExerciseId(null);
    setConfirmDeleteExerciseId(null);
  };

  const selectedExercise = exercises.find((e) => e.id === exerciseId);
  const exerciseChanged = selectedExercise && (selectedExercise.name !== title.trim() || (selectedExercise.description || "") !== description.trim() || selectedExercise.scale !== scoring || (selectedExercise.type || "") !== exerciseType);
  const exerciseQuery = exerciseSearch.trim().toLowerCase();
  const filteredExercises = [...exercises]
    .sort((a, b) => String(b.lastUsedAt || b.updatedAt || "").localeCompare(String(a.lastUsedAt || a.updatedAt || "")))
    .filter((ex) => (typeFilter === "all" || ex.type === typeFilter) && (!exerciseQuery || String(ex.name || "").toLowerCase().includes(exerciseQuery)));

  // ---------- describe/setup ----------
  if (phase === "describe") {
    return (
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="text-[11px] tracking-[0.2em] uppercase" style={{ color: "#B07A3E" }}>{t("train_kicker")}</div>
          <button onClick={onExitToModes} className="flex items-center gap-1 text-xs font-semibold opacity-70" style={{ color: INK }}>
            <ChevronDown size={14} className="rotate-90" /> {t("back")}
          </button>
        </div>
        <h1 className="text-2xl font-black mb-6" style={{ letterSpacing: "-0.02em" }}>{t("train_desc_title")}</h1>

        <div className="mb-5 rounded-lg border-2 bg-white" style={{ borderColor: BORDER }}>
          <button
            type="button"
            onClick={() => setLibraryOpen((v) => !v)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 text-left"
            aria-expanded={libraryOpen}
          >
            <span className="text-xs font-bold uppercase tracking-wide opacity-70">
              {t("train_exercises_count", { n: exercises.length })}
            </span>
            {libraryOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          </button>
          {libraryOpen && (
            <div className="px-3 pb-3 pt-2 border-t" style={{ borderColor: BORDER }}>
              <input
                value={exerciseSearch}
                onChange={(e) => setExerciseSearch(e.target.value)}
                placeholder={t("train_search_exercise")}
                aria-label={t("train_search_exercise")}
                className="w-full px-3 py-2 rounded-md border-2 bg-white text-sm"
                style={{ borderColor: BORDER }}
              />
              <div className="flex flex-wrap gap-1.5 mt-2">
                <button
                  type="button"
                  onClick={() => setTypeFilter("all")}
                  className="px-2 py-1 rounded-full text-[11px] font-bold border-2"
                  style={{ borderColor: typeFilter === "all" ? PINE : BORDER, backgroundColor: typeFilter === "all" ? PINE : "white", color: typeFilter === "all" ? "white" : INK }}
                >
                  {t("train_type_all")}
                </button>
                {EXERCISE_TYPES.map((type) => (
                  <button
                    key={type.key}
                    type="button"
                    onClick={() => setTypeFilter(type.key)}
                    className="px-2 py-1 rounded-full text-[11px] font-bold border-2"
                    style={{ borderColor: typeFilter === type.key ? PINE : BORDER, backgroundColor: typeFilter === type.key ? PINE : "white", color: typeFilter === type.key ? "white" : INK }}
                  >
                    {t(type.labelKey)}
                  </button>
                ))}
              </div>
              <div className="space-y-2 mt-2 max-h-60 overflow-y-auto">
                {filteredExercises.length === 0 ? (
                  <div className="text-xs italic opacity-50 px-1 py-2">{t("train_no_results")}</div>
                ) : (
                  filteredExercises.map((ex) => {
                    const active = ex.id === exerciseId;
                    return (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => selectExercise(ex)}
                        className="w-full text-left px-3 py-2 rounded-md border-2"
                        style={{ borderColor: active ? PINE_DARK : BORDER, backgroundColor: active ? "#dfe6df" : "white", color: INK }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-sm font-bold truncate">{ex.name}</div>
                          <span className="shrink-0 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wide" style={{ backgroundColor: CARD }}>
                            {typeLabel(ex.type)}
                          </span>
                        </div>
                        {ex.description ? <div className="text-xs opacity-60 truncate">{ex.description}</div> : null}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {exerciseId && (
          <div className="mb-5 flex flex-wrap items-center gap-2 rounded-lg border-2 px-3 py-2 bg-white" style={{ borderColor: PINE }}>
            <div className="flex-1 text-xs font-semibold">
              {t("train_selected", { name: title || selectedExercise?.name || "", type: typeLabel(exerciseType) })}
            </div>
            <button type="button" onClick={() => setLibraryOpen(true)} className="px-2 py-1 rounded border-2 text-[11px] font-bold" style={{ borderColor: PINE, color: PINE }}>
              {t("train_change")}
            </button>
            <button type="button" onClick={clearExercise} className="px-2 py-1 rounded border-2 text-[11px] font-bold" style={{ borderColor: BORDER, color: INK }}>
              {t("train_clear")}
            </button>
          </div>
        )}

        <div className="rounded-lg border-2 p-3 mb-4 bg-white" style={{ borderColor: BORDER }}>
          <LabeledInput label={t("train_name_label")} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t("train_name_placeholder")} />
          <div className="mt-3">
            <label className="text-xs font-semibold uppercase tracking-wide opacity-70">{t("train_desc_label")}</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t("train_desc_placeholder")}
              className="w-full mt-1 px-2 py-2 rounded-md border-2 bg-white text-sm min-h-20"
              style={{ borderColor: BORDER }}
            />
          </div>
          <div className="mt-3">
            <SectionLabel>{t("train_type_label")}</SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              {EXERCISE_TYPES.map((type) => (
                <ChoiceButton key={type.key} selected={exerciseType === type.key} onClick={() => setExerciseType(type.key)}>
                  {t(type.labelKey)}
                </ChoiceButton>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button onClick={upsertExercise} disabled={!title.trim() || !exerciseType} className="px-3 py-2 rounded-md text-xs font-bold border-2" style={{ borderColor: BORDER, color: INK, opacity: title.trim() && exerciseType ? 1 : 0.5 }}>
              {exerciseId && exerciseChanged ? t("train_update_exercise") : t("train_save_exercise")}
            </button>
            {exerciseId && exerciseChanged && (
              <button onClick={() => saveExerciseNew(null)} className="px-3 py-2 rounded-md text-xs font-bold border-2" style={{ borderColor: BORDER, color: INK }}>
                {t("train_save_as_new_exercise")}
              </button>
            )}
            {exerciseId && (
              <button onClick={() => setConfirmDeleteExerciseId(exerciseId)} className="px-3 py-2 rounded-md text-xs font-bold border-2" style={{ borderColor: BAD, color: BAD }}>
                {t("train_delete_exercise")}
              </button>
            )}
          </div>
        </div>

        <div className="mb-5">
          <SectionLabel>{t("train_athletes")}</SectionLabel>
          {players.map((p, i) => (
            <div key={p.id} className="mb-2 flex items-center gap-2">
              <div className="flex-1">
                <PlayerInput
                  value={nameOf(p)}
                  onChange={(e) => {
                    const val = e.target.value;
                    setPlayers((ps) => ps.map((x) => (x.id === p.id ? { ...x, name: val } : x)));
                  }}
                  placeholder={t("train_athlete_placeholder", { n: i + 1 })}
                />
              </div>
              {players.length > 1 && (
                <button onClick={() => removePlayer(p.id)} className="p-2 rounded border-2" style={{ borderColor: BAD, color: BAD }} aria-label={t("delete_tip")}>
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
          <button onClick={addPlayer} className="flex items-center gap-1.5 text-xs font-semibold px-2 py-1.5 rounded border-2 mt-2" style={{ borderColor: BORDER, color: INK }}>
            <Plus size={13} /> {t("train_add_athlete")}
          </button>
        </div>

        <div className="mb-5">
          <SectionLabel>{t("scoring_label")}</SectionLabel>
          <div className="grid grid-cols-2 gap-2">
            <ChoiceButton selected={scoring === "binary"} onClick={() => setScoring("binary")}>{t("scale_binary")}</ChoiceButton>
            <ChoiceButton selected={scoring === "five"} onClick={() => setScoring("five")}>{t("scale_five")}</ChoiceButton>
          </div>
          {scoring === "five" && <div className="text-[11px] opacity-60 mt-1.5">{t("train_scale_hint")}</div>}
        </div>

        <button onClick={startExercise} disabled={!title.trim()} className="w-full py-3 rounded-md font-bold text-white text-sm" style={{ backgroundColor: title.trim() ? PINE : "#c9c2b0" }}>
          {t("start_exercise")}
        </button>
        {onOpenHistory && (
          <button onClick={onOpenHistory} className="w-full py-2.5 mt-3 rounded-md font-semibold text-sm border-2" style={{ borderColor: BORDER, color: INK }}>
            {t("train_history_count_btn", { n: historyLength })}
          </button>
        )}

        <ConfirmPanel isOpen={confirmDeleteExerciseId != null} title={t("confirm_delete_exercise")} confirmLabel={t("delete_btn")} onConfirm={() => deleteExercise(confirmDeleteExerciseId)} onCancel={() => setConfirmDeleteExerciseId(null)}>
          {null}
        </ConfirmPanel>
        <ConfirmPanel
          isOpen={!!confirmReplaceExercise}
          title={t("confirm_replace_exercise")}
          confirmLabel={t("replace_btn")}
          onConfirm={() => saveExerciseNew(confirmReplaceExercise)}
          onCancel={() => setConfirmReplaceExercise(false)}
        >
          {null}
        </ConfirmPanel>
      </div>
    );
  }

  // ---------- train live ----------
  const total = actions.length;
  const totals = calcTrainingTotals(actions, scoring, lang);
  const statCells = (s) => (scoring === "binary"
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

  if (tab === "stats") {
    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <button onClick={() => setTab("train")} className="flex items-center gap-1 text-xs font-semibold opacity-70" style={{ color: INK }}>
            <ChevronDown size={14} className="rotate-90" /> {t("back")}
          </button>
        </div>
        <div className="text-xs font-bold uppercase opacity-70 mb-2">{t("overview")}</div>

        {players.map((p, i) => {
          const s = calcTrainingPlayerStats(actions, p.id, scoring, lang);
          const pActions = actions.filter((a) => a.playerId === p.id);
          const expanded = !!expandedStats[p.id];
          return (
            <div key={p.id} className="rounded-lg border-2 p-3 mb-2 bg-white" style={{ borderColor: BORDER }}>
              <button className="w-full flex items-center justify-between mb-2" onClick={() => setExpandedStats((m) => ({ ...m, [p.id]: !m[p.id] }))}>
                <span className="text-sm font-bold">{athleteName(p, i)}</span>
                {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
              <div className="grid grid-cols-2 gap-2 mb-2">
                {renderCells(s)}
              </div>
              {expanded && (
                <div>
                  <div className="text-[10px] uppercase tracking-wide opacity-60 mb-1">{t("train_sequence")}</div>
                  <ThrowStrip actions={pActions} scale={scoring} />
                </div>
              )}
            </div>
          );
        })}

        {players.length >= 2 && (
          <div className="mt-3 rounded-lg border-2 p-3 bg-white" style={{ borderColor: PINE }}>
            <div className="text-xs font-bold uppercase tracking-wide opacity-60 mb-2">{t("total")}</div>
            <div className="grid grid-cols-2 gap-2">
              {renderCells(totals)}
            </div>
          </div>
        )}
        {renderBottomBar()}
      </div>
    );
  }

  function renderBottomBar() {
    return (
      <div className="fixed bottom-0 left-0 right-0 border-t-2 bg-white" style={{ borderColor: BORDER }}>
        <div className="max-w-md mx-auto grid grid-cols-3">
          <button onClick={() => setTab("train")} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: tab === "train" ? PINE : "#8a8375" }}>
            <ClipboardList size={18} />
            {t("train")}
          </button>
          <button onClick={() => setTab("stats")} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: tab === "stats" ? PINE : "#8a8375" }}>
            <BarChart3 size={18} />
            {t("tab_stats")}
          </button>
          <button onClick={onOpenHistory} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: "#8a8375" }}>
            <History size={18} />
            {t("tab_history")}
          </button>
        </div>
      </div>
    );
  }

  // live tab=train
  return (
    <div>
      <div className="flex items-start justify-between mb-3">
        <div className="text-[11px] tracking-[0.2em] uppercase pt-0.5" style={{ color: "#B07A3E" }}>{t("train_kicker")}</div>
        <div className="flex flex-col items-end gap-1">
          <button onClick={() => { setRunning(false); setConfirmReset(true); }} className="text-[11px] uppercase tracking-wide opacity-60 underline">
            {t("reset")}
          </button>
          <button onClick={onExitToModes} className="flex items-center gap-1 text-xs font-semibold opacity-70" style={{ color: INK }}>
            <ChevronDown size={14} className="rotate-90" /> {t("back")}
          </button>
        </div>
      </div>

      <div className="rounded-lg border-2 p-3 mb-4 bg-white" style={{ borderColor: BORDER }}>
        <div className="grid grid-cols-2 gap-3 text-center">
          <div>
            <div className="text-[10px] uppercase tracking-wide opacity-60">{t("train_timer")}</div>
            <div className="text-xl font-black" style={{ color: INK }}>{fmtTime(secondsLeft)}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase tracking-wide opacity-60">{t("train_throws_count")}</div>
            <div className="text-xl font-black" style={{ color: INK }}>{total}</div>
          </div>
        </div>
      </div>

      <div className="mb-4">
        <SectionLabel>{t("train_distance")}</SectionLabel>
        <div className="grid grid-cols-5 gap-2">
          {DISTANCES.map((d) => (
            <ChoiceButton key={d} selected={distance === d} onClick={() => setDistance(distance === d ? "" : d)}>{d}</ChoiceButton>
          ))}
        </div>
      </div>

      <div className="mb-3">
        <SectionLabel>{t("train_athlete")}</SectionLabel>
        <div className="space-y-2">
          {players.map((p, i) => {
            const idx = players.findIndex((x) => x.id === p.id);
            const active = idx === currentIdx;
            return (
              <button
                key={p.id}
                disabled={!hasPlayers}
                onClick={() => setCurrentIdx(idx)}
                className="w-full py-2.5 px-3 rounded-md font-semibold text-sm border-2 flex items-center justify-between gap-2"
                style={{ borderColor: active ? PINE_DARK : BORDER, backgroundColor: active ? "#dfe6df" : "white", color: INK, opacity: hasPlayers ? 1 : 0.5 }}
              >
                <span className="truncate text-left">{athleteName(p, i)}</span>
                {active && <ChevronDown size={14} />}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mb-4">
        <SectionLabel>{t("train_result")}</SectionLabel>
        {scoring === "five" ? (
          <div className="grid grid-cols-6 gap-2">
            {[0, 1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                disabled={!hasPlayers}
                onClick={() => logAction(n)}
                className="py-2 rounded-md font-bold text-white text-sm"
                style={{ backgroundColor: SCALE_COLORS[n] }}
              >
                {n}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button disabled={!hasPlayers} onClick={() => logAction(1)} className="py-4 rounded-md font-bold text-white text-sm" style={{ backgroundColor: GOOD }}>
              {t("train_hit")}
            </button>
            <button disabled={!hasPlayers} onClick={() => logAction(0)} className="py-4 rounded-md font-bold text-white text-sm" style={{ backgroundColor: BAD }}>
              {t("train_miss")}
            </button>
          </div>
        )}
      </div>

      <button onClick={finishTraining} disabled={!hasPlayers} className="w-full py-3 rounded-md font-bold text-white text-sm border-2 mb-4" style={{ backgroundColor: PINE, borderColor: PINE }}>
        {t("end_train")}
      </button>

      <ThrowLog
        title={t("train_throws_current")}
        undoLabel={t("undo_last")}
        onUndo={undoLast}
        undoDisabled={total === 0}
        emptyText={t("no_throws")}
        deleteTitle={t("delete_tip")}
        onDelete={deleteAction}
        maxHeight="max-h-64"
        items={[...actions].reverse().map((a) => {
          const isFive = scoring === "five";
          const val = typeof a.value === "number" ? a.value : (a.success ? 1 : 0);
          return {
            id: a.id,
            player: a.player,
            resultText: isFive ? String(val) : (val === 1 ? t("train_hit") : t("train_miss")),
            resultColor: isFive ? SCALE_COLORS[val] : (val === 1 ? GOOD : BAD),
            distance: a.distance ? `${a.distance} ${t("unit_m")}` : "",
          };
        })}
      />

      {renderBottomBar()}

      <ConfirmPanel isOpen={confirmEnd} title={t("confirm_end_train")} confirmLabel={t("yes_end")} onConfirm={saveTraining} onCancel={cancelEnd}>
        {total} {t("hist_total_throws").toLowerCase()}
      </ConfirmPanel>
      <ConfirmPanel isOpen={confirmReset} title={t("confirm_reset_training")} confirmLabel={t("yes_erase")} onConfirm={resetTraining} onCancel={() => { setConfirmReset(false); setRunning(true); }}>
        {null}
      </ConfirmPanel>
    </div>
  );
}
