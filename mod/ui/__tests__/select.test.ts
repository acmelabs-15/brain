import { describe, expect, test } from "bun:test";

import { labelCells } from "../label";
import { Select, itemAfter } from "../select";
import { elements, goldenPart, goldenRows, rowsOf } from "./stand-in";

// SPEC-010 R15.6, R15.8 and RES-303, "Select". The golden states are the Directory dialog of the
// frozen prototype, with its second item chosen. A dialog starts its content in column 3: the
// panel edge and 2 cells. An item is as wide as the content of its dialog.

const DIRECTORY_ITEMS = [
  { title: "Open in Finder", description: "Shows the directory in a new Finder window." },
  { title: "Open in Cursor", description: "Opens the directory as a project in Cursor." },
  { title: "Copy path", description: "Puts the full path of the directory on the clipboard." },
];

describe("the single form of a select (R15.8)", () => {
  test("in a form with blank rows, the items draw the cells of the golden state: the chosen item pink, each other item in an outline #464a54", () => {
    // 210 by 60 in fullscreen rendering: the three items in rows 5 to 16, 198 cells wide.
    const golden = goldenRows("main-full-210x60-24-directory-down-cursor", "band");
    const rows = rowsOf(
      Select({ form: "single", items: DIRECTORY_ITEMS, chosen: 1, width: 198 }, elements),
    );
    expect(rows).toHaveLength(12);
    expect(rows).toEqual(goldenPart(golden, { row: 5, column: 3 }, rows));
  });

  test("in the one-row form, without blank rows, the items draw the cells of the golden state", () => {
    // 160 by 44 in fullscreen rendering: the band has 15 rows, so each item is one row.
    const golden = goldenRows("main-full-160x44-24-directory-down-cursor", "band");
    const rows = rowsOf(
      Select(
        { form: "single", items: DIRECTORY_ITEMS, chosen: 1, width: 148, oneRow: true },
        elements,
      ),
    );
    expect(rows).toHaveLength(3);
    expect(rows).toEqual(goldenPart(golden, { row: 3, column: 3 }, rows));
  });

  test("an item has a title row and a description row, each only where it has text", () => {
    const rows = rowsOf(
      Select(
        {
          form: "single",
          items: [{ title: "Only a title" }, { description: "Only a description." }],
          chosen: 0,
          width: 30,
        },
        elements,
      ),
    );
    const texts = rows.map((row) =>
      row
        .filter((cell) => cell.char >= " " && cell.char <= "~")
        .map((cell) => cell.char)
        .join("")
        .trim(),
    );
    expect(texts).toEqual(["", "Only a title", "", "", "Only a description.", ""]);
    expect(rows.map((row) => row.length)).toEqual([30, 30, 30, 30, 30, 30]);
  });

  test("with a label, the label row lies right above the items", () => {
    const rows = rowsOf(
      Select(
        { form: "single", label: "Open with", items: DIRECTORY_ITEMS, chosen: 0, width: 60 },
        elements,
      ),
    );
    expect(rows).toHaveLength(13);
    expect(rows[0]).toEqual(labelCells("Open with"));
  });
});

describe("Up and Down on a select (R15.6)", () => {
  test("Down goes to the next item and stops at the last one", () => {
    expect(itemAfter(0, 3, "down")).toBe(1);
    expect(itemAfter(2, 3, "down")).toBe(2);
  });

  test("Up goes to the item before and stops at the first one", () => {
    expect(itemAfter(2, 3, "up")).toBe(1);
    expect(itemAfter(0, 3, "up")).toBe(0);
  });
});
