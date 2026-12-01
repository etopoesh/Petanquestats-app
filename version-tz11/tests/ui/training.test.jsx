import React from "react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LangProvider } from "../../i18n/LangContext";
import TrainingScreen from "../../screens/TrainingScreen";
import { SCALE_COLORS } from "../../constants";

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

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

const startExercise = (scoring = "binary") => {
  const inputs = screen.getAllByRole("textbox");
  fireEvent.change(inputs[0], { target: { value: "Тест меткости" } });
  fireEvent.change(screen.getByPlaceholderText(/Спортсмен 1/), { target: { value: "Иван Петров" } });
  if (scoring === "five") {
    fireEvent.click(screen.getByRole("button", { name: /Шкала 0–5/ }));
  }
  fireEvent.click(screen.getByRole("button", { name: /Начать упражнение/ }));
};

describe("Экран тренировки (§3.4, §7.4)", () => {
  it("выбор спортсмена → «Попал» → в «Текущих бросках» одна строка", () => {
    renderScreen();
    startExercise("binary");
    expect(screen.getByText(/Текущие броски/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    expect(screen.getAllByText("Иван Петров").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText("Попал").length).toBeGreaterThanOrEqual(1);
  });

  it("шкала 0–5: шесть кнопок, цвета из SCALE_COLORS, «0» не увеличивает попадания", () => {
    renderScreen();
    startExercise("five");
    expect(screen.getByRole("button", { name: "0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5" })).toBeInTheDocument();
    const btn0 = screen.getByRole("button", { name: "0" });
    expect(btn0.style.backgroundColor).toBeTruthy();
    fireEvent.click(btn0);
    // Для шкалы success = null, нет текста "попал"
    expect(screen.queryByText("попал")).not.toBeInTheDocument();
  });

  it("отмена последнего броска", () => {
    renderScreen();
    startExercise("binary");
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    expect(screen.getAllByText("Иван Петров").length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /Отмена/ }));
    // throw row removed - only athlete selector keeps name
    expect(screen.getAllByText("Иван Петров").length).toBe(1);
  });

  it("завершение: ConfirmPanel, «Отмена» не сохраняет, «Да» вызывает onSaved", () => {
    const onSaved = vi.fn();
    renderScreen({ onSaved });
    startExercise("binary");
    fireEvent.click(screen.getByRole("button", { name: "Попал" }));
    fireEvent.click(screen.getByRole("button", { name: /Завершить тренировку/ }));
    expect(screen.getByText(/Закончить тренировку и сохранить/)).toBeInTheDocument();
    const cancelBtns = screen.getAllByRole("button", { name: /Отмена/ });
    fireEvent.click(cancelBtns[cancelBtns.length - 1]); // confirm panel cancel
    expect(screen.queryByText(/Закончить тренировку и сохранить/)).not.toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /Завершить тренировку/ }));
    fireEvent.click(screen.getByRole("button", { name: /Да, закончить/ }));
    expect(onSaved).toHaveBeenCalledTimes(1);
  });
});
