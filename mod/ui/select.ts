// The select (SPEC-010 R15.6, R15.8; RES-303, "Select"): a group of items, each a box with a
// title, a description or both. A chosen item is a pink box; each other item is an outline.
//
// - The single form: one item is chosen. Up and Down move the choice.
// - The multi form: each item is chosen or not. Up and Down move a cursor, a white outline, and
//   Space turns the choice of the item at the cursor on or off. The look is the one of prototype
//   version 4.21, the last version that drew it (R15.8).
//
// The usual form: an item takes a top row, a row for each text that it has, and a bottom row.
// The edge of the box lies 20 px into its top row and its bottom row, so two items are 40 px
// apart with no row between them. The one-row form is for a band with too few rows (R15.13).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import {
  CONTAINER_FILL,
  DESCRIPTION_GRAY,
  OUTLINE_GRAY,
  PANEL_FILL,
  PINK,
  TEXT_ON_PINK,
  WHITE,
  blankCell,
  columnTree,
  fitCells,
  safeBlanks,
  textCells,
} from "./cells";
import type { Color, Elements, UiCell } from "./cells";
import {
  ITEM_BOX_FILL,
  ITEM_BOX_OUTLINE,
  ONE_ROW_ENDS,
  ONE_ROW_MARK,
  PANEL_EDGES,
  SEGMENT_OUTLINE,
} from "./glyphs";
import { labelCells } from "./label";
import { CELL_PIXELS, itemEdgePicture, pictureRowBytes } from "./picture";

/** One item of a select: a title, a description or both. */
export type SelectItem = {
  readonly title?: string;
  readonly description?: string;
};

type SelectCommon = {
  readonly items: readonly SelectItem[];
  /** The cells of an item row: an item is as wide as the content of its dialog. */
  readonly width: number;
  /**
   * The name of the group. It shows as a label above the items. A dialog gives it when it has
   * more than one group, or also has segment controls.
   */
  readonly label?: string;
  /** The one-row form, for a band with too few rows for the usual form. */
  readonly oneRow?: boolean;
};

export type SingleSelectProps = SelectCommon & {
  readonly form: "single";
  /** The index of the chosen item. */
  readonly chosen: number;
};

export type MultiSelectProps = SelectCommon & {
  readonly form: "multi";
  /** The index of each chosen item. */
  readonly chosen: readonly number[];
  /**
   * The index of the item at the cursor. Absent while the select does not have the focus of its
   * dialog: only one select of a tree can show the cursor, because its pictures have fixed names.
   */
  readonly cursor?: number;
};

export type SelectProps = SingleSelectProps | MultiSelectProps;

/**
 * The most bytes of `Image` source that the two pictures of the item at the cursor can take
 * (R15.13). Claude Code refuses a tree with more than 2,097,152 bytes, and the four corners of a
 * dialog take 24,320 of them. The pictures fit an item of 246 cells or less.
 */
export const ITEM_PICTURE_BUDGET = 1_500_000;

/** The most cells of one picture: an `Image` is 2048 pixels wide or less. */
const PICTURE_COLUMNS = 100;

/** The look of one item. */
type ItemLook = {
  readonly index: number;
  readonly isChosen: boolean;
  /** The cursor of the multi form is on this item. */
  readonly hasCursor: boolean;
  readonly width: number;
};

/** A row of an edge of a box: two corner cells at each end, and the edge between them. */
function edgeCells(
  glyphs: readonly [string, string, string, string, string],
  width: number,
  fg: Color,
  bg: Color,
): UiCell[] {
  const [left, leftNext, middle, rightNext, right] = glyphs;
  return [
    left,
    leftNext,
    ...Array.from({ length: Math.max(0, width - 4) }, () => middle),
    rightNext,
    right,
  ].map((char) => ({ char, fg, bg }));
}

/** The text rows of an item on `fill`, each with one blank cell before its text. */
function textRows(item: SelectItem, isChosen: boolean, fill: Color): UiCell[][] {
  const { title = "", description = "" } = item;
  return [
    ...(title === "" ? [] : [[blankCell(fill), ...textCells(title, WHITE, fill, true)]]),
    ...(description === ""
      ? []
      : [
          [
            blankCell(fill),
            ...textCells(description, isChosen ? TEXT_ON_PINK : DESCRIPTION_GRAY, fill),
          ],
        ]),
  ];
}

/** An item that is not chosen: an outline on the panel, and no fill. The cursor makes it white. */
function outlineItemRows(item: SelectItem, look: ItemLook): UiCell[][] {
  const { width } = look;
  const outline = ITEM_BOX_OUTLINE;
  const color = look.hasCursor ? WHITE : OUTLINE_GRAY;
  return [
    edgeCells(
      [outline.topLeft, outline.topLeftNext, outline.top, outline.topRightNext, outline.topRight],
      width,
      color,
      PANEL_FILL,
    ),
    ...textRows(item, false, PANEL_FILL).map((row) => [
      { char: SEGMENT_OUTLINE.left, fg: color, bg: PANEL_FILL },
      ...fitCells(row, width - 2, PANEL_FILL),
      { char: SEGMENT_OUTLINE.right, fg: color, bg: PANEL_FILL },
    ]),
    edgeCells(
      [
        outline.bottomLeft,
        outline.bottomLeftNext,
        outline.bottom,
        outline.bottomRightNext,
        outline.bottomRight,
      ],
      width,
      color,
      PANEL_FILL,
    ),
  ];
}

/** The text rows of a chosen item between two side cells. */
function chosenTextRows(item: SelectItem, width: number, left: UiCell, right: UiCell): UiCell[][] {
  return textRows(item, true, PINK).map((row) => [left, ...fitCells(row, width - 2, PINK), right]);
}

/**
 * The top row or the bottom row of the chosen item at the cursor, as pictures: a cell of text
 * has two colors, and a corner of this box has three (the panel, the white line and the pink).
 */
function pictureRow(edge: "top" | "bottom", look: ItemLook): UiCell[] {
  const cells: UiCell[] = [];
  for (let start = 0; start < look.width; start += PICTURE_COLUMNS) {
    const count = Math.min(PICTURE_COLUMNS, look.width - start);
    cells.push({
      char: " ",
      picture: {
        key: `item-${look.index}-${edge}-${start}`,
        rgba: itemEdgePicture({
          edge,
          columns: look.width,
          start,
          count,
          fill: PINK,
          line: WHITE,
          panel: PANEL_FILL,
        }),
        width: count * CELL_PIXELS.width,
        height: CELL_PIXELS.height,
        columns: count,
      },
    });
    for (let covered = 1; covered < count; covered += 1) {
      cells.push({ char: " ", covered: true });
    }
  }
  return cells;
}

/**
 * The chosen item at the cursor: a pink box with a white line of 3 px. Its top row and its
 * bottom row are pictures, and the line at its sides is the edge glyph of the panel.
 */
function pictureItemRows(item: SelectItem, look: ItemLook): UiCell[][] {
  return [
    pictureRow("top", look),
    ...chosenTextRows(
      item,
      look.width,
      { char: PANEL_EDGES.left, fg: WHITE, bg: PINK },
      { char: PANEL_EDGES.right, fg: WHITE, bg: PINK },
    ),
    pictureRow("bottom", look),
  ];
}

/**
 * A chosen item: a pink box. Its top row draws the pink on the panel; its bottom row draws the
 * panel color on the pink. With the cursor, in an item too wide for the pictures, the white
 * line is at the two sides only.
 */
function chosenItemRows(item: SelectItem, look: ItemLook): UiCell[][] {
  const { width } = look;
  const fill = ITEM_BOX_FILL;
  if (look.hasCursor && 2 * pictureRowBytes(width) <= ITEM_PICTURE_BUDGET) {
    return pictureItemRows(item, look);
  }
  const sides: [UiCell, UiCell] = look.hasCursor
    ? [
        { char: SEGMENT_OUTLINE.left, fg: WHITE, bg: PINK },
        { char: SEGMENT_OUTLINE.right, fg: WHITE, bg: PINK },
      ]
    : [blankCell(PINK), blankCell(PINK)];
  return [
    edgeCells(
      [fill.topLeft, fill.topLeftNext, fill.top, fill.topRightNext, fill.topRight],
      width,
      PINK,
      PANEL_FILL,
    ),
    ...chosenTextRows(item, width, ...sides),
    edgeCells(
      [fill.bottomLeft, fill.bottomLeftNext, fill.bottom, fill.bottomRightNext, fill.bottomRight],
      width,
      PANEL_FILL,
      PINK,
    ),
  ];
}

/**
 * An item in the one-row form: 2 cells, then the title and the description on one fill between
 * the two ends. A mid dot stands between a title and a description. The first of the 2 cells is
 * the mark of the cursor.
 */
function oneRowItem(item: SelectItem, look: ItemLook): UiCell[] {
  const { title = "", description = "" } = item;
  const fill = look.isChosen ? PINK : CONTAINER_FILL;
  const descriptionText = title === "" ? ` ${description} ` : ` \u{B7} ${description} `;
  const text = [
    ...(title === "" ? [] : textCells(` ${title}`, WHITE, fill, true)),
    ...(description === ""
      ? []
      : textCells(descriptionText, look.isChosen ? TEXT_ON_PINK : DESCRIPTION_GRAY, fill)),
  ];
  return [
    ...textCells(look.hasCursor ? `${ONE_ROW_MARK} ` : "  ", WHITE, PANEL_FILL, true),
    { char: ONE_ROW_ENDS.open, fg: fill, bg: PANEL_FILL },
    ...fitCells(text, look.width - 4, fill),
    { char: ONE_ROW_ENDS.close, fg: fill, bg: PANEL_FILL },
  ];
}

/** The rows of one item. */
function itemRows(item: SelectItem, look: ItemLook, oneRow: boolean): UiCell[][] {
  if (oneRow) {
    return [oneRowItem(item, look)];
  }
  const rows = look.isChosen ? chosenItemRows(item, look) : outlineItemRows(item, look);
  return rows.map((row) => safeBlanks(row));
}

/**
 * The rows of a select as cells, one list of rows for each item. Each item row is `width` cells.
 * The label row of a select with a label is the first row of the first list: the label counts
 * as a row of the first item (R15.8).
 */
export function selectItemRows(props: SelectProps): UiCell[][][] {
  const lookOf = (index: number): ItemLook =>
    props.form === "multi"
      ? {
          index,
          isChosen: props.chosen.includes(index),
          hasCursor: index === props.cursor,
          width: props.width,
        }
      : { index, isChosen: index === props.chosen, hasCursor: false, width: props.width };
  const items = props.items.map((item, index) =>
    itemRows(item, lookOf(index), props.oneRow === true),
  );
  return props.label === undefined
    ? items
    : [[labelCells(props.label), ...(items[0] ?? [])], ...items.slice(1)];
}

/**
 * The rows of a select as cells: the label row when the select has a label, then the rows of
 * each item, with no row between two items.
 */
export function selectRows(props: SelectProps): UiCell[][] {
  return selectItemRows(props).flat();
}

/** A select as a column of rows of the tree. */
export function Select<Tree>(props: SelectProps, elements: Elements<Tree>): Tree {
  return columnTree(selectRows(props), elements);
}

/**
 * The item after Up or Down, for `count` items: the chosen item of the single form, or the item
 * at the cursor of the multi form. The keys stop at the ends: Down on the last item keeps it,
 * and Up on the first item keeps it (R15.6).
 */
export function itemAfter(index: number, count: number, key: "up" | "down"): number {
  return Math.min(Math.max(index + (key === "down" ? 1 : -1), 0), count - 1);
}

/**
 * The chosen items of the multi form after Space: the choice of the item at the cursor turns on
 * or off (R15.8). The indexes are in the order of the items.
 */
export function toggled(chosen: readonly number[], cursor: number): number[] {
  return chosen.includes(cursor)
    ? chosen.filter((index) => index !== cursor)
    : [...chosen, cursor].toSorted((a, b) => a - b);
}
