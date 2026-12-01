import { describe, it, expect } from "vitest";
import { calcStreaks, calcTrainingPlayerStats, calcTrainingTotals, formatAvg, formatRatio, normalizeTrainingRecord } from "../../utils/trainingStats.js";

describe("trainingStats", () => {
  it("binary hit rate and empty", () => {
    const actions = [{ playerId: "p1", value: 1 }, { playerId: "p1", value: 0 }];
    const s = calcTrainingPlayerStats(actions, "p1", "binary", "ru");
    expect(s.hits).toBe(1);
    expect(s.misses).toBe(1);
    expect(s.hitRate).toBe("50%");
    const empty = calcTrainingPlayerStats([], "p1", "binary", "ru");
    expect(empty.hitRate).toBe("—");
  });

  it("five sum/avg/distribution, 0 is not a hit", () => {
    const actions = [
      { playerId: "p1", value: 0 },
      { playerId: "p1", value: 5 },
      { playerId: "p1", value: 1 },
    ];
    const s = calcTrainingPlayerStats(actions, "p1", "five", "ru");
    expect(s.sum).toBe(6);
    expect(s.avgText).toBe("2,0");
    expect(s.distribution).toEqual([1, 1, 0, 0, 0, 1]);
  });

  it("streaks", () => {
    const actions = [
      { value: 1 }, { value: 1 }, { value: 0 }, { value: 1 }, { value: 1 }, { value: 1 }, { value: 0 }, { value: 0 },
    ];
    const st = calcStreaks(actions, (a) => a.value === 1);
    expect(st.hit).toBe(3);
    expect(st.miss).toBe(2);
  });

  it("ratio formatting", () => {
    expect(formatRatio(3, 2, "ru")).toBe("1,5");
    expect(formatRatio(3, 0, "ru")).toBe("∞");
    expect(formatRatio(0, 0, "ru")).toBe("—");
    expect(formatAvg(2, "en")).toBe("2.0");
  });

  it("normalizeTrainingRecord migrates legacy and is idempotent", () => {
    const legacy = {
      id: 1,
      date: "2026-01-01",
      team1Players: ["A"],
      actions: [{ id: 10, player: "A", score: 3 }],
      description: "Ex",
    };
    const n1 = normalizeTrainingRecord(legacy);
    expect(n1.schemaVersion).toBe(2);
    expect(n1.kind).toBe("training");
    expect(n1.scale).toBe("five");
    expect(n1.players[0].name).toBe("A");
    expect(n1.actions[0].value).toBe(3);
    expect(n1.finalSuccesses).toBeUndefined();
    const n2 = normalizeTrainingRecord(n1);
    expect(n2).toEqual(n1);
  });
});
