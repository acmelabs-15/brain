// The select (SPEC-010 R15.6, R15.8; RES-303, "Select"): a group of items, each a box with a
// title, a description or both. A chosen item is a pink box; each other item is an outline.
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
import { ITEM_BOX_FILL, ITEM_BOX_OUTLINE, ONE_ROW_ENDS, SEGMENT_OUTLINE } from "./glyphs";
import { labelCells } from "./label";

/** One item of a select: a title, a description or both. */
export type SelectItem = {
  readonly title?: string;
  readonly description?: string;
};

export type SelectProps = {
  /** Single: one item is chosen, and Up and Down move the choice. */
  readonly form: "single";
  readonly items: readonly SelectItem[];
  /** The index of the chosen item. */
  readonly chosen: number;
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

/** The look of one item. */
type ItemLook = {
  readonly isChosen: boolean;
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

/** An item that is not chosen: an outline on the panel, and no fill. */
function outlineItemRows(item: SelectItem, look: ItemLook): UiCell[][] {
  const { width } = look;
  const outline = ITEM_BOX_OUTLINE;
  return [
    edgeCells(
      [outline.topLeft, outline.topLeftNext, outline.top, outline.topRightNext, outline.topRight],
      width,
      OUTLINE_GRAY,
      PANEL_FILL,
    ),
    ...textRows(item, false, PANEL_FILL).map((row) => [
      { char: SEGMENT_OUTLINE.left, fg: OUTLINE_GRAY, bg: PANEL_FILL },
      ...fitCells(row, width - 2, PANEL_FILL),
      { char: SEGMENT_OUTLINE.right, fg: OUTLINE_GRAY, bg: PANEL_FILL },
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
      OUTLINE_GRAY,
      PANEL_FILL,
    ),
  ];
}

/**
 * A chosen item: a pink box. Its top row draws the pink on the panel; its bottom row draws the
 * panel color on the pink.
 */
function chosenItemRows(item: SelectItem, look: ItemLook): UiCell[][] {
  const { width } = look;
  const fill = ITEM_BOX_FILL;
  return [
    edgeCells(
      [fill.topLeft, fill.topLeftNext, fill.top, fill.topRightNext, fill.topRight],
      width,
      PINK,
      PANEL_FILL,
    ),
    ...textRows(item, true, PINK).map((row) => [
      blankCell(PINK),
      ...fitCells(row, width - 2, PINK),
      blankCell(PINK),
    ]),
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
 * the two ends. A mid dot stands between a title and a description.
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
    ...textCells("  ", WHITE, PANEL_FILL, true),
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
 * The rows of a select as cells: the label row when the select has a label, then the rows of
 * each item, with no row between two items. Each item row is `width` cells.
 */
export function selectRows(props: SelectProps): UiCell[][] {
  return [
    ...(props.label === undefined ? [] : [labelCells(props.label)]),
    ...props.items.flatMap((item, index) =>
      itemRows(
        item,
        { isChosen: index === props.chosen, width: props.width },
        props.oneRow === true,
      ),
    ),
  ];
}

/** A select as a column of rows of the tree. */
export function Select<Tree>(props: SelectProps, elements: Elements<Tree>): Tree {
  return columnTree(selectRows(props), elements);
}

/**
 * The item after Up or Down, for `count` items. The keys stop at the ends: Down on the last item
 * keeps it, and Up on the first item keeps it (R15.6).
 */
export function itemAfter(index: number, count: number, key: "up" | "down"): number {
  return Math.min(Math.max(index + (key === "down" ? 1 : -1), 0), count - 1);
}
