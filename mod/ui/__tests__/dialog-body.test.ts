import { describe, expect, test } from "bun:test";

import { bodyRowInRange } from "../dialog-body";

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
