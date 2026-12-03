// Определение теста на тир FIPJP (tir de précision, редакция 2020).
// Схемы — данные, не картинки (§6.5 ТЗ). Координаты в см от центра круга (0,0), ось y вверх, стрелок внизу.

export const TIR_TEST_ID = "tir";
export const TIR_RULES = "fipjp-2020";
export const TIR_MAX_POINTS = 100;
export const TIR_THROW_COUNT = 20;
export const TIR_DISTANCES = [6, 7, 8, 9];

export const TIR_EXERCISES = [
  {
    atelier: 1,
    labelKey: "test_ex1",
    objects: [{ kind: "ball", role: "target", xCm: 0, yCm: 0 }],
  },
  {
    atelier: 2,
    labelKey: "test_ex2",
    objects: [
      { kind: "ball", role: "target", xCm: 0, yCm: 0 },
      { kind: "cochonnet", role: "obstacle", xCm: 0, yCm: -15.2 }, // зазор 10см между краями (7.4/2 + 3/2 + 10 = 15.2)
    ],
  },
  {
    atelier: 3,
    labelKey: "test_ex3",
    // Временное расположение до сверки с рис.3: ряд поперёк, цель посередине, зазоры 3см (7.4+3=10.4 между центрами)
    objects: [
      { kind: "ball", role: "obstacle", xCm: -10.4, yCm: 0 },
      { kind: "ball", role: "target", xCm: 0, yCm: 0 },
      { kind: "ball", role: "obstacle", xCm: 10.4, yCm: 0 },
    ],
  },
  {
    atelier: 4,
    labelKey: "test_ex4",
    objects: [
      { kind: "ball", role: "target", xCm: 0, yCm: 0 },
      { kind: "ball", role: "obstacle", xCm: 0, yCm: -17.4 }, // зазор 10см (7.4/2+7.4/2+10)
    ],
  },
  {
    atelier: 5,
    labelKey: "test_ex5",
    objects: [{ kind: "cochonnet", role: "target", xCm: 0, yCm: -30 }],
  },
];

export function getTirExercise(atelier) {
  return TIR_EXERCISES.find((e) => e.atelier === Number(atelier)) || TIR_EXERCISES[0];
}

export function allowedTestPoints(atelier) {
  return Number(atelier) === 5 ? [5, 3, 0] : [5, 3, 1, 0];
}
