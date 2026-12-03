import { describe, expect, test } from "bun:test";

import { bodyRowAfterKey, bodyRowInRange } from "../dialog-body";

// SPEC-010 R15.5 and R15.8 (DEC-209): the rules of the first body row of a dialog, as plain
// functions. A key, a wheel tick and a draw use them.

describe("the first body row inside the rows that the body can show (R15.5)", () => {
  // The Model dialog has 12 rows of controls. In a band of 15 rows its body shows 6 of them, so
  // the first body row goes from 0 to 6.
  test.each([
    [0, 0],
    [6, 6],
    [7, 6],
    [-1, 0],
  ])("a body that shows 6 of 12 rows keeps the first body row %p as %p", (bodyRow, inRange) => {
    expect(bodyRowInRange({ rows: 12, shown: 6 }, bodyRow)).toBe(inRange);
  });

  test("after a change of `maxRows` the body shows more rows, and the first body row goes back to the last one that fills the body", () => {
    expect(bodyRowInRange({ rows: 12, shown: 10 }, 6)).toBe(2);
  });

  test("a body that shows each row of its controls has the first body row 0", () => {
    expect(bodyRowInRange({ rows: 12, shown: 12 }, 6)).toBe(0);
  });
});

describe("the first body row after a key: the fewest rows that show the control or the item of the key whole (R15.5)", () => {
  // The Model dialog in a band of 15 rows: its body shows 6 of 12 rows. MODEL is the rows 0 to
  // 5, and EFFORT and FAST MODE are the rows 6 to 11.
  test.each([
    ["Down on MODEL moves the body 6 rows, to EFFORT", { first: 6, rows: 6 }, 0, 6],
    ["Up on EFFORT moves the body back to MODEL", { first: 0, rows: 6 }, 6, 0],
    ["a control that shows whole moves no row", { first: 6, rows: 6 }, 6, 6],
    ["a control that the wheel cut at the top shows whole again", { first: 6, rows: 6 }, 4, 6],
  ])("the Model dialog: %s", (_case, focus, bodyRow, after) => {
    expect(bodyRowAfterKey({ rows: 12, shown: 6, focus }, bodyRow)).toBe(after);
  });

  // The Directory dialog in a band of 15 rows: its body shows 6 of 12 rows, and each of its
  // three items is 4 rows.
  test.each([
    ["Down to the item 2 moves the body 2 rows", { first: 4, rows: 4 }, 0, 2],
    ["Down to the item 3 moves the body to its last rows", { first: 8, rows: 4 }, 2, 6],
    ["Up to the item 2 moves the body 2 rows", { first: 4, rows: 4 }, 6, 4],
    ["an item that shows whole moves no row", { first: 4, rows: 4 }, 3, 3],
  ])("the Directory dialog: %s", (_case, focus, bodyRow, after) => {
    expect(bodyRowAfterKey({ rows: 12, shown: 6, focus }, bodyRow)).toBe(after);
  });

  test("a body with no control or item of a key keeps its first body row, inside its range", () => {
    expect(bodyRowAfterKey({ rows: 12, shown: 6 }, 4)).toBe(4);
    expect(bodyRowAfterKey({ rows: 12, shown: 6 }, 9)).toBe(6);
  });
});
