// Чистый reducer навигации (без React). Источник правил: docs/SPEC.md §2.

export const NAV = {
  modePick: { name: "modePick" },
  matchSetup: { name: "matchSetup" },
  matchLive: { name: "matchLive" },
  trainSetup: { name: "trainSetup" },
  trainLive: { name: "trainLive" },
  testList: { name: "testList" },
  testSetup: { name: "testSetup" },
  testLive: { name: "testLive" },
  testResult: { name: "testResult" },
  history: (kind) => ({ name: "history", kind }),
};

export function initialNavState() {
  return {
    stack: [NAV.modePick],
    matchTab: "log", // log | stats | history
    trainTab: "train", // train | stats | history
    exitRequested: false,
  };
}

export function currentScreen(state) {
  return state.stack[state.stack.length - 1];
}

function sameScreen(a, b) {
  if (!a || !b) return false;
  if (a.name !== b.name) return false;
  if (a.name === "history") return a.kind === b.kind;
  return true;
}

export function navReducer(state, action) {
  switch (action.type) {
    case "PUSH": {
      const screen = action.screen;
      if (sameScreen(currentScreen(state), screen)) return state;
      return { ...state, exitRequested: false, stack: [...state.stack, screen] };
    }
    case "REPLACE": {
      const screen = action.screen;
      const stack = state.stack.slice(0, -1);
      stack.push(screen);
      return { ...state, exitRequested: false, stack };
    }
    case "BACK": {
      const cur = currentScreen(state);
      if (cur.name === "modePick") {
        return { ...state, exitRequested: true };
      }
      // Live modes: nested tabs (stats/history) return to primary tab first
      if (cur.name === "matchLive" && state.matchTab !== "log") {
        return { ...state, exitRequested: false, matchTab: "log" };
      }
      if (cur.name === "trainLive" && state.trainTab !== "train") {
        return { ...state, exitRequested: false, trainTab: "train" };
      }
      // From live modes primary tab back goes to modePick (state preserved outside)
      if (cur.name === "matchLive" || cur.name === "trainLive" || cur.name === "testLive") {
        return {
          ...state,
          exitRequested: false,
          stack: [NAV.modePick],
          matchTab: cur.name === "matchLive" ? "log" : state.matchTab,
          trainTab: cur.name === "trainLive" ? "train" : state.trainTab,
        };
      }
      // From setup or pushed history screen - pop one
      if (state.stack.length > 1) {
        return { ...state, exitRequested: false, stack: state.stack.slice(0, -1) };
      }
      return { ...state, exitRequested: false, stack: [NAV.modePick] };
    }
    case "SET_TAB": {
      if (action.mode === "match") return { ...state, matchTab: action.tab };
      if (action.mode === "train") return { ...state, trainTab: action.tab };
      return state;
    }
    case "RESET_TO": {
      return { ...state, exitRequested: false, stack: [action.screen || NAV.modePick] };
    }
    default:
      return state;
  }
}
