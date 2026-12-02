import { describe, expect, test } from "bun:test";

import type { FocusSite } from "../../../scripts/statusline/golden/focus-file";
import { Hints } from "../hints";
import { cellsOf, elements, goldenRuns } from "./stand-in";

// SPEC-010 R15.4, R15.5 and RES-303, "Hints": a hint is a key in its outline and a word, all in
// `#7f848e`. The golden states have four hint rows: one for each pill in the statusline, and one
// for each dialog on the panel. A hint row is the last run of cells of that color at its site.

function goldenHintRow(id: string, site: FocusSite) {
  return goldenRuns(id, site, "#7f848e").at(-1) ?? [];
}

describe("the hint rows of the pills (R15.4)", () => {
  test("the hint row of the directory pill draws the cells of the golden state", () => {
    const row = Hints({ hints: ["open", "copy", "truncate", "close", "toggle"] }, elements);
    expect(cellsOf(row)).toEqual(
      goldenHintRow("longname-full-210x60-02-focus-directory", "statusline"),
    );
  });

  test("the hint row of the model pill draws the cells of the golden state", () => {
    const row = Hints({ hints: ["open", "fastMode", "close", "toggle"] }, elements);
    expect(cellsOf(row)).toEqual(goldenHintRow("main-full-210x60-04-focus-model", "statusline"));
  });

  test("the listed hints draw in the order of the table, not in the order of the list", () => {
    // The short directory name of this state has no hint `t`.
    const row = Hints({ hints: ["toggle", "close", "copy", "open"] }, elements);
    expect(cellsOf(row)).toEqual(
      goldenHintRow("main-full-210x60-02-focus-directory", "statusline"),
    );
  });
});

describe("the hint rows of the dialogs (R15.5)", () => {
  test("the hint row of the Model dialog draws the cells of the golden state, on the panel", () => {
    const row = Hints(
      { hints: ["move", "change", "apply", "close"], backgroundColor: "#2f3239" },
      elements,
    );
    expect(cellsOf(row)).toEqual(goldenHintRow("main-full-210x60-06-model-dialog", "band"));
  });

  test("the hint row of the Directory dialog draws the cells of the golden state: the low glyphs under an item box", () => {
    const row = Hints(
      { hints: ["move", "apply", "close"], backgroundColor: "#2f3239", low: true },
      elements,
    );
    expect(cellsOf(row)).toEqual(goldenHintRow("main-full-210x60-23-directory-dialog", "band"));
  });
});
