import { describe, expect, test } from "bun:test";

import { leftPillIds, pillColors, rightPillIds } from "../pill";

// The expected values come from `~/.claude/statusline.ts` (the order of the pills and
// `LEVEL_LOOKS`), written as the RGB triples of the script, not from the constants of the code.

const hex = (r: number, g: number, b: number): `#${string}` =>
  `#${[r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("")}`;

describe("the order of the pills", () => {
  test("the left group is the directory pill, the repo pill and the model pill", () => {
    expect([...leftPillIds]).toEqual(["directory", "repo", "model"]);
  });

  test("the right group is the context pill, the usage pills and the usage credits pill", () => {
    expect([...rightPillIds]).toEqual([
      "context",
      "usage5h",
      "usage7d",
      "usageSpend",
      "usageCredits",
    ]);
  });
});

describe("the colors of each level are the colors of the script", () => {
  const text = hex(255, 232, 238);
  const table = [
    ["good", hex(255, 107, 128), hex(194, 81, 97)],
    ["warning", hex(196, 136, 28), hex(149, 103, 21)],
    ["critical", hex(201, 52, 63), hex(153, 40, 48)],
  ] as const;

  for (const [level, fill, free] of table) {
    test(`the level ${level}`, () => {
      expect(pillColors[level]).toEqual({ fill, text, progressUsed: text, progressFree: free });
    });
  }
});
