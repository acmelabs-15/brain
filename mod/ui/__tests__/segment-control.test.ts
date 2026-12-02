import { describe, expect, test } from "bun:test";

import { SegmentControl, valueAfter } from "../segment-control";
import { elements, goldenPart, goldenRows, rowsOf } from "./stand-in";

// SPEC-010 R15.7, R15.8 and RES-303, "SegmentControl". The golden states are the Model dialog of
// the frozen prototype. A dialog starts its content in column 3: the panel edge and 2 cells.

const MODELS = ["Haiku 5.5", "Sonnet 5.5", "Opus 5.5", "Fable 5.2"];
const EFFORTS = ["low", "medium", "high", "xhigh", "max"];
const ON_OFF = ["on", "off"];

describe("a segment control in a form with blank rows (R15.8)", () => {
  // 210 by 60 in fullscreen rendering: the label MODEL in row 5 and its control in rows 6 to 10;
  // EFFORT and FAST MODE side by side in rows 11 to 16, FAST MODE from column 49.
  const opened = goldenRows("main-full-210x60-06-model-dialog", "band");
  // Haiku is chosen, the focus is on EFFORT at `max`, and FAST MODE is disabled.
  const onHaiku = goldenRows("main-full-210x60-14-down-skips-disabled-fast", "band");

  test("the control with the focus draws the cells of the golden state: its label, the white outline and the pink chip", () => {
    const rows = rowsOf(
      SegmentControl({ label: "Model", values: MODELS, chosen: 2, focused: true }, elements),
    );
    expect(rows).toHaveLength(6);
    expect(rows).toEqual(goldenPart(opened, { row: 5, column: 3 }, rows));
  });

  test.each([
    ["Effort", EFFORTS, 1, 3],
    ["Fast mode", ON_OFF, 1, 49],
  ])(
    "the control %p without the focus draws the cells of the golden state: the outline #464a54",
    (label, values, chosen, column) => {
      const rows = rowsOf(SegmentControl({ label, values, chosen }, elements));
      expect(rows).toEqual(goldenPart(opened, { row: 11, column }, rows));
    },
  );

  test("the first value as the chosen one draws the cells of the golden state: the chip starts at the outline", () => {
    const rows = rowsOf(SegmentControl({ label: "Model", values: MODELS, chosen: 0 }, elements));
    expect(rows).toEqual(goldenPart(onHaiku, { row: 5, column: 3 }, rows));
  });

  test("a disabled control draws the cells of the golden state: the values in #7f848e and the chip #393d46", () => {
    const rows = rowsOf(
      SegmentControl({ label: "Fast mode", values: ON_OFF, chosen: 1, disabled: true }, elements),
    );
    expect(rows).toEqual(goldenPart(onHaiku, { row: 11, column: 49 }, rows));
    const chipTop = rows[2] ?? [];
    const valueRow = rows[3] ?? [];
    expect(chipTop.find((cell) => cell.char === "\u{1010AE}")?.fg).toBe("#393d46");
    expect(new Set(valueRow.filter((cell) => cell.bold === true).map((cell) => cell.fg))).toEqual(
      new Set(["#7f848e"]),
    );
  });
});

describe("a segment control in the one-row form, without blank rows (R15.13)", () => {
  // 160 by 44 in fullscreen rendering: the band has 15 rows, so each control is one row, with its
  // label as text to its left. The label column is 11 cells: "Fast mode" and 2 cells.
  const golden = goldenRows("main-full-160x44-14-down-skips-disabled-fast", "band");

  test.each([
    ["Model", { values: MODELS, chosen: 0 }, 3],
    ["Effort", { values: EFFORTS, chosen: 4, focused: true }, 4],
    ["Fast mode", { values: ON_OFF, chosen: 1, disabled: true }, 5],
  ])("the control %p draws the cells of the golden state", (label, props, row) => {
    const tree = SegmentControl({ label, ...props, oneRow: true, labelWidth: 11 }, elements);
    const rows = rowsOf(tree);
    expect(rows).toHaveLength(1);
    expect(rows).toEqual(goldenPart(golden, { row, column: 3 }, rows));
  });

  test("without `labelWidth` the label column is the label and 2 cells", () => {
    const rows = rowsOf(
      SegmentControl(
        { label: "Fast mode", values: ON_OFF, chosen: 1, disabled: true, oneRow: true },
        elements,
      ),
    );
    expect(rows).toEqual(goldenPart(golden, { row: 5, column: 3 }, rows));
  });
});

describe("Left and Right on a segment control (R15.7)", () => {
  test("Right goes to the next value, and from the last value round to the first", () => {
    expect(valueAfter(1, 5, "right")).toBe(2);
    expect(valueAfter(4, 5, "right")).toBe(0);
  });

  test("Left goes to the value before, and from the first value round to the last", () => {
    expect(valueAfter(2, 4, "left")).toBe(1);
    expect(valueAfter(0, 4, "left")).toBe(3);
  });
});
