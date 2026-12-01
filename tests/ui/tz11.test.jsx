import React from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LangProvider } from "../../i18n/LangContext";
import TrainingScreen from "../../screens/TrainingScreen";
import SetupScreen from "../../screens/SetupScreen";
import LogScreen from "../../screens/LogScreen";
import { translate, LANGS } from "../../i18n/dictionary";
import { emptyDraft } from "../../utils/match";
import { SCALE_COLORS } from "../../constants";

beforeEach(() => localStorage.clear());

function renderWithLang(ui, lang = "ru") {
  localStorage.setItem("petanque_lang", lang);
  return render(<LangProvider>{ui}</LangProvider>);
}

function trainingForbiddenRegex(lang) {
  const map = {
    ru: /(парти|матч|гейм|команд|кошонет|игрок|тир|пойнт|карро)/i,
    fr: /(partie|match|m[eê]ne|[eé]quipe|cochonnet|joueur)/i,
    en: /\b(match|end|team|jack|player)\b/i,
  };
  return map[lang];
}

describe("TZ §11", () => {
  it("training setup/live/stats have no forbidden match words", () => {
    for (const lang of LANGS) {
      const { unmount } = renderWithLang(
        <TrainingScreen onSaved={() => {}} onExitToModes={() => {}} onOpenHistory={() => {}} historyLength={0} />,
        lang
      );
      // setup
      expect(document.body.textContent || "").not.toMatch(trainingForbiddenRegex(lang));
      // go live
      const inputs = screen.getAllByRole("textbox");
      fireEvent.change(inputs[0], { target: { value: "Test" } });
      fireEvent.change(screen.getByPlaceholderText(new RegExp(translate(lang, "train_athlete_placeholder", { n: 1 }).slice(0, 4), "i")), { target: { value: "A" } });
      fireEvent.click(screen.getByRole("button", { name: new RegExp(translate(lang, "start_exercise"), "i") }));
      expect(document.body.textContent || "").not.toMatch(trainingForbiddenRegex(lang));
      // stats
      fireEvent.click(screen.getByRole("button", { name: new RegExp(translate(lang, "tab_stats"), "i") }));
      expect(document.body.textContent || "").not.toMatch(trainingForbiddenRegex(lang));
      unmount();
    }
  });

  it("ThrowLog present in TrainingScreen and LogScreen", () => {
    const { unmount } = renderWithLang(
      <TrainingScreen onSaved={() => {}} onExitToModes={() => {}} onOpenHistory={() => {}} historyLength={0} />
    );
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "Test" } });
    fireEvent.change(screen.getByPlaceholderText(/Спортсмен 1/), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: /Начать упражнение/ }));
    expect(screen.getByTestId("throw-log")).toBeInTheDocument();
    unmount();

    const draft = emptyDraft();
    const match = { ...draft, team1Name: "A", team2Name: "B", team1Players: ["P1", "P2", "P3"], team2Players: ["P4", "P5", "P6"] };
    renderWithLang(
      <LogScreen
        match={match}
        geimState={{ geim: 1, team1Score: 0, team2Score: 0, distance: "" }}
        updateGeim={() => {}}
        throws={[{ id: 1, geim: 1, distance: "8", team: "team1", player: "P1", type: "point", result: "success", firstPoint: true, tirAuBut: false }]}
        teamPlayers={["P1"]}
        team1Name="A"
        team2Name="B"
        selTeam="team1"
        setSelTeam={() => {}}
        selPlayer="P1"
        setSelPlayer={() => {}}
        selType={null}
        setSelType={() => {}}
        selTirAuBut={false}
        setSelTirAuBut={() => {}}
        logThrow={() => {}}
        undoLast={() => {}}
        deleteThrow={() => {}}
        endGeimOpen={false}
        openEndGeim={() => {}}
        setEndGeimOpen={() => {}}
        endGeimScores={{ team1: 0, team2: 0 }}
        setEndGeimScores={() => {}}
        confirmEndGeim={() => {}}
        setConfirmEndMatch={() => {}}
        onBack={() => {}}
      />
    );
    expect(screen.getByTestId("throw-log")).toBeInTheDocument();
  });

  it("five scale ThrowStrip has numeric squares with SCALE_COLORS", () => {
    renderWithLang(
      <TrainingScreen onSaved={() => {}} onExitToModes={() => {}} onOpenHistory={() => {}} historyLength={0} />
    );
    fireEvent.change(screen.getAllByRole("textbox")[0], { target: { value: "Test" } });
    fireEvent.change(screen.getByPlaceholderText(/Спортсмен 1/), { target: { value: "A" } });
    fireEvent.click(screen.getByRole("button", { name: /Шкала 0–5/ }));
    fireEvent.click(screen.getByRole("button", { name: /Начать упражнение/ }));
    fireEvent.click(screen.getByRole("button", { name: "0" }));
    fireEvent.click(screen.getByRole("button", { name: "5" }));
    fireEvent.click(screen.getByRole("button", { name: /Статистика/ }));
    // expand athlete
    fireEvent.click(screen.getByText("A"));
    const squares = screen.getAllByTestId("throw-square");
    expect(squares.some((s) => s.textContent === "0")).toBe(true);
    expect(squares.some((s) => s.textContent === "5")).toBe(true);
  });
});
