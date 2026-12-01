import React, { useState, useEffect, useRef, useReducer } from "react";
import { ClipboardList, BarChart3, History, ChevronLeft } from "lucide-react";
import { Capacitor } from "@capacitor/core";
import { App as CapApp } from "@capacitor/app";

import { FORMATS, PAPER, INK, PINE, BRONZE, BAD, BORDER } from "./constants";
import { emptyDraft } from "./utils/match";
import { loadCurrentMatch, saveCurrentMatch, loadHistory, saveHistory, loadTrainingHistory, saveTrainingHistory, loadTrainingCurrent, saveTrainingCurrent } from "./services/storage";
import { shareRecord, buildTrainingShareText } from "./services/share";
import { addMatchToHistory, addRecordToHistory, exportTrainingRecord, readTrainingFile } from "./services/backup";
import { LangProvider, useLang } from "./i18n/LangContext";
import { initialNavState, navReducer, NAV, currentScreen } from "./utils/nav";

import Footer from "./components/Footer";
import StatsPanel from "./components/StatsPanel";
import HistoryPanel from "./components/HistoryPanel";
import TrainingHistoryCard from "./components/TrainingHistoryCard";
import LangSwitcher from "./components/LangSwitcher";
import ConfirmPanel from "./components/ui/ConfirmPanel";
import ModeChooser from "./components/ModeChooser";
import SetupScreen from "./screens/SetupScreen";
import LogScreen from "./screens/LogScreen";
import TrainingScreen from "./screens/TrainingScreen";

function AppInner() {
  const { t } = useLang();
  const [match, setMatch] = useState(null);
  const [geimState, setGeimState] = useState({ geim: 1, team1Score: 0, team2Score: 0, distance: "" });
  const [throws, setThrows] = useState([]);
  const [gameScores, setGameScores] = useState([]);
  const [history, setHistory] = useState([]);
  const [trainHistory, setTrainHistory] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState(emptyDraft());
  const [selTeam, setSelTeam] = useState(null);
  const [selPlayer, setSelPlayer] = useState(null);
  const [selType, setSelType] = useState(null);
  const [selTirAuBut, setSelTirAuBut] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [endGeimOpen, setEndGeimOpen] = useState(false);
  const [endGeimScores, setEndGeimScores] = useState({ team1: 0, team2: 0 });
  const [thirteenPrompt, setThirteenPrompt] = useState(null);
  const [confirmEndMatch, setConfirmEndMatch] = useState(false);
  const [nav, dispatchNav] = useReducer(navReducer, undefined, initialNavState);
  const [trainPhase, setTrainPhase] = useState("describe");
  const [expandedTrainingId, setExpandedTrainingId] = useState(null);
  const [deleteTrainingConfirmId, setDeleteTrainingConfirmId] = useState(null);
  const saveTimer = useRef(null);

  const screen = currentScreen(nav);

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;
    let handle;
    (async () => {
      handle = await CapApp.addListener("backButton", () => {
        dispatchNav({ type: "BACK" });
      });
    })();
    return () => {
      if (handle && handle.remove) handle.remove();
    };
  }, []);

  useEffect(() => {
    if (nav.exitRequested && Capacitor.isNativePlatform()) {
      CapApp.exitApp();
    }
  }, [nav.exitRequested]);

  useEffect(() => {
    const cur = loadCurrentMatch();
    if (cur) {
      if (cur.match) setMatch(cur.match);
      if (cur.geimState) setGeimState(cur.geimState);
      if (cur.throws) setThrows(cur.throws);
      if (cur.gameScores) setGameScores(cur.gameScores);
    }
    setHistory(loadHistory());
    setTrainHistory(loadTrainingHistory());
    setLoaded(true);
  }, []);

  const persistCurrent = (m, gs, th, scores) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveCurrentMatch(m, gs, th, scores), 150);
  };

  const startMatch = () => {
    const cleaned = {
      ...draft,
      team1Players: draft.team1Players.map((p, i) => p.trim() || `${t("player")} ${i + 1}`),
      team2Players: draft.team2Players.map((p, i) => p.trim() || `${t("player")} ${i + 1}`),
      team1Name: draft.team1Name.trim() || t("default_team1"),
      team2Name: draft.team2Name.trim() || t("default_team2"),
    };
    const gs = { geim: 1, team1Score: 0, team2Score: 0, distance: "" };
    setMatch(cleaned);
    setGeimState(gs);
    setThrows([]);
    setGameScores([]);
    persistCurrent(cleaned, gs, [], []);
    dispatchNav({ type: "SET_TAB", mode: "match", tab: "log" });
    dispatchNav({ type: "REPLACE", screen: NAV.matchLive });
  };

  const updateGeim = (patch) => {
    const next = { ...geimState, ...patch };
    setGeimState(next);
    persistCurrent(match, next, throws, gameScores);
  };

  const ballsUsed = (player) => throws.filter((tw) => tw.player === player && tw.geim === geimState.geim).length;

  const commitThrow = (result, extra = {}) => {
    const isFirst = throws.filter((tw) => tw.geim === geimState.geim).length === 0;
    const entry = {
      id: Date.now() + Math.random(),
      geim: geimState.geim,
      distance: geimState.distance,
      team: selTeam,
      player: selPlayer,
      type: selType,
      result,
      firstPoint: isFirst,
      tirAuBut: selType === "tir" ? selTirAuBut : false,
      ...extra,
    };
    const next = [...throws, entry];
    setThrows(next);
    persistCurrent(match, geimState, next, gameScores);
    setSelType(null);
    setSelTirAuBut(false);

    const cfg = FORMATS[match.format];
    const usedNow = next.filter((tw) => tw.player === selPlayer && tw.geim === geimState.geim).length;
    if (usedNow >= cfg.balls) setSelPlayer(null);
  };

  // Простая логика: любой бросок, включая удар по кошонету, просто засчитывается.
  // Решение заканчивать ли гейм — целиком на пользователе через кнопку «Конец гейма».
  const logThrow = (result) => {
    if (!selTeam || !selPlayer || !selType) return;
    commitThrow(result);
  };

  const undoLast = () => {
    const next = throws.slice(0, -1);
    setThrows(next);
    persistCurrent(match, geimState, next, gameScores);
  };

  const deleteThrow = (id) => {
    const next = throws.filter((tw) => tw.id !== id);
    setThrows(next);
    persistCurrent(match, geimState, next, gameScores);
  };

  const openEndGeim = () => {
    setEndGeimScores({ team1: geimState.team1Score, team2: geimState.team2Score });
    setEndGeimOpen(true);
  };

  const confirmEndGeim = () => {
    const t1 = parseInt(endGeimScores.team1) || 0;
    const t2 = parseInt(endGeimScores.team2) || 0;
    const scoreEntry = { geim: geimState.geim, team1Score: t1, team2Score: t2 };
    const nextScores = [...gameScores, scoreEntry];
    const nextGeimState = { ...geimState, geim: geimState.geim + 1, team1Score: t1, team2Score: t2, distance: "" };
    setGameScores(nextScores);
    setGeimState(nextGeimState);
    persistCurrent(match, nextGeimState, throws, nextScores);
    setEndGeimOpen(false);
    setSelTeam(null);
    setSelPlayer(null);
    setSelType(null);
    setSelTirAuBut(false);
    if (t1 >= 13 || t2 >= 13) setThirteenPrompt({ team1: t1, team2: t2 });
  };

  const finalizeMatch = () => {
    const record = {
      id: Date.now(),
      ...match,
      throws,
      gameScores,
      finalTeam1Score: geimState.team1Score,
      finalTeam2Score: geimState.team2Score,
      finishedAt: new Date().toISOString(),
    };
    const nextHistory = [record, ...history];
    setHistory(nextHistory);
    saveHistory(nextHistory);

    setMatch(null);
    setThrows([]);
    setGameScores([]);
    setGeimState({ geim: 1, team1Score: 0, team2Score: 0, distance: "" });
    setDraft(emptyDraft());
    persistCurrent(null, { geim: 1, team1Score: 0, team2Score: 0, distance: "" }, [], []);
    setConfirmEndMatch(false);
    setThirteenPrompt(null);
    dispatchNav({ type: "SET_TAB", mode: "match", tab: "log" });
    dispatchNav({ type: "RESET_TO", screen: NAV.modePick });
  };

  const deleteHistoryRecord = (id) => {
    const nextHistory = history.filter((rec) => rec.id !== id);
    setHistory(nextHistory);
    saveHistory(nextHistory);
  };

  // Импорт партии из отдельного файла — добавляет, ничего не стирает.
  const importMatchRecord = (record) => {
    const nextHistory = addMatchToHistory(record, history);
    setHistory(nextHistory);
    saveHistory(nextHistory);
  };

  // Сохранение результата тренировки в отдельную историю тренировок (TrainingRecord, §5).
  const saveTrainingToHistory = (record) => {
    // TrainingRecord НЕ маскируется под Match: нет команд, счёта, thrown с geim/type/team.
    const nextTrainHistory = addMatchToHistory(record, trainHistory);
    setTrainHistory(nextTrainHistory);
    saveTrainingHistory(nextTrainHistory);
    dispatchNav({ type: "RESET_TO", screen: NAV.modePick });
    dispatchNav({ type: "PUSH", screen: NAV.history("trainings") });
  };

  // Открыть историю определённого типа (партии или тренировки).
  const openHistory = (kind) => {
    dispatchNav({ type: "PUSH", screen: NAV.history(kind) });
  };

  // Назад из истории: навигация через стек
  const handleHistoryBack = () => {
    dispatchNav({ type: "BACK" });
  };

  // Выход из партии (кнопка «назад» на экране партии) — в выбор режима, состояние сохраняется
  const exitToSetup = () => {
    dispatchNav({ type: "BACK" });
  };

  const resetMatch = () => {
    setMatch(null);
    setThrows([]);
    setGameScores([]);
    setGeimState({ geim: 1, team1Score: 0, team2Score: 0, distance: "" });
    setDraft(emptyDraft());
    persistCurrent(null, { geim: 1, team1Score: 0, team2Score: 0, distance: "" }, [], []);
    setConfirmReset(false);
    dispatchNav({ type: "SET_TAB", mode: "match", tab: "log" });
    dispatchNav({ type: "RESET_TO", screen: NAV.modePick });
  };

  if (!loaded) {
    return (
      <div style={{ backgroundColor: PAPER }} className="flex items-center justify-center min-h-screen">
        <div style={{ color: INK }} className="text-sm tracking-wide">
          {t("loading")}
        </div>
      </div>
    );
  }

  const trainingCurrent = loadTrainingCurrent();
  const hasContinueMatch = !!(match && match.format);
  const hasContinueTraining = !!(trainingCurrent && (trainingCurrent.title || trainingCurrent.description || (trainingCurrent.actions && trainingCurrent.actions.length > 0) || (trainingCurrent.players && trainingCurrent.players.length > 0)));

  if (screen.name === "modePick") {
    return (
      <div style={{ backgroundColor: PAPER, minHeight: "100vh", color: INK }} className="flex items-center justify-center p-4">
        <div className="w-full max-w-sm space-y-3">
          <div className="flex justify-center mb-2">
            <LangSwitcher />
          </div>
          {hasContinueMatch && (
            <button
              onClick={() => dispatchNav({ type: "PUSH", screen: NAV.matchLive })}
              className="w-full py-3 rounded-md font-bold text-sm border-2 bg-white"
              style={{ borderColor: PINE, color: PINE }}
            >
              {t("continue_match")}
            </button>
          )}
          {hasContinueTraining && (
            <button
              onClick={() => { setTrainPhase("train"); dispatchNav({ type: "PUSH", screen: NAV.trainLive }); }}
              className="w-full py-3 rounded-md font-bold text-sm border-2 bg-white"
              style={{ borderColor: PINE, color: PINE }}
            >
              {t("continue_training")}
            </button>
          )}
          <ModeChooser onPick={(m) => {
            if (m === "train") {
              setTrainPhase("describe");
              dispatchNav({ type: "PUSH", screen: NAV.trainSetup });
            } else {
              dispatchNav({ type: "PUSH", screen: NAV.matchSetup });
            }
          }} />
        </div>
      </div>
    );
  }

  if (screen.name === "trainSetup" || screen.name === "trainLive") {
    return (
      <div style={{ backgroundColor: PAPER, minHeight: "100vh", color: INK }} className="pb-24">
        <div className="max-w-md mx-auto px-4 pt-5">
          <TrainingScreen
            onSaved={saveTrainingToHistory}
            onExitToModes={() => dispatchNav({ type: "BACK" })}
            onOpenHistory={() => openHistory("trainings")}
            phase={trainPhase}
            setPhase={(p) => {
              setTrainPhase(p);
              if (p === "train") dispatchNav({ type: "REPLACE", screen: NAV.trainLive });
              if (p === "describe") dispatchNav({ type: "REPLACE", screen: NAV.trainSetup });
            }}
            tab={nav.trainTab}
            setTab={(tab) => dispatchNav({ type: "SET_TAB", mode: "train", tab })}
            historyLength={trainHistory.length}
          />
        </div>
        <Footer />
      </div>
    );
  }

  const shareTraining = (record) => {
    const text = buildTrainingShareText(record);
    if (navigator.share) {
      navigator.share({ title: t("share_title"), text }).catch(() => {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text).then(() => alert(t("share_copied"))).catch(() => alert(text));
    } else {
      alert(text);
    }
  };

  if (screen.name === "history") {
    const isTrain = screen.kind === "trainings";
    const items = isTrain ? trainHistory : history;
    const onDeleteTraining = (id) => setDeleteTrainingConfirmId(id);
    const confirmDeleteTraining = () => {
      const next = trainHistory.filter((r) => r.id !== deleteTrainingConfirmId);
      setTrainHistory(next);
      saveTrainingHistory(next);
      setDeleteTrainingConfirmId(null);
    };
    const onExportTraining = async (rec) => {
      const res = await exportTrainingRecord(rec);
      if (!res.ok) alert(t("export_error"));
    };
    const onImportTrainingFile = async (e) => {
      const file = e.target.files && e.target.files[0];
      e.target.value = "";
      if (!file) return;
      const res = await readTrainingFile(file);
      if (!res.ok) { alert(t(res.errorCode || "import_error_read")); return; }
      if (confirm(t("import_confirm_training", { title: res.record.title || res.record.description || "" }))) {
        const next = addRecordToHistory(res.record, trainHistory);
        setTrainHistory(next);
        saveTrainingHistory(next);
        alert(t("training_added"));
      }
    };
    return (
      <div style={{ backgroundColor: PAPER, minHeight: "100vh", color: INK }} className="pb-8">
        <div className="max-w-md mx-auto px-4 pt-5">
          <div className="flex items-center justify-between mb-3">
            <button onClick={handleHistoryBack} className="flex items-center gap-1 text-xs font-semibold opacity-70" style={{ color: INK }}>
              <ChevronLeft size={14} /> {t("back")}
            </button>
          </div>
          {isTrain ? (
            <div className="space-y-3">
              <div className="rounded-lg border-2 p-3 bg-white" style={{ borderColor: BORDER }}>
                <div className="text-xs font-bold uppercase tracking-wide mb-2 opacity-70">{t("import_training_title")}</div>
                <label className="w-full flex items-center justify-center gap-1.5 py-2 rounded-md font-bold text-xs border-2 cursor-pointer" style={{ borderColor: PINE, color: PINE }}>
                  {t("import_training_btn")}
                  <input type="file" accept="application/json,.json" className="hidden" onChange={onImportTrainingFile} />
                </label>
              </div>
              {items.length === 0 ? (
                <div className="text-sm opacity-60 text-center py-8">{t("train_history_empty")}</div>
              ) : (
                items.map((rec) => (
                  <TrainingHistoryCard
                    key={rec.id}
                    record={rec}
                    onShare={shareTraining}
                    onDelete={onDeleteTraining}
                    onExport={onExportTraining}
                    expanded={expandedTrainingId}
                    setExpanded={(id) => setExpandedTrainingId(expandedTrainingId === id ? null : id)}
                  />
                ))
              )}
              <ConfirmPanel
                isOpen={deleteTrainingConfirmId != null}
                title={t("confirm_delete_training")}
                onConfirm={confirmDeleteTraining}
                onCancel={() => setDeleteTrainingConfirmId(null)}
              >
                {null}
              </ConfirmPanel>
            </div>
          ) : (
            <HistoryPanel history={items} onShare={shareRecord} onDelete={deleteHistoryRecord} onImportMatch={importMatchRecord} />
          )}
        </div>
        <Footer />
      </div>
    );
  }

  if (screen.name === "matchSetup" || !match) {
    return (
      <SetupScreen
        draft={draft}
        setDraft={setDraft}
        history={history}
        tab="log"
        setTab={(tab) => { if (tab === "history") openHistory("matches"); }}
        startMatch={startMatch}
        shareRecord={shareRecord}
        deleteHistoryRecord={deleteHistoryRecord}
        importMatchRecord={importMatchRecord}
        onHistoryBack={handleHistoryBack}
        onBack={() => dispatchNav({ type: "BACK" })}
      />
    );
  }

  const cfg = FORMATS[match.format];
  const team1Name = match.team1Name || t("default_team1");
  const team2Name = match.team2Name || t("default_team2");
  const team1Players = match.team1Players || [];
  const team2Players = match.team2Players || [];
  const rawTeamPlayers = selTeam === "team1" ? team1Players : selTeam === "team2" ? team2Players : [];
  const teamPlayers = rawTeamPlayers.filter((p) => ballsUsed(p) < cfg.balls);

  return (
    <div style={{ backgroundColor: PAPER, minHeight: "100vh", color: INK }} className="pb-24">
      <div className="max-w-md mx-auto px-4 pt-5">
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <div className="text-[11px] tracking-[0.2em] uppercase" style={{ color: BRONZE }}>
              {t(cfg.labelKey)} {match.event ? `· ${match.event}` : ""}
            </div>
            <h1 className="text-lg font-black" style={{ letterSpacing: "-0.02em" }}>
              {team1Name} <span className="opacity-40 font-normal">{t("vs")}</span> {team2Name}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-2">
            <button onClick={() => setConfirmReset(true)} className="text-[11px] uppercase tracking-wide opacity-60 underline">
              {t("reset")}
            </button>
          </div>
        </div>

        {confirmReset && (
          <div className="mb-4 p-3 rounded-md border-2 text-sm" style={{ borderColor: BAD, backgroundColor: "#fbe9e7" }}>
            <div className="font-semibold mb-2">{t("confirm_reset_title")}</div>
            <div className="flex gap-2">
              <button onClick={resetMatch} className="px-3 py-1.5 rounded text-white text-xs font-bold" style={{ backgroundColor: BAD }}>
                {t("yes_erase")}
              </button>
              <button onClick={() => setConfirmReset(false)} className="px-3 py-1.5 rounded text-xs font-bold border-2" style={{ borderColor: BORDER }}>
                {t("cancel")}
              </button>
            </div>
          </div>
        )}

        {thirteenPrompt && (
          <div className="mb-4 p-3 rounded-md border-2 text-sm" style={{ borderColor: PINE, backgroundColor: "#dfe6df" }}>
            <div className="font-semibold mb-2">{t("thirteen_prompt", { t1: thirteenPrompt.team1, t2: thirteenPrompt.team2 })}</div>
            <div className="flex gap-2">
              <button onClick={finalizeMatch} className="px-3 py-1.5 rounded text-white text-xs font-bold" style={{ backgroundColor: PINE }}>
                {t("yes_end_match")}
              </button>
              <button onClick={() => setThirteenPrompt(null)} className="px-3 py-1.5 rounded text-xs font-bold border-2" style={{ borderColor: BORDER }}>
                {t("not_yet")}
              </button>
            </div>
          </div>
        )}

        {confirmEndMatch && (
          <div className="mb-4 p-3 rounded-md border-2 text-sm" style={{ borderColor: PINE, backgroundColor: "#dfe6df" }}>
            <div className="font-semibold mb-2">{t("confirm_end_match_title")}</div>
            <div className="flex gap-2">
              <button onClick={finalizeMatch} className="px-3 py-1.5 rounded text-white text-xs font-bold" style={{ backgroundColor: PINE }}>
                {t("yes_end")}
              </button>
              <button onClick={() => setConfirmEndMatch(false)} className="px-3 py-1.5 rounded text-xs font-bold border-2" style={{ borderColor: BORDER }}>
                {t("cancel")}
              </button>
            </div>
          </div>
        )}

        {nav.matchTab === "log" && (
          <LogScreen
            match={match}
            geimState={geimState}
            updateGeim={updateGeim}
            throws={throws}
            teamPlayers={teamPlayers}
            team1Name={team1Name}
            team2Name={team2Name}
            selTeam={selTeam}
            setSelTeam={setSelTeam}
            selPlayer={selPlayer}
            setSelPlayer={setSelPlayer}
            selType={selType}
            setSelType={setSelType}
            selTirAuBut={selTirAuBut}
            setSelTirAuBut={setSelTirAuBut}
            logThrow={logThrow}
            undoLast={undoLast}
            deleteThrow={deleteThrow}
            endGeimOpen={endGeimOpen}
            openEndGeim={openEndGeim}
            setEndGeimOpen={setEndGeimOpen}
            endGeimScores={endGeimScores}
            setEndGeimScores={setEndGeimScores}
            confirmEndGeim={confirmEndGeim}
            setConfirmEndMatch={setConfirmEndMatch}
            onBack={() => dispatchNav({ type: "BACK" })}
          />
        )}

        {nav.matchTab === "stats" && <StatsPanel match={match} throws={throws} gameScores={gameScores} />}

        {nav.matchTab === "history" && <HistoryPanel history={history} onShare={shareRecord} onDelete={deleteHistoryRecord} onImportMatch={importMatchRecord} />}
      </div>

      <Footer />

      <div className="fixed bottom-0 left-0 right-0 border-t-2 bg-white" style={{ borderColor: BORDER }}>
        <div className="max-w-md mx-auto grid grid-cols-3">
          <button onClick={() => dispatchNav({ type: "SET_TAB", mode: "match", tab: "log" })} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: nav.matchTab === "log" ? PINE : "#8a8375" }}>
            <ClipboardList size={18} />
            {t("tab_log")}
          </button>
          <button onClick={() => dispatchNav({ type: "SET_TAB", mode: "match", tab: "stats" })} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: nav.matchTab === "stats" ? PINE : "#8a8375" }}>
            <BarChart3 size={18} />
            {t("tab_stats")}
          </button>
          <button onClick={() => dispatchNav({ type: "SET_TAB", mode: "match", tab: "history" })} className="flex flex-col items-center gap-0.5 py-2.5 text-xs font-bold" style={{ color: nav.matchTab === "history" ? PINE : "#8a8375" }}>
            <History size={18} />
            {t("tab_history")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <LangProvider>
      <AppInner />
    </LangProvider>
  );
}
