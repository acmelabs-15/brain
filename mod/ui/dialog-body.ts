// The first body row of a dialog (SPEC-010 R15.5, R15.8; DEC-209). In the band in fullscreen
// rendering, a dialog that does not fit the band has a header and a footer that do not move, and
// a body between them that shows a part of the rows of its controls. The first body row is the
// first of these rows that the body shows, counted from 0 in the rows of all controls.
//
// This file holds the rules of that row as plain functions. A key, a wheel tick and a draw use
// the same functions (R16.8). `dialogLayout` of `dialog.ts` gives the `DialogBody` of a dialog.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** The rows of the body of a dialog, as the rules of the first body row need them. */
export type DialogBody = {
  /** The rows of all controls of the dialog. */
  readonly rows: number;
  /** The rows of the controls that the body shows. With each row shown, the body does not scroll. */
  readonly shown: number;
  /**
   * The rows of the control or the item that a key shows whole: the control with the focus, the
   * item at the cursor of a multi select, or the chosen item of a single select. EFFORT and FAST
   * MODE side by side are in the same rows, and the label of a select counts with its first
   * item. Absent for a dialog with no such control or item, and for a body that does not scroll.
   */
  readonly focus?: { readonly first: number; readonly rows: number };
};

/**
 * The first body row inside the rows that the body can show: not before row 0, and not after
 * the row that shows the last rows of the controls. A draw keeps the row there for a band whose
 * `maxRows` changed.
 */
export function bodyRowInRange(body: DialogBody, bodyRow: number): number {
  return Math.min(Math.max(bodyRow, 0), Math.max(0, body.rows - body.shown));
}

/**
 * The first body row after a key (Up, Down, Left, Right or Space), for the body of the dialog
 * as the key left it. The body moves only when the control or the item of the key does not show
 * whole, and then by the fewest rows that show it whole.
 */
export function bodyRowAfterKey(body: DialogBody, bodyRow: number): number {
  const { focus, shown } = body;
  if (focus === undefined) {
    return bodyRowInRange(body, bodyRow);
  }
  // Not after the first row of the focus, and not before the row that shows its last row.
  const first = Math.min(focus.first, Math.max(bodyRow, focus.first + focus.rows - shown));
  return bodyRowInRange(body, first);
}

/** The rows that one wheel tick moves the body (agent's choice 122). */
const WHEEL_ROWS = 2;

/**
 * The first body row after a wheel tick: `WHEEL_ROWS` rows up or down, inside the rows that the
 * body can show. `by` is the field of the `ui.scroll` event, negative toward the top. One event
 * is one tick, and only the sign of `by` counts, also when Claude Code sums more ticks into it.
 */
export function bodyRowAfterWheel(body: DialogBody, bodyRow: number, by: number): number {
  return bodyRowInRange(body, bodyRow + WHEEL_ROWS * Math.sign(by));
}
