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
};

/**
 * The first body row inside the rows that the body can show: not before row 0, and not after
 * the row that shows the last rows of the controls. A draw keeps the row there for a band whose
 * `maxRows` changed.
 */
export function bodyRowInRange(body: DialogBody, bodyRow: number): number {
  return Math.min(Math.max(bodyRow, 0), Math.max(0, body.rows - body.shown));
}
