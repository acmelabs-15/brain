// The stand-in for the elements of the mods API, and the cells of the golden states of the focus
// reference, for the tests of `mod/ui` at seam 2 (SPEC-010 Testing Strategy, R15.11). This file
// is a helper, not a test file.
import { loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type { FocusCell, FocusSite } from "../../../scripts/statusline/golden/focus-file";
import type { Elements } from "../cells";

/** An element of a tree, as the stand-in for `Box` and `Text` builds it. */
export type Node = { readonly type: string; readonly props: Record<string, unknown> };

export const elements: Elements<Node> = {
  Box: (props) => ({ type: "Box", props }),
  Text: (props) => ({ type: "Text", props }),
};

function textCells(text: Node): FocusCell[] {
  const { color, backgroundColor, children } = text.props;
  if (text.type !== "Text" || typeof children !== "string") {
    throw new Error(`a row holds an element that is no Text with a text: ${text.type}`);
  }
  return [...children].map((char) => ({
    char,
    ...(typeof color === "string" ? { fg: color } : {}),
    ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
  }));
}

/** The cells that a row of a tree draws: one cell for each character of each `Text`. */
export function cellsOf(row: Node): FocusCell[] {
  const { flexDirection, children } = row.props;
  if (row.type !== "Box" || flexDirection !== "row" || !Array.isArray(children)) {
    throw new Error(`the tree is no row Box: ${row.type}`);
  }
  return children.flatMap((child: Node) => textCells(child));
}

/**
 * The runs of neighbour cells with one text color in the rows of a golden state at a site, in
 * the order of the screen. The labels and the hint rows are the only cells of their color in the
 * states that these tests read, so each run is the cells of one label or of one hint row.
 */
export function goldenRuns(id: string, site: FocusSite, color: string): FocusCell[][] {
  const block = loadFocusState(id).blocks.find((entry) => entry.site === site);
  if (block === undefined) {
    throw new Error(`${id} has no rows at the site ${site}`);
  }
  const runs: FocusCell[][] = [];
  for (const row of block.rows) {
    let run: FocusCell[] = [];
    for (const cell of row) {
      if (cell?.fg === color) {
        run.push(cell);
      } else if (run.length > 0) {
        runs.push(run);
        run = [];
      }
    }
    if (run.length > 0) {
      runs.push(run);
    }
  }
  return runs;
}
