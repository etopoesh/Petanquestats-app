import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";
import { translations, translate } from "../../i18n/dictionary.js";

describe("i18n rules", () => {
  it("no duplicate keys inside each language block", () => {
    const dictPath = resolve(process.cwd(), "i18n", "dictionary.js");
    const text = readFileSync(dictPath, "utf-8");
    for (const lang of ["ru", "fr", "en"]) {
      // Extract the lang block roughly: from `  ru: {` to the matching `  },` at same level before next lang/end
      const start = text.indexOf(`  ${lang}: {`);
      expect(start).toBeGreaterThan(-1);
      // Find end of this block by scanning for `  },` followed by next lang or `};`
      const rest = text.slice(start);
      const nextLang = lang === "ru" ? "\n  fr: {" : lang === "fr" ? "\n  en: {" : "\n};";
      const end = rest.indexOf(nextLang);
      const block = end > -1 ? rest.slice(0, end) : rest;
      const keyRe = /^\s{4}([a-zA-Z0-9_]+)\s*:/gm;
      const keys = [];
      let m;
      while ((m = keyRe.exec(block))) keys.push(m[1]);
      const seen = new Set();
      const dups = [];
      for (const k of keys) {
        if (seen.has(k)) dups.push(k);
        seen.add(k);
      }
      expect(dups, `duplicates in ${lang}`).toEqual([]);
    }
  });

  it("key sets ru/fr/en are identical", () => {
    const ru = new Set(Object.keys(translations.ru));
    const fr = new Set(Object.keys(translations.fr));
    const en = new Set(Object.keys(translations.en));
    expect(Array.from(ru).sort()).toEqual(Array.from(fr).sort());
    expect(Array.from(ru).sort()).toEqual(Array.from(en).sort());
  });

  it("translate substitutes {n} and {team}", () => {
    expect(translate("ru", "player_placeholder", { n: 2 })).toContain("2");
    expect(translate("ru", "players_of", { team: "X" })).toContain("X");
  });
});
