import { describe, it, expect } from "vitest";
import { initialNavState, navReducer, NAV, currentScreen } from "../../utils/nav.js";

describe("nav reducer", () => {
  it("modePick → matchSetup → matchLive → history(matches) → back → matchLive", () => {
    let s = initialNavState();
    s = navReducer(s, { type: "PUSH", screen: NAV.matchSetup });
    expect(currentScreen(s)).toEqual(NAV.matchSetup);
    s = navReducer(s, { type: "REPLACE", screen: NAV.matchLive });
    expect(currentScreen(s)).toEqual(NAV.matchLive);
    s = navReducer(s, { type: "PUSH", screen: NAV.history("matches") });
    expect(currentScreen(s)).toEqual({ name: "history", kind: "matches" });
    s = navReducer(s, { type: "BACK" });
    expect(currentScreen(s)).toEqual(NAV.matchLive);
  });

  it("trainLive → history(trainings) → back → trainLive (regression #4)", () => {
    let s = initialNavState();
    s = navReducer(s, { type: "PUSH", screen: NAV.trainSetup });
    s = navReducer(s, { type: "REPLACE", screen: NAV.trainLive });
    s = navReducer(s, { type: "PUSH", screen: NAV.history("trainings") });
    expect(currentScreen(s)).toEqual({ name: "history", kind: "trainings" });
    s = navReducer(s, { type: "BACK" });
    expect(currentScreen(s)).toEqual(NAV.trainLive);
  });

  it("matchLive → back → modePick does not clear state", () => {
    let s = initialNavState();
    s = navReducer(s, { type: "PUSH", screen: NAV.matchSetup });
    s = navReducer(s, { type: "REPLACE", screen: NAV.matchLive });
    s = navReducer(s, { type: "BACK" });
    expect(currentScreen(s)).toEqual(NAV.modePick);
    expect(s.stack).toHaveLength(1);
  });

  it("back on modePick signals exit", () => {
    let s = initialNavState();
    s = navReducer(s, { type: "BACK" });
    expect(s.exitRequested).toBe(true);
  });

  it("live tab stats/history back returns to log/train tab", () => {
    let s = initialNavState();
    s = navReducer(s, { type: "PUSH", screen: NAV.matchLive });
    s = navReducer(s, { type: "SET_TAB", mode: "match", tab: "stats" });
    expect(s.matchTab).toBe("stats");
    s = navReducer(s, { type: "BACK" });
    expect(currentScreen(s)).toEqual(NAV.matchLive);
    expect(s.matchTab).toBe("log");
  });
});
