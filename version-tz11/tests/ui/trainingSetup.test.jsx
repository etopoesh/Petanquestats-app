import React from "react";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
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

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  localStorage.clear();
});

describe("Настройка тренировки (§3.2, §7.4)", () => {
  it("«Начать упражнение» неактивна без названия", () => {
    renderScreen();
    const btn = screen.getByRole("button", { name: /Начать упражнение/ });
    expect(btn).toBeDisabled();
  });

  it("после ввода названия кнопка активна", () => {
    renderScreen();
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "Тест меткости" } });
    const btn = screen.getByRole("button", { name: /Начать упражнение/ });
    expect(btn).not.toBeDisabled();
  });

  it("в поле спортсмена можно ввести имя с пробелом (§1.6, §11.2)", () => {
    renderScreen();
    const input = screen.getByPlaceholderText(/Спортсмен 1/);
    fireEvent.change(input, { target: { value: "Иван Петров" } });
    expect(input.value).toBe("Иван Петров");
  });

  it("добавление и удаление спортсмена", () => {
    renderScreen();
    fireEvent.click(screen.getByRole("button", { name: /Добавить спортсмена/ }));
    expect(screen.getAllByPlaceholderText(/Спортсмен/)).toHaveLength(2);
    fireEvent.click(screen.getAllByRole("button", { name: /Удалить/ })[0]);
    expect(screen.getAllByPlaceholderText(/Спортсмен/)).toHaveLength(1);
  });

  it("переключение системы оценки меняет подписи (§3.3)", () => {
    renderScreen();
    const inputs = screen.getAllByRole("textbox");
    fireEvent.change(inputs[0], { target: { value: "Тест" } });
    fireEvent.change(screen.getByPlaceholderText(/Спортсмен 1/), { target: { value: "Спортсмен" } });
    fireEvent.click(screen.getByRole("button", { name: /Шкала 0–5/ }));
    fireEvent.click(screen.getByRole("button", { name: /Начать упражнение/ }));
    expect(screen.getByRole("button", { name: "0" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5" })).toBeInTheDocument();
  });
});
