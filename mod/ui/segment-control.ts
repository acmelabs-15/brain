// The segment control (SPEC-010 R15.7, R15.8; RES-303, "SegmentControl"): a row of values in an
// outline, with its label above it. The chosen value is a pink chip. The outline is white while
// the control has the focus. A disabled control has gray values and a gray chip.
//
// The usual form takes six rows: the label, the outline row, the top row of the chip, the value
// row, the bottom row of the chip and the outline row. The glyphs keep 29 px free above the top
// line and below the bottom line, so a label right under a control starts 58 px below it.
// The one-row form is for a band with too few rows (R15.13): the label as text to the left, a
// mark for the focus, and the values on a gray fill.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import {
  CONTAINER_FILL,
  DESCRIPTION_GRAY,
  DIM_GRAY,
  OUTLINE_GRAY,
  PANEL_FILL,
  PINK,
  WHITE,
  blankCell,
  columnTree,
  fitCells,
  safeBlanks,
  textCells,
} from "./cells";
import type { Color, Elements, UiCell } from "./cells";
import { BLANK, CHIP, ONE_ROW_ENDS, ONE_ROW_MARK, SEGMENT_OUTLINE } from "./glyphs";
import { labelCells } from "./label";

export type SegmentControlProps = {
  /** The name of the control, in any case: "Fast mode" draws the label FAST MODE. */
  readonly label: string;
  readonly values: readonly string[];
  /** The index of the chosen value. */
  readonly chosen: number;
  /** The control has the focus of its dialog. */
  readonly focused?: boolean;
  /** The control cannot change now. When that is so is the decision of the caller. */
  readonly disabled?: boolean;
  /** The one-row form, for a band with too few rows for the usual form. */
  readonly oneRow?: boolean;
  /**
   * The cells of the label column in the one-row form. A dialog gives each of its controls the
   * same number: its longest label and 2 cells. Without it: this label and 2 cells.
   */
  readonly labelWidth?: number;
};

/** The colors of the values and of the chip. */
function valueColors(disabled: boolean): { text: Color; chip: Color } {
  return disabled ? { text: DIM_GRAY, chip: CONTAINER_FILL } : { text: WHITE, chip: PINK };
}

/** A run of one glyph in one color on another. */
function glyphCells(chars: readonly string[], fg: Color, bg: Color): UiCell[] {
  return chars.map((char) => ({ char, fg, bg }));
}

/**
 * One value in the usual form, as three rows. Each value takes its text and 2 cells at each
 * side, chosen or not, so the values do not move when the choice moves. The top row of the chip
 * draws the chip color on the panel; the bottom row draws the panel color on the chip color.
 */
function valueRows(value: string, isChosen: boolean, disabled: boolean): UiCell[][] {
  const { text, chip } = valueColors(disabled);
  const width = [...value].length + 4;
  if (!isChosen) {
    return [
      fitCells([], width, PANEL_FILL),
      fitCells(
        [blankCell(PANEL_FILL), blankCell(PANEL_FILL), ...textCells(value, text, PANEL_FILL, true)],
        width,
        PANEL_FILL,
      ),
      fitCells([], width, PANEL_FILL),
    ];
  }
  const middle = Array.from({ length: width - 4 });
  return [
    glyphCells(
      [
        CHIP.topLeft,
        CHIP.topLeftNext,
        ...middle.map(() => CHIP.top),
        CHIP.topRightNext,
        CHIP.topRight,
      ],
      chip,
      PANEL_FILL,
    ),
    fitCells(
      [blankCell(chip), blankCell(chip), ...textCells(value, text, chip, true)],
      width,
      chip,
    ),
    glyphCells(
      [
        CHIP.bottomLeft,
        CHIP.bottomLeftNext,
        ...middle.map(() => CHIP.bottom),
        CHIP.bottomRightNext,
        CHIP.bottomRight,
      ],
      PANEL_FILL,
      chip,
    ),
  ];
}

/** The five rows of the outline with the values in it. Each row ends with one blank cell. */
function outlineRows(props: SegmentControlProps): UiCell[][] {
  const disabled = props.disabled === true;
  const values = props.values.map((value, index) =>
    valueRows(value, index === props.chosen, disabled),
  );
  const inner = [0, 1, 2].map((row) => values.flatMap((value) => value[row] ?? []));
  const width = inner[0]?.length ?? 0;
  const line = (char: string): UiCell => ({
    char,
    fg: props.focused === true ? WHITE : OUTLINE_GRAY,
    bg: PANEL_FILL,
  });
  const after: UiCell = { char: BLANK, bg: PANEL_FILL };
  const edge = (
    left: string,
    leftNext: string,
    middle: string,
    rightNext: string,
    right: string,
  ) => [
    line(left),
    line(leftNext),
    ...Array.from({ length: Math.max(0, width - 2) }, () => line(middle)),
    line(rightNext),
    line(right),
    after,
  ];
  const sides = [
    [SEGMENT_OUTLINE.topLeftSide, SEGMENT_OUTLINE.topRightSide],
    [SEGMENT_OUTLINE.left, SEGMENT_OUTLINE.right],
    [SEGMENT_OUTLINE.bottomLeftSide, SEGMENT_OUTLINE.bottomRightSide],
  ] as const;
  return [
    edge(
      SEGMENT_OUTLINE.topLeft,
      SEGMENT_OUTLINE.topLeftNext,
      SEGMENT_OUTLINE.top,
      SEGMENT_OUTLINE.topRightNext,
      SEGMENT_OUTLINE.topRight,
    ),
    ...sides.map(([left, right], row) =>
      safeBlanks([line(left), ...(inner[row] ?? []), line(right), after]),
    ),
    edge(
      SEGMENT_OUTLINE.bottomLeft,
      SEGMENT_OUTLINE.bottomLeftNext,
      SEGMENT_OUTLINE.bottom,
      SEGMENT_OUTLINE.bottomRightNext,
      SEGMENT_OUTLINE.bottomRight,
    ),
  ];
}

/** One value in the one-row form: its text and 2 cells at each side, chosen or not. */
function oneRowValue(value: string, isChosen: boolean, disabled: boolean): UiCell[] {
  const { text, chip } = valueColors(disabled);
  if (!isChosen) {
    return [
      blankCell(CONTAINER_FILL),
      ...textCells(` ${value} `, text, CONTAINER_FILL, true),
      blankCell(CONTAINER_FILL),
    ];
  }
  return [
    { char: ONE_ROW_ENDS.open, fg: chip, bg: CONTAINER_FILL },
    ...textCells(` ${value} `, text, chip, true),
    { char: ONE_ROW_ENDS.close, fg: chip, bg: CONTAINER_FILL },
  ];
}

/** The one-row form: the label column, the mark of the focus, and the values on their fill. */
function oneRowCells(props: SegmentControlProps): UiCell[] {
  const disabled = props.disabled === true;
  const focused = props.focused === true;
  const labelColor = focused ? WHITE : DESCRIPTION_GRAY;
  return [
    ...fitCells(
      textCells(props.label, disabled ? DIM_GRAY : labelColor, PANEL_FILL, focused),
      props.labelWidth ?? [...props.label].length + 2,
      PANEL_FILL,
    ),
    ...textCells(focused ? `${ONE_ROW_MARK} ` : "  ", WHITE, PANEL_FILL, true),
    blankCell(CONTAINER_FILL),
    ...props.values.flatMap((value, index) => oneRowValue(value, index === props.chosen, disabled)),
    blankCell(CONTAINER_FILL),
  ];
}

/**
 * The rows of a segment control as cells. The usual form: the label row, then five rows, each
 * as wide as the outline and one blank cell. The one-row form: one row.
 */
export function segmentControlRows(props: SegmentControlProps): UiCell[][] {
  return props.oneRow === true
    ? [oneRowCells(props)]
    : [labelCells(props.label), ...outlineRows(props)];
}

/** A segment control as a column of rows of the tree. */
export function SegmentControl<Tree>(props: SegmentControlProps, elements: Elements<Tree>): Tree {
  return columnTree(segmentControlRows(props), elements);
}

/**
 * The chosen value after Left or Right, for `count` values. The keys go round: Right on the last
 * value gives the first one, and Left on the first value gives the last one (R15.7).
 */
export function valueAfter(chosen: number, count: number, key: "left" | "right"): number {
  return (chosen + (key === "right" ? 1 : count - 1)) % count;
}
