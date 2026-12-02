// The stand-in for the elements of the mods API, and the cells of the golden states of the focus
// reference, for the tests of `mod/ui` at seam 2 (SPEC-010 Testing Strategy, R15.11). This file
// is a helper, not a test file.
import { loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type {
  FocusCell,
  FocusRowCell,
  FocusSite,
} from "../../../scripts/statusline/golden/focus-file";
import type { Elements } from "../cells";

/** An element of a tree, as the stand-in for `Box`, `Text` and `Image` builds it. */
export type Node = { readonly type: string; readonly props: Record<string, unknown> };

export const elements: Elements<Node> = {
  Box: (props) => ({ type: "Box", props }),
  Text: (props) => ({ type: "Text", props }),
  Image: (props) => ({ type: "Image", props }),
};

function textCells(text: Node): FocusCell[] {
  const { color, backgroundColor, weight, children } = text.props;
  if (text.type !== "Text" || typeof children !== "string") {
    throw new Error(`a row holds an element that is no Text with a text: ${text.type}`);
  }
  return [...children].map((char) => ({
    char,
    ...(typeof color === "string" ? { fg: color } : {}),
    ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
    ...(weight === "bold" ? { bold: true as const } : {}),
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

/** The props of each `Image` of a row of a tree, left to right. */
export function picturesOf(row: Node): Record<string, unknown>[] {
  const { children } = row.props;
  if (row.type !== "Box" || !Array.isArray(children)) {
    throw new Error(`the tree is no row Box: ${row.type}`);
  }
  return children.filter((child: Node) => child.type === "Image").map((child: Node) => child.props);
}

/** The rows of a column of a tree, top to bottom. */
export function rowNodes(column: Node): Node[] {
  const { flexDirection, children } = column.props;
  if (column.type !== "Box" || flexDirection !== "column" || !Array.isArray(children)) {
    throw new Error(`the tree is no column Box: ${column.type}`);
  }
  return children as Node[];
}

/** The cells that each row of a column of a tree draws. */
export function rowsOf(column: Node): FocusCell[][] {
  return rowNodes(column).map((row) => cellsOf(row));
}

/**
 * The cells of the mod in the rows of a golden state at a site. Row 0 is the first row of the
 * site, and column 0 its first column: in a dialog, the left edge of the panel.
 */
export function goldenRows(id: string, site: FocusSite): FocusRowCell[][] {
  const block = loadFocusState(id).blocks.find((entry) => entry.site === site);
  if (block === undefined) {
    throw new Error(`${id} has no rows at the site ${site}`);
  }
  return block.rows.map((row) => row.slice(block.x, block.x + block.width));
}

/**
 * The part of golden rows that drawn rows cover: the rows from `at.row` down, each from
 * `at.column` and as long as the drawn row beside it. Each cell of the part is a compared cell.
 */
export function goldenPart(
  golden: readonly (readonly FocusRowCell[])[],
  at: { readonly row: number; readonly column: number },
  drawn: readonly (readonly unknown[])[],
): FocusCell[][] {
  return drawn.map((row, index) => {
    const part = (golden[at.row + index] ?? [])
      .slice(at.column, at.column + row.length)
      .filter((cell) => cell !== null);
    if (row.length === 0 || part.length !== row.length) {
      throw new Error(`the drawn row ${index} is empty, or the golden rows do not have its cells`);
    }
    return part;
  });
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
