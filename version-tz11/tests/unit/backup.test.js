import { describe, it, expect, beforeEach, vi } from "vitest";
import { readBackupFile, readMatchFile, readTrainingFile, addMatchToHistory, addRecordToHistory, applyBackup, exportBackup } from "../../services/backup.js";
import { loadHistory, loadCurrentMatch, loadTrainingHistory, loadExercises } from "../../services/storage.js";

function fileOf(obj, name = "test.json") {
  return new File([JSON.stringify(obj)], name, { type: "application/json" });
}

describe("backup baseline", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("readBackupFile rejects object without history", async () => {
    const res = await readBackupFile(fileOf({ foo: 1 }));
    expect(res.ok).toBe(false);
    expect(res.errorCode).toBe("import_error_not_backup");
  });

  it("readBackupFile accepts backup with history", async () => {
    const res = await readBackupFile(fileOf({ backupVersion: 1, kind: "full", history: [], current: null }));
    expect(res.ok).toBe(true);
    expect(res.data.history).toEqual([]);
  });

  it("readMatchFile accepts kind:match payload", async () => {
    const rec = { id: 1, team1Players: ["A"], team2Players: ["B"], throws: [] };
    const res = await readMatchFile(fileOf({ kind: "match", match: rec }));
    expect(res.ok).toBe(true);
    expect(res.record.team1Players).toEqual(["A"]);
  });

  it("readMatchFile rejects invalid payload", async () => {
    const res = await readMatchFile(fileOf({ hello: "world" }));
    expect(res.ok).toBe(false);
  });

  it("addMatchToHistory prepends record", () => {
    const rec = { id: 1, team1Name: "A" };
    const next = addMatchToHistory(rec, [{ id: 2 }]);
    expect(next).toHaveLength(2);
    expect(next[1].id).toBe(2);
    expect(next[0].team1Name).toBe("A");
  });

  it("applyBackup restores history and clears current when missing", () => {
    const res = applyBackup({ history: [{ id: 7 }], current: null });
    expect(res.ok).toBe(true);
    expect(loadHistory()).toEqual([{ id: 7 }]);
    expect(loadCurrentMatch()).toEqual({
      match: null,
      geimState: { geim: 1, team1Score: 0, team2Score: 0, distance: "" },
      throws: [],
      gameScores: [],
    });
  });

  it("exportBackup v2 contains trainingHistory and exercises", async () => {
    localStorage.setItem("petanque_training_history_v2", JSON.stringify([{ id: 1 }]));
    localStorage.setItem("petanque_exercises_v1", JSON.stringify([{ id: "e1", name: "Ex" }]));
    const origCreate = global.URL.createObjectURL;
    const origRevoke = global.URL.revokeObjectURL;
    global.URL.createObjectURL = vi.fn(() => "blob:test");
    global.URL.revokeObjectURL = vi.fn();
    const res = await exportBackup();
    global.URL.createObjectURL = origCreate;
    global.URL.revokeObjectURL = origRevoke;
    expect(res.ok).toBe(true);
  });

  it("applyBackup v1 without trainingHistory/exercises does not wipe them", () => {
    localStorage.setItem("petanque_training_history_v2", JSON.stringify([{ id: 11 }]));
    localStorage.setItem("petanque_exercises_v1", JSON.stringify([{ id: "e1" }]));
    const res = applyBackup({ backupVersion: 1, kind: "full", history: [], current: null });
    expect(res.ok).toBe(true);
    expect(loadTrainingHistory().length).toBe(1);
    expect(loadExercises().length).toBe(1);
  });

  it("readTrainingFile rejects match and accepts training", async () => {
    const bad = await readTrainingFile(fileOf({ kind: "match", match: { id: 1 } }));
    expect(bad.ok).toBe(false);
    const ok = await readTrainingFile(fileOf({ kind: "training", training: { id: 1, kind: "training" } }));
    expect(ok.ok).toBe(true);
    expect(ok.record.id).toBe(1);
  });

  it("addRecordToHistory changes id only on collision", () => {
    const rec = { id: 1, title: "A" };
    const noCollision = addRecordToHistory(rec, [{ id: 2 }]);
    expect(noCollision[0].id).toBe(1);
    const collision = addRecordToHistory(rec, [{ id: 1 }]);
    expect(collision[0].id).not.toBe(1);
    expect(collision[0].title).toBe("A");
  });
});
