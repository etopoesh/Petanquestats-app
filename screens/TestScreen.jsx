import React, { useEffect, useMemo, useRef, useState } from "react";
import { RotateCcw, HelpCircle, X } from "lucide-react";
import { BORDER, CARD, INK, PINE, BRONZE, SCALE_COLORS } from "../constants";
import { useLang } from "../i18n/LangContext";
import BackButton from "../components/ui/BackButton";
import SectionLabel from "../components/ui/SectionLabel";
import PlayerInput from "../components/ui/PlayerInput";
import ConfirmPanel from "../components/ui/ConfirmPanel";
import ThrowLog from "../components/ui/ThrowLog";
import SchemeView from "../components/SchemeView";
import TestResultView from "../components/TestResultView";
import { loadTestCurrent, saveTestCurrent } from "../services/storage";
import { calcTestAthleteStats, TEST_DISTANCES, TEST_MAX_POINTS } from "../utils/testStats";
import { TIR_EXERCISES, getTirExercise, allowedTestPoints } from "../utils/tirDefinition";

const nextId = () => Date.now() + Math.random();
const fmtTime = (s) => {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
};

const PLAN = [];
for (const ex of TIR_EXERCISES) {
  for (const d of TEST_DISTANCES) PLAN.push({ atelier: ex.atelier, distance: d });
}

function newAthlete(i) {
  return { id: nextId(), name: "" };
}

export default function TestScreen({ screen, onExit, onOpenHistory, onNavigate, onSaved, historyLength = 0 }) {
  const { t } = useLang();
  const [athletes, setAthletes] = useState([newAthlete(0)]);
  const [athleteIdx, setAthleteIdx] = useState(0);
  const [throws, setThrows] = useState([]);
  const [startedAt, setStartedAt] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showInstr, setShowInstr] = useState(false);
  const [resultRecord, setResultRecord] = useState(null);
  const didLoad = useRef(false);

  useEffect(() => {
    if (didLoad.current) return;
    const cur = loadTestCurrent();
    if (cur) {
      const nextAthletes = Array.isArray(cur.athletes) && cur.athletes.length ? cur.athletes : [newAthlete(0)];
      const nextThrows = Array.isArray(cur.throws) ? cur.throws : [];
      const nextIdx = typeof cur.athleteIdx === "number" ? cur.athleteIdx : 0;
      setAthletes(nextAthletes);
      setThrows(nextThrows);
      setAthleteIdx(nextIdx);
      if (cur.startedAt) setStartedAt(cur.startedAt);
      if (typeof cur.seconds === "number") setSeconds(cur.seconds);
      if (cur.running != null) setRunning(cur.running);
      if (cur.resultRecord) setResultRecord(cur.resultRecord);
      const a = nextAthletes[nextIdx] || nextAthletes[0];
      const doneCount = nextThrows.filter((x) => x.athleteId === a?.id).length;
      if (a && doneCount >= PLAN.length && !cur.resultRecord) {
        setConfirmEnd(true);
        setRunning(false);
      }
    }
    didLoad.current = true;
  }, []);

  useEffect(() => {
    if (!didLoad.current) return;
    const tmr = setTimeout(() => {
      saveTestCurrent({ athletes, athleteIdx, throws, startedAt, seconds, running, resultRecord });
    }, 150);
    return () => clearTimeout(tmr);
  }, [athletes, athleteIdx, throws, startedAt, seconds, running, resultRecord]);

  useEffect(() => {
    if (screen !== "testLive" || !running) return;
    const iv = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [screen, running]);

  const athlete = athletes[athleteIdx] || athletes[0];
  const athleteName = (a, i) => (a?.name || "").trim() || t("train_default_athlete", { n: i + 1 });
  const athleteThrows = useMemo(() => throws.filter((x) => x.athleteId === athlete?.id), [throws, athlete?.id]);
  const currentStep = athleteThrows.length; // 0..20
  const currentPlan = PLAN[Math.min(currentStep, PLAN.length - 1)];
  const currentEx = getTirExercise(currentPlan.atelier);
  const done = currentStep >= PLAN.length;

  const addAthlete = () => setAthletes((p) => [...p, newAthlete(p.length)]);
  const removeAthlete = (id) => {
    if (athletes.length <= 1) return;
    const idx = athletes.findIndex((a) => a.id === id);
    const next = athletes.filter((a) => a.id !== id);
    setAthletes(next);
    if (athleteIdx >= next.length) setAthleteIdx(Math.max(0, next.length - 1));
    else if (idx >= 0 && idx < athleteIdx) setAthleteIdx(athleteIdx - 1);
  };

  const startTest = () => {
    const clean = athletes.map((a, i) => ({ ...a, name: athleteName(a, i) }));
    setAthletes(clean);
    setAthleteIdx(0);
    setThrows([]);
    setStartedAt(new Date().toISOString());
    setSeconds(0);
    setRunning(true);
    setResultRecord(null);
    onNavigate("testLive");
  };

  const recordThrow = (points) => {
    if (!athlete || done) return;
    const plan = PLAN[currentStep];
    const entry = {
      id: nextId(),
      athleteId: athlete.id,
      atelier: plan.atelier,
      distance: plan.distance,
      points,
      ts: new Date().toISOString(),
    };
    const nextThrows = [...throws, entry];
    setThrows(nextThrows);
    const nextAthleteThrows = nextThrows.filter((x) => x.athleteId === athlete.id).length;
    if (nextAthleteThrows >= PLAN.length) {
      setRunning(false);
      setConfirmEnd(true);
    }
  };

  const undoLast = () => {
    if (!athlete) return;
    const mine = throws.filter((x) => x.athleteId === athlete.id);
    if (mine.length === 0) return;
    const lastId = mine[mine.length - 1].id;
    setThrows((prev) => prev.filter((x) => x.id !== lastId));
    setConfirmEnd(false);
    setRunning(true);
  };

  const finishForCurrentAthlete = () => {
    setConfirmEnd(false);
    if (athleteIdx < athletes.length - 1) {
      setAthleteIdx((i) => i + 1);
      setRunning(true);
      return;
    }
    const record = {
      schemaVersion: 1,
      kind: "test",
      testId: "tir",
      rules: "fipjp-2020",
      id: nextId(),
      date: new Date().toISOString().slice(0, 10),
      startedAt,
      finishedAt: new Date().toISOString(),
      durationSec: seconds,
      athletes: athletes.map((a, i) => ({ id: a.id, name: athleteName(a, i) })),
      throws,
    };
    saveTestCurrent(null);
    setResultRecord(record);
    onSaved(record);
  };

  const cancelEnd = () => {
    // return to last throw - just close confirm, user can undo if needed
    setConfirmEnd(false);
    setRunning(true);
  };

  const resetTest = () => {
    setConfirmReset(false);
    setAthletes([newAthlete(0)]);
    setAthleteIdx(0);
    setThrows([]);
    setStartedAt(null);
    setSeconds(0);
    setRunning(false);
    setResultRecord(null);
    saveTestCurrent(null);
    onNavigate("testSetup");
  };

  const instructionBody = (
    <div className="text-xs leading-relaxed space-y-1.5 opacity-80 whitespace-pre-wrap">
      <p>{t("test_instruction")}</p>
    </div>
  );

  if (screen === "testList") {
    return (
      <div>
        <div className="flex items-center justify-end mb-3">
          <BackButton onClick={onExit} />
        </div>
        <h1 className="text-2xl font-black mb-4" style={{ letterSpacing: "-0.02em" }}>{t("test")}</h1>
        <div className="rounded-lg border-2 p-4 bg-white mb-3" style={{ borderColor: BORDER }}>
          <div className="text-sm font-bold">{t("test_title")}</div>
          <div className="text-xs opacity-60 mt-1">{t("test_card_desc")}</div>
          <button
            onClick={() => onNavigate("testSetup")}
            className="mt-3 w-full py-2.5 rounded-md font-bold text-sm text-white"
            style={{ backgroundColor: PINE }}
          >
            {t("test_start")}
          </button>
        </div>
        <div className="rounded-lg border p-3 text-sm opacity-50 mb-3" style={{ borderColor: BORDER, backgroundColor: CARD }}>
          {t("test_soon_point")}
        </div>
        <button onClick={onOpenHistory} className="text-xs font-semibold underline opacity-70" style={{ color: INK }}>
          {t("test_history_count", { n: historyLength })}
        </button>
      </div>
    );
  }

  if (screen === "testSetup") {
    return (
      <div>
        <div className="flex items-center justify-end mb-3">
          <BackButton onClick={onExit} />
        </div>
        <h1 className="text-2xl font-black mb-5" style={{ letterSpacing: "-0.02em" }}>{t("test_title")}</h1>

        <div className="mb-4">
          <SectionLabel>{t("train_athletes")}</SectionLabel>
          <div className="space-y-2">
            {athletes.map((a, i) => (
              <div key={a.id} className="flex gap-2 items-center">
                <div className="flex-1">
                  <PlayerInput
                    value={a.name}
                    onChange={(e) => setAthletes((ps) => ps.map((p) => p.id === a.id ? { ...p, name: e.target.value } : p))}
                    placeholder={t("train_athlete_placeholder", { n: i + 1 })}
                    aria-label={t("train_athlete_placeholder", { n: i + 1 })}
                  />
                </div>
                {athletes.length > 1 && (
                  <button onClick={() => removeAthlete(a.id)} className="p-2 rounded border opacity-60" style={{ borderColor: BORDER }} aria-label={t("delete_tip")}>
                    <X size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <button onClick={addAthlete} className="mt-2 text-xs font-semibold underline opacity-70" style={{ color: INK }}>
            + {t("train_add_athlete")}
          </button>
        </div>

        <div className="rounded-lg border mb-4" style={{ borderColor: BORDER, backgroundColor: "#fff" }}>
          <button onClick={() => setShowInstr((v) => !v)} className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-bold uppercase tracking-wide opacity-70">
            <span>{t("test_instruction_title")}</span>
            <span>{showInstr ? "−" : "+"}</span>
          </button>
          {showInstr && <div className="px-3 pb-3 border-t" style={{ borderColor: BORDER }}>{instructionBody}</div>}
        </div>

        <button onClick={startTest} className="w-full py-3 rounded-md font-bold text-sm text-white" style={{ backgroundColor: PINE }}>
          {t("test_start")}
        </button>
      </div>
    );
  }

  if (screen === "testLive") {
    const ex = currentEx;
    const allowed = allowedTestPoints(ex.atelier);
    const overTime = seconds >= 15 * 60;
    const planIdx = Math.min(currentStep, PLAN.length - 1);
    return (
      <div>
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 pt-0.5">
            <div className="text-[11px] uppercase tracking-wide mr-1" style={{ color: BRONZE }}>{athleteName(athlete, athleteIdx)}</div>
            <button onClick={() => setShowInstr(true)} className="p-1.5 rounded border opacity-70" style={{ borderColor: BORDER }} aria-label={t("test_instruction_title")}>
              <HelpCircle size={14} />
            </button>
            <div className="text-xs font-bold" style={{ color: overTime ? BRONZE : INK }}>{fmtTime(seconds)}</div>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button onClick={() => setConfirmReset(true)} className="text-[11px] uppercase tracking-wide opacity-60 underline">{t("reset")}</button>
            <BackButton onClick={onExit} />
          </div>
        </div>

        <div className="text-sm font-bold mb-3">
          {t("test_progress", { ex: ex.atelier, distance: currentPlan.distance, i: Math.min(currentStep + 1, 20) })}
        </div>

        <div className="rounded-lg border p-3 bg-white mb-3" style={{ borderColor: BORDER }}>
          <div className="flex justify-center mb-2">
            <SchemeView exercise={{ circleCm: 100, objects: ex.objects }} size={160} highlightTarget />
          </div>
          <div className="text-center text-[11px] font-semibold opacity-70 mb-2">{t("train_distance")} {currentPlan.distance} м</div>
          <div className="flex justify-center gap-2 mb-1">
            {TEST_DISTANCES.map((d) => {
              const active = Number(currentPlan.distance) === d;
              return (
                <div key={d} className="w-8 h-8 rounded-sm flex items-center justify-center text-[11px] font-bold border-2"
                  style={{ borderColor: active ? PINE : BORDER, backgroundColor: active ? "#eef3ee" : "#fff", color: INK }}>
                  {d}
                </div>
              );
            })}
          </div>
        </div>

        <div className="grid gap-2 mb-3" style={{ gridTemplateColumns: `repeat(${allowed.length}, 1fr)` }}>
          {allowed.map((p) => (
            <button
              key={p}
              onClick={() => recordThrow(p)}
              className="py-3 rounded-md font-black text-white text-sm"
              style={{ backgroundColor: SCALE_COLORS[p] || SCALE_COLORS[0] }}
            >
              {p}
            </button>
          ))}
        </div>


        <div className="mb-4">
          <ThrowLog
            title={t("train_throws_current")}
            undoLabel={t("undo_last")}
            onUndo={undoLast}
            undoDisabled={athleteThrows.length === 0}
            items={[...athleteThrows].reverse().map((a) => ({
              id: a.id,
              player: `${a.atelier}.${a.distance}`,
              resultText: String(a.points),
              resultColor: SCALE_COLORS[a.points] || SCALE_COLORS[0],
              detail: "",
              suffix: "",
              distance: "",
            }))}
            emptyText={t("no_throws")}
          />
        </div>

        <ConfirmPanel
          isOpen={confirmEnd}
          title={athleteIdx < athletes.length - 1 ? t("test_next_athlete") : t("confirm_end_test")}
          confirmLabel={athleteIdx < athletes.length - 1 ? t("ok") : t("yes_end")}
          onConfirm={finishForCurrentAthlete}
          onCancel={cancelEnd}
        >
          {athleteIdx < athletes.length - 1 ? (
            <div className="text-xs opacity-70">{athleteName(athletes[athleteIdx + 1], athleteIdx + 1)}</div>
          ) : null}
        </ConfirmPanel>

        <ConfirmPanel
          isOpen={showInstr}
          title={t("test_instruction_title")}
          confirmLabel={t("close")}
          onConfirm={() => setShowInstr(false)}
          onCancel={() => setShowInstr(false)}
        >
          {instructionBody}
        </ConfirmPanel>

        <ConfirmPanel
          isOpen={confirmReset}
          title={t("confirm_reset_test")}
          confirmLabel={t("reset")}
          onConfirm={resetTest}
          onCancel={() => setConfirmReset(false)}
        />
      </div>
    );
  }

  if (screen === "testResult") {
    const rec = resultRecord || { athletes, throws, startedAt, finishedAt: new Date().toISOString(), date: new Date().toISOString().slice(0,10) };
    return (
      <div>
        <div className="flex items-center justify-end mb-3">
          <BackButton onClick={onExit} />
        </div>
        <h1 className="text-2xl font-black mb-4" style={{ letterSpacing: "-0.02em" }}>{t("test_result")}</h1>
        <TestResultView record={rec} />
      </div>
    );
  }

  return null;
}

