import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

describe("defect guards", () => {
  it("App.jsx does not call undefined setGeimWasVoided", () => {
    const src = readFileSync(resolve(process.cwd(), "App.jsx"), "utf-8");
    expect(src).not.toContain("setGeimWasVoided");
    expect(src).not.toContain("geimWasVoided");
  });
});
