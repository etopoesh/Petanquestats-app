import { describe, it, expect, beforeEach } from "vitest";
import { buildShareText } from "../../services/share.js";

describe("share baseline", () => {
  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("petanque_lang", "ru");
  });

  it("buildShareText includes teams, score and player stats", () => {
    const record = {
      event: "Турнир",
      format: "triplet",
      team1Name: "A",
      team2Name: "B",
      team1Players: ["P1"],
      team2Players: ["P2"],
      finalTeam1Score: 13,
      finalTeam2Score: 7,
      throws: [
        { player: "P1", type: "point", result: "success" },
        { player: "P2", type: "tir", result: "miss", tirAuBut: false },
      ],
    };
    const text = buildShareText(record);
    expect(text).toContain("A");
    expect(text).toContain("B");
    expect(text).toContain("13 : 7");
    expect(text).toContain("P1");
    expect(text).toContain("P2");
  });
});
