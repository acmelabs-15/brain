// The label of a control (SPEC-010 R15.8; RES-303, "Labels"): all capitals, as small capitals in
// dim gray on the panel, with or without the focus. A label row lies right above its control.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { DIM_GRAY, PANEL_FILL, rowTree } from "./cells";
import type { Elements, UiCell } from "./cells";
import { BLANK, LABEL_LETTERS, letterGlyph } from "./glyphs";

export type LabelProps = {
  /** The name of the control, in any case: "Fast mode" draws FAST MODE. */
  readonly text: string;
};

/** The cells of a label. A character that has no small capital, such as a space, is a blank cell. */
export function labelCells(text: string): UiCell[] {
  return [...text.toUpperCase()].map((character) => ({
    char: letterGlyph(LABEL_LETTERS, character) ?? BLANK,
    fg: DIM_GRAY,
    bg: PANEL_FILL,
  }));
}

/** The label of a control as a row of the tree. */
export function Label<Tree>(props: LabelProps, elements: Elements<Tree>): Tree {
  return rowTree(labelCells(props.text), elements);
}
