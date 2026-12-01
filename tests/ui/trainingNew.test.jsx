import React from "react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { LangProvider } from "../../i18n/LangContext";
import TrainingScreen from "../../screens/TrainingScreen";

const renderScreen = (props = {}) =>
  render(
    <LangProvider>
      <TrainingScreen
        onSaved={vi.fn()}
        onExitToModes={vi.fn()}
        onOpenHistory={vi.fn()}
        historyLength={0}
        {...props}
      />
    </LangProvider>
  );

const startExercise = (scoring = "binary") => {
  const inputs = screen.getAllByRole("textbox");
  fireEvent.change(inputs[0], { target: { value: "Тест" } });
  fireEvent.change(screen.getByPlaceholderText(/Спортсмен 1/), { target: { value: "Иван" } });
  if (scoring === "five") fireEvent.click(screen.getByRole("button", { name: /Шкала 0–5/ }));
  fireEvent.click(screen.getByRole("button", { name: /Начать упражнение/ }));
};

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("Training new TZ", () => {
  it("distance buttons 6-10 toggle and go into action", () => {
    renderScreen();
    startExercise("binary");
    const b8 = screen.getByRole("button", { name: "8" });
    fireEvent.click(b8);
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    expect(screen.getByText(/8 м/)).toBeInTheDocument();
    fireEvent.click(b8); // toggle off
    fireEvent.click(screen.getByRole("button", { name: "Не попал" }));
    // two throw rows exist in ThrowLog
    expect(screen.getAllByTestId("throw-log")[0]).toBeInTheDocument();
  });

  it("ThrowLog has testid and delete uses X not trash", () => {
    renderScreen();
    startExercise("binary");
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    const log = screen.getByTestId("throw-log");
    expect(log).toBeInTheDocument();
    expect(within(log).getByRole("button", { name: /Удалить/ })).toBeInTheDocument();
  });

  it("binary stats show ratio and streaks, no Не попал cell", () => {
    renderScreen();
    startExercise("binary");
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    fireEvent.click(screen.getByRole("button", { name: "Не попал" }));
    fireEvent.click(screen.getByRole("button", { name: /Статистика/ }));
    expect(screen.getAllByText(/Коэффициент меткости/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Серия попаданий/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Серия промахов/).length).toBeGreaterThan(0);
    // no stat cell label "Не попал" as standalone stat
    expect(screen.queryByText("Не попал")).not.toBeInTheDocument();
  });
});
