// The stand-in for the elements of the mods API, and the cells of the golden states of the focus
// reference, for the tests of `mod/ui` at seam 2 (SPEC-010 Testing Strategy, R15.11). This file
// is a helper, not a test file.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import {
  FOCUS_DATA,
  loadReferenceState,
  pictureOf,
} from "../../../scripts/statusline/golden/focus-file";
import type {
  FocusCell,
  FocusCorner,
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

/**
 * The rows of a column of a tree that show with no pointer over it, top to bottom. A `Box` with
 * `display: "none"` is no such row: the screen shows it only with the pointer over its hover scope.
 */
export function rowNodes(column: Node): Node[] {
  const { flexDirection, children } = column.props;
  if (column.type !== "Box" || flexDirection !== "column" || !Array.isArray(children)) {
    throw new Error(`the tree is no column Box: ${column.type}`);
  }
  return (children as Node[]).filter((row) => row.props.display !== "none");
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
  const block = loadReferenceState(id).blocks.find((entry) => entry.site === site);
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
  const block = loadReferenceState(id).blocks.find((entry) => entry.site === site);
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

/** A cell under a corner picture of the panel of a dialog: the corner, and the column in it. */
export type PictureCell = { readonly picture: FocusCorner; readonly column: number };

type PictureList = {
  readonly pictures: readonly { readonly picture: FocusCorner; readonly rgbaSha256: string }[];
};

/** The corner pictures of the frozen prototype (task 42), each with the SHA-256 of its pixels. */
function cornerPictures(): PictureList["pictures"] {
  const file = path.resolve(import.meta.dir, "../../..", FOCUS_DATA, "pictures/index.json");
  return (JSON.parse(readFileSync(file, "utf-8")) as PictureList).pictures;
}

/**
 * The cells that each row of a dialog draws. A `Text` gives one cell for each character. An
 * `Image` gives one cell for each of its columns, with the corner picture of the prototype that
 * has the same pixels, byte for byte; an `Image` with other pixels is an error.
 */
export function dialogCellsOf(column: Node): (FocusCell | PictureCell)[][] {
  const corners = cornerPictures();
  return rowNodes(column).map((row) =>
    (row.props.children as Node[]).flatMap((child): (FocusCell | PictureCell)[] => {
      if (child.type !== "Image") {
        return textCells(child);
      }
      const { source, columns } = child.props as { source: { rgba: string }; columns: number };
      const sha256 = createHash("sha256").update(Buffer.from(source.rgba, "base64")).digest("hex");
      const corner = corners.find((entry) => entry.rgbaSha256 === sha256);
      if (corner === undefined) {
        throw new Error(`a picture of the row is no corner picture of the prototype: ${sha256}`);
      }
      return Array.from({ length: columns }, (_, index) => ({
        picture: corner.picture,
        column: index,
      }));
    }),
  );
}

/**
 * The rows of a golden state at a site, as `dialogCellsOf` gives the rows of a dialog. Each cell
 * is a compared cell.
 */
export function goldenDialogCells(id: string, site: FocusSite): (FocusCell | PictureCell)[][] {
  const state = loadReferenceState(id);
  return goldenRows(id, site).map((row) =>
    row.map((cell) => {
      if (cell === null) {
        throw new Error(`${id}: a row at the site ${site} has a cell that is not compared`);
      }
      return pictureOf(state, cell) ?? cell;
    }),
  );
}
