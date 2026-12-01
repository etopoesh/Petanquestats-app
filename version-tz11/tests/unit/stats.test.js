import { describe, it, expect } from "vitest";
import { pct, calcPlayerStats, sumStats, zoneFor, calcDistanceZones, startScoreFor } from "../../utils/stats.js";

describe("stats baseline", () => {
  it("pct returns dash for zero denominator", () => {
    expect(pct(1, 0)).toBe("—");
    expect(pct(0, 0)).toBe("—");
  });

  it("pct rounds percent", () => {
    expect(pct(1, 2)).toBe("50%");
    expect(pct(1, 3)).toBe("33%");
  });

  it("tir au but does not count in tir %", () => {
    const throws = [
      { player: "A", type: "tir", result: "hit", tirAuBut: true },
      { player: "A", type: "tir", result: "miss", tirAuBut: false },
      { player: "A", type: "tir", result: "hit", tirAuBut: false },
    ];
    const s = calcPlayerStats(throws, "A");
    expect(s.tirTotal).toBe(2);
    expect(s.tirSuccess).toBe(1);
    expect(s.tirAuButTotal).toBe(1);
    expect(s.tirAuButSuccess).toBe(1);
  });

  it("carreau counts as tir success", () => {
    const throws = [
      { player: "A", type: "tir", result: "carreau", tirAuBut: false },
      { player: "A", type: "tir", result: "miss", tirAuBut: false },
    ];
    const s = calcPlayerStats(throws, "A");
    expect(s.tirTotal).toBe(2);
    expect(s.tirSuccess).toBe(1);
    expect(s.carreau).toBe(1);
  });

  it("firstPoint is counted", () => {
    const throws = [
      { player: "A", type: "point", result: "success", firstPoint: true },
      { player: "A", type: "point", result: "fail", firstPoint: false },
    ];
    const s = calcPlayerStats(throws, "A");
    expect(s.firstPointTotal).toBe(1);
    expect(s.firstPointSuccess).toBe(1);
  });

  it("zoneFor handles stage boundaries 7 and 10 (§12.3)", () => {
    expect(zoneFor(6.9)?.key).toBe("start");
    expect(zoneFor(7)?.key).toBe("middle");
    expect(zoneFor(9.9)?.key).toBe("middle");
    expect(zoneFor(10)?.key).toBe("finish");
    expect(zoneFor("7,0")?.key).toBe("middle");
  });

  it("startScoreFor returns previous geim score", () => {
    const scores = [
      { geim: 1, team1Score: 2, team2Score: 0 },
      { geim: 2, team1Score: 2, team2Score: 1 },
    ];
    expect(startScoreFor(1, scores)).toEqual({ team1: 0, team2: 0 });
    expect(startScoreFor(2, scores)).toEqual({ team1: 2, team2: 0 });
    expect(startScoreFor(3, scores)).toEqual({ team1: 2, team2: 1 });
  });

  it("sumStats sums fields", () => {
    const a = calcPlayerStats([{ player: "A", type: "point", result: "success" }], "A");
    const b = calcPlayerStats([{ player: "B", type: "tir", result: "miss" }], "B");
    const sum = sumStats([a, b]);
    expect(sum.pointTotal).toBe(1);
    expect(sum.pointSuccess).toBe(1);
    expect(sum.tirTotal).toBe(1);
    expect(sum.tirSuccess).toBe(0);
  });
});
