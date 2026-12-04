// The cells of the shared components (DEC-184, SPEC-010 R15.8): a component is a plain function
// that takes props and returns a tree of `Box`, `Text` and `Image`. It makes its rows as cells
// first, so that a caller can also pad or cut a row. The elements come in as an argument: the
// feature gives the ones of `$.ui.resolve(e)`, a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { BLANK, MOVED_SHAPES } from "./glyphs";

/** A color as `#rrggbb`, lower case. */
export type Color = `#${string}`;

// The colors of the reference (RES-303, "The colors").

/** The values of a control, the title of an item, an outline with the focus or with the cursor. */
export const WHITE: Color = "#ffffff";

/** The chip of a chosen value, and the fill of a chosen item. */
export const PINK: Color = "#ff6b80";

/** The description of a chosen item, on pink. */
export const TEXT_ON_PINK: Color = "#ffe8ee";

/** The title of a dialog. */
export const TITLE_GRAY: Color = "#e6e6e6";

/** The description of a dialog, and of an item that is not chosen. */
export const DESCRIPTION_GRAY: Color = "#abb2bf";

/** The labels, the key outlines, the key letters, the hint words, the mid dot, a disabled value. */
export const DIM_GRAY: Color = "#7f848e";

/** The fill of the dialog panel. */
export const PANEL_FILL: Color = "#2f3239";

/** The 3 px line of the dialog panel. */
export const PANEL_LINE: Color = "#41454e";

/** The outline of a control without the focus, and of an item that is not chosen. */
export const OUTLINE_GRAY: Color = "#464a54";

/** The chip of a disabled control, and the fill of a control or an item in the one-row form. */
export const CONTAINER_FILL: Color = "#393d46";

/**
 * A picture in a row: it starts in its cell and covers `columns` cells. Claude Code refuses a
 * tree with more than 2,097,152 bytes of `Image` source (R15.13); a picture takes
 * `4 * width * height` bytes of it.
 */
export type UiPicture = {
  /** The name of the picture, unique among the pictures of one tree. */
  readonly key: string;
  /** `width * height` pixels as RGBA, 4 bytes each, in base64. */
  readonly rgba: string;
  /** The pixels of a row of the picture. */
  readonly width: number;
  /** The rows of pixels. */
  readonly height: number;
  /** The cells that the picture covers, in one row. */
  readonly columns: number;
};

/** One cell of a row: one character with its colors. */
export type UiCell = {
  readonly char: string;
  readonly fg?: Color;
  readonly bg?: Color;
  readonly bold?: true;
  /** A picture starts in this cell. Each later cell that it covers is a `covered` cell. */
  readonly picture?: UiPicture;
  /** The cell lies under a picture that starts in a cell to its left; it draws nothing. */
  readonly covered?: true;
};

/** The elements of a tree, as `$.ui.resolve(e)` gives them. */
export type Elements<Tree> = {
  readonly Box: (props: {
    readonly flexDirection: "row" | "column";
    readonly children: readonly Tree[];
    /** Makes the `Box` a hover scope: the pointer over it applies each `hover` beneath it. */
    readonly key?: string;
    /** The `Box` does not show, and takes no row. */
    readonly display?: "none";
    /** What changes while the pointer is over the hover scope of the `Box`: the `Box` shows. */
    readonly hover?: { readonly display: "flex" };
  }) => Tree;
  readonly Text: (props: {
    readonly color?: Color;
    readonly backgroundColor?: Color;
    readonly weight?: "bold";
    readonly children: string;
  }) => Tree;
  /** A picture over a box of cells. The terminal needs kitty graphics; elsewhere `alt` shows. */
  readonly Image: (props: {
    readonly key: string;
    readonly source: { readonly rgba: string; readonly width: number; readonly height: number };
    readonly columns: number;
    readonly rows: number;
    readonly alt: string;
  }) => Tree;
};

/** One blank cell on a color. */
export function blankCell(bg: Color): UiCell {
  return { char: " ", bg };
}

/** A text as cells, one for each character. */
export function textCells(text: string, fg: Color, bg: Color, bold = false): UiCell[] {
  return [...text].map((char) => ({ char, fg, bg, ...(bold ? { bold: true as const } : {}) }));
}

/** A row cut to `width` cells, or filled to it with blank cells on `bg`. */
export function fitCells(cells: readonly UiCell[], width: number, bg: Color): UiCell[] {
  return [
    ...cells.slice(0, width),
    ...Array.from({ length: Math.max(0, width - cells.length) }, () => blankCell(bg)),
  ];
}

/** The first code of plane 16, where Ghostty keeps a glyph inside its cell (R15.9). */
const PLANE_16 = 0x10_00_00;

/** True for a plane-16 glyph and for a shape that moved out of plane 16 (DEC-202). */
function needsSafeBlank(code: number): boolean {
  return code >= PLANE_16 || (code >= MOVED_SHAPES.first && code <= MOVED_SHAPES.last);
}

/**
 * A row with U+2800, not a space, in each blank cell right after a plane-16 glyph or a shape of
 * `MOVED_SHAPES` (R15.9). A cell of a picture stays as it is.
 */
export function safeBlanks(cells: readonly UiCell[]): UiCell[] {
  return cells.map((cell, index) => {
    const before = cells[index - 1]?.char.codePointAt(0) ?? 0;
    const isBlankText = cell.char === " " && cell.picture === undefined && cell.covered !== true;
    return isBlankText && needsSafeBlank(before) ? { ...cell, char: BLANK } : cell;
  });
}

function hasSameLook(a: UiCell, b: UiCell): boolean {
  return a.fg === b.fg && a.bg === b.bg && a.bold === b.bold;
}

/**
 * A row of cells as a tree: a row `Box` with one `Text` for each run of cells with the same
 * colors and weight, and one `Image` for each picture.
 */
export function rowTree<Tree>(cells: readonly UiCell[], elements: Elements<Tree>): Tree {
  const { Box, Text, Image } = elements;
  const runs: UiCell[][] = [];
  for (const cell of cells) {
    const run = runs.at(-1);
    const first = run?.[0];
    if (cell.covered === true) {
      continue;
    }
    if (
      run !== undefined &&
      first !== undefined &&
      first.picture === undefined &&
      cell.picture === undefined &&
      hasSameLook(first, cell)
    ) {
      run.push(cell);
    } else {
      runs.push([cell]);
    }
  }
  return Box({
    flexDirection: "row",
    children: runs.map((run) => {
      const picture = run[0]?.picture;
      if (picture !== undefined) {
        return Image({
          key: picture.key,
          source: { rgba: picture.rgba, width: picture.width, height: picture.height },
          columns: picture.columns,
          rows: 1,
          alt: " ".repeat(picture.columns),
        });
      }
      return Text({
        ...(run[0]?.fg === undefined ? {} : { color: run[0].fg }),
        ...(run[0]?.bg === undefined ? {} : { backgroundColor: run[0].bg }),
        ...(run[0]?.bold === true ? { weight: "bold" as const } : {}),
        children: run.map((cell) => cell.char).join(""),
      });
    }),
  });
}

/** Rows of cells as a tree: a column `Box` with one row for each list of cells. */
export function columnTree<Tree>(
  rows: readonly (readonly UiCell[])[],
  elements: Elements<Tree>,
): Tree {
  return elements.Box({
    flexDirection: "column",
    children: rows.map((cells) => rowTree(cells, elements)),
  });
}
