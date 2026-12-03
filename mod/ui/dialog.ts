// The dialog (SPEC-010 R15.5, R15.8; RES-303, "Dialog"): a panel with a title, a description,
// its controls and a hint row. It draws in the band above the prompt, or in a pane (DEC-183).
//
// The panel is `columns - 1` cells wide, and each row ends with U+2800. Its line of 3 px lies at
// the edges of its cells, its four corners are pictures, and its content has 2 cells of padding
// at each side. The rows, top to bottom: the title, the description (at most 2 lines), a blank
// row, the children, a blank row, the hint row.
//
// A child is data, not a tree: the dialog draws each child in the form that fits the site. The
// forms are tried roomiest first (RES-303, "Fitting the band"): blank rows with the 1.5x title,
// then the plain title, then two controls side by side, then no blank rows, then one row for
// each control and each item. The blank rows make the 69 px above the first child and below the
// last one; a form without them does not have these spaces (R15.13).
//
// The band in fullscreen rendering is the exception (DEC-209): there the dialog has its full form
// at each height of the band. A dialog that does not fit the band keeps its header and its
// footer, and its body between them shows a part of the rows of the controls (R15.5).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import {
  DESCRIPTION_GRAY,
  DIM_GRAY,
  PANEL_FILL,
  PANEL_LINE,
  TITLE_GRAY,
  blankCell,
  columnTree,
  fitCells,
  rowTree,
  safeBlanks,
  textCells,
} from "./cells";
import type { Elements, UiCell } from "./cells";
import { bodyRowInRange } from "./dialog-body";
import type { DialogBody } from "./dialog-body";
import { BLANK, PANEL_EDGES, RAISED_LETTERS, TITLE_CELLS, letterGlyph } from "./glyphs";
import type { TitleCells } from "./glyphs";
import { hintCells } from "./hints";
import type { HintName } from "./hints";
import { panelCornerPicture } from "./picture";
import type { PanelCorner } from "./picture";
import { segmentControlRows } from "./segment-control";
import type { SegmentControlProps } from "./segment-control";
import { selectItemRows } from "./select";
import type { MultiSelectProps, SingleSelectProps } from "./select";

/** A segment control of a dialog. The dialog gives it its form. */
export type DialogSegmentControl = { readonly type: "segmentControl" } & Omit<
  SegmentControlProps,
  "oneRow" | "labelWidth"
>;

/** A select of a dialog. The dialog gives it its form and its width. */
export type DialogSelect = { readonly type: "select" } & (
  | Omit<SingleSelectProps, "oneRow" | "width">
  | Omit<MultiSelectProps, "oneRow" | "width">
);

/**
 * Two segment controls that sit side by side, 3 cells apart, in a form that says so. In each
 * other form the second one is under the first one.
 */
export type DialogSideBySide = {
  readonly type: "sideBySide";
  readonly children: readonly [DialogSegmentControl, DialogSegmentControl];
};

/** One child of a dialog, top to bottom. */
export type DialogChild = DialogSegmentControl | DialogSelect | DialogSideBySide;

export type DialogProps = {
  /** "Model" and "Directory" have 1.5x cells; each other title is plain bold text (R15.13). */
  readonly title: string;
  readonly description: string;
  /** The hints of the hint row. The table of `Hints` gives their order. */
  readonly hints: readonly HintName[];
  readonly children: readonly DialogChild[];
  /** The columns of the site: `bodyColumns` of the band or of the pane. */
  readonly columns: number;
  /** The most rows that the site gives: `maxRows` of the band. */
  readonly maxRows: number;
  /**
   * The site is the band in fullscreen rendering: the dialog has its full form at each `maxRows`
   * (R15.5, DEC-209). Without it the dialog takes the first form that fits the site.
   */
  readonly fullscreenBand?: boolean;
  /**
   * The first body row of a dialog in the band in fullscreen rendering (R15.5): the first row of
   * the controls that the body shows, counted from 0. The dialog keeps it inside the rows that
   * its body can show. Without it: 0.
   */
  readonly bodyRow?: number;
};

/** How the rows of a dialog use the rows of the site. */
export type DialogForm = {
  /** A blank row above the first child, and one below the last child. */
  readonly blankRows: boolean;
  /** The title at 1.5 times the text size, in two rows. */
  readonly largeTitle: boolean;
  /** The two controls of a `sideBySide` child sit side by side. */
  readonly sideBySide: boolean;
  /** One row for each control and each item (the prop `oneRow` of the controls). */
  readonly oneRow: boolean;
};

export type DialogLayout = {
  /**
   * The form of the rows. For the band in fullscreen rendering: the full form. For each other
   * site: the first form that fits `maxRows`; the one-row form when no form fits.
   */
  readonly form: DialogForm;
  /** The rows of the dialog as cells, each `columns` cells. */
  readonly rows: UiCell[][];
  /** The site has the rows of the dialog, and no row of the content is cut at the width. */
  readonly fits: boolean;
  /**
   * The dialog has more rows than `maxRows`. In the band in fullscreen rendering that is a low
   * window: the dialog keeps its minimum height, and Claude Code cuts it at the bottom (R15.5).
   */
  readonly tallerThanBand: boolean;
  /** The rows of the controls, and how many of them the dialog shows (R15.5). */
  readonly body: DialogBody;
  /**
   * The wheel moves the body (R15.5): the body scrolls, and the last row of `rows` is the blank
   * row after the dialog. The tree of `Dialog` then has the row of the pointer. It is false at
   * the exact minimum height and in a low window.
   */
  readonly wheel: boolean;
};

const ONE_ROW_FORM: DialogForm = {
  blankRows: false,
  largeTitle: false,
  sideBySide: false,
  oneRow: true,
};

/** The forms, roomiest first (the order of `cellDialogRows` of the prototype). */
const FORMS: readonly DialogForm[] = [
  { blankRows: true, sideBySide: false, largeTitle: true, oneRow: false },
  { blankRows: true, sideBySide: false, largeTitle: false, oneRow: false },
  { blankRows: true, sideBySide: true, largeTitle: true, oneRow: false },
  { blankRows: true, sideBySide: true, largeTitle: false, oneRow: false },
  { blankRows: false, sideBySide: false, largeTitle: true, oneRow: false },
  { blankRows: false, sideBySide: false, largeTitle: false, oneRow: false },
  { blankRows: false, sideBySide: true, largeTitle: true, oneRow: false },
  { blankRows: false, sideBySide: true, largeTitle: false, oneRow: false },
  ONE_ROW_FORM,
];

/**
 * The full form (R15.5, DEC-209): the blank rows, the 1.5x title, and the two controls of a
 * `sideBySide` child side by side. The band in fullscreen rendering has no other form.
 */
const FULL_FORM: DialogForm = {
  blankRows: true,
  largeTitle: true,
  sideBySide: true,
  oneRow: false,
};

/** The dialog is this many columns wide or more, also in a site with fewer columns. */
const MIN_COLUMNS = 30;
/** The blank cells between the line of the panel and the content, at each side. */
const PADDING = 2;
/** The description takes this many lines or fewer. */
const DESCRIPTION_LINES = 2;
/** The cells after the left one of two controls side by side; with its last blank cell: 3. */
const SIDE_BY_SIDE_GAP = 2;
/** The top row and the bottom row of the panel. */
const PANEL_ROWS = 2;
/** The marks of the body (R15.5, agent's choice 118): rows are above the body, or below it. */
const MARKS = { above: "\u{2191}", below: "\u{2193}" } as const;
/**
 * The last cells of the content that an item of a select leaves free while the body scrolls, so
 * that a mark is not on an item box (agent's choice 119).
 */
const MARK_CELLS = 3;

/** The 1.5x cells of a title, or `undefined` for a title that has none. */
function largeTitleOf(title: string): TitleCells | undefined {
  return Object.hasOwn(TITLE_CELLS, title) ? TITLE_CELLS[title] : undefined;
}

/** The rows of the title: two rows of 1.5x cells in a form with the large title, else one bold row. */
function titleRows(title: string, form: DialogForm): UiCell[][] {
  const cells = form.largeTitle ? largeTitleOf(title) : undefined;
  if (cells === undefined) {
    return [textCells(title, TITLE_GRAY, PANEL_FILL, true)];
  }
  const row = (first: number): UiCell[] =>
    Array.from({ length: cells.columns }, (_, index) => ({
      char: String.fromCodePoint(first + index),
      fg: TITLE_GRAY,
      bg: PANEL_FILL,
    }));
  return [row(cells.first), row(cells.first + cells.columns)];
}

/** A text as lines of `width` characters or fewer, cut between words, `lines` lines at most. */
function wrapped(text: string, width: number, lines: number): string[] {
  const all: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line === "") {
      line = word;
    } else if ([...line].length + 1 + [...word].length <= width) {
      line += ` ${word}`;
    } else {
      all.push(line);
      line = word;
    }
  }
  return [...all, ...(line === "" ? [] : [line])].slice(0, lines);
}

/** Whether each character of a line has a raised glyph. A space is a blank cell in each line. */
function hasRaisedGlyphs(line: string): boolean {
  return [...line].every(
    (character) => character === " " || letterGlyph(RAISED_LETTERS, character) !== undefined,
  );
}

/**
 * The rows of the description. A raised description sits 9 px higher, so that it is 69 px above
 * an item box, as it is above a label. The font has raised glyphs only for "!" to "~". So a line
 * with another character, such as the "é" of a directory name, is plain text (DEC-198): it shows
 * each character, and it sits 60 px above the item box. Each other line stays raised.
 */
function descriptionRows(text: string, width: number, raised: boolean): UiCell[][] {
  return wrapped(text, width, DESCRIPTION_LINES).map((line) =>
    raised && hasRaisedGlyphs(line)
      ? [...line].map((character) => ({
          char: letterGlyph(RAISED_LETTERS, character) ?? " ",
          fg: DESCRIPTION_GRAY,
          bg: PANEL_FILL,
        }))
      : textCells(line, DESCRIPTION_GRAY, PANEL_FILL),
  );
}

/** Each segment control of the children, top to bottom. */
function segmentControlsOf(children: readonly DialogChild[]): DialogSegmentControl[] {
  return children.flatMap((child) => {
    if (child.type === "sideBySide") {
      return [...child.children];
    }
    return child.type === "segmentControl" ? [child] : [];
  });
}

/**
 * The children with one cursor at most: that of the first multi select that has one. The item
 * at the cursor can be two pictures of 1,500,000 bytes together, and Claude Code refuses a tree
 * with more than 2,097,152 bytes of `Image` source (R15.13). The pictures of two selects also
 * have the same keys.
 */
function withOneCursor(children: readonly DialogChild[]): DialogChild[] {
  const first = children.findIndex(
    (child) => child.type === "select" && child.form === "multi" && child.cursor !== undefined,
  );
  return children.map((child, index) =>
    index !== first && child.type === "select" && child.form === "multi"
      ? { ...child, cursor: undefined }
      : child,
  );
}

/** What a child needs from its dialog. */
type ChildFrame = {
  readonly form: DialogForm;
  /** The cells of a select: those of the content of the dialog, or fewer while its body scrolls. */
  readonly width: number;
  /** The cells of the label column of the one-row form: the longest label and 2 cells. */
  readonly labelWidth: number;
};

/**
 * A unit of the children: the least part that a dialog shows whole after a key (R15.5). It is a
 * segment control, two controls side by side, or an item of a select. The label row of a select
 * is in the unit of its first item.
 */
type Unit = {
  readonly rows: UiCell[][];
  /**
   * What a key shows whole: the unit has the focus of the dialog or the cursor of a multi select
   * (`focus`), or it is the chosen item of a single select (`chosen`).
   */
  readonly holds?: "focus" | "chosen";
};

/** The rows of units, top to bottom. */
function rowsOf(units: readonly Unit[]): UiCell[][] {
  return units.flatMap((unit) => unit.rows);
}

/** A unit of one segment control or of two side by side, with the focus of the dialog or not. */
function controlUnit(rows: UiCell[][], focused: boolean | undefined): Unit {
  return focused === true ? { rows, holds: "focus" } : { rows };
}

/** The units of one child. */
function childUnits(child: DialogChild, frame: ChildFrame): Unit[] {
  const { oneRow } = frame.form;
  if (child.type === "select") {
    const [item, holds] =
      child.form === "multi"
        ? ([child.cursor, "focus"] as const)
        : ([child.chosen, "chosen"] as const);
    return selectItemRows({ ...child, width: frame.width, oneRow }).map((rows, index) =>
      index === item ? { rows, holds } : { rows },
    );
  }
  if (child.type === "segmentControl") {
    const rows = segmentControlRows({ ...child, oneRow, labelWidth: frame.labelWidth });
    return [controlUnit(rows, child.focused)];
  }
  const [left, right] = child.children;
  if (!frame.form.sideBySide) {
    return [...childUnits(left, frame), ...childUnits(right, frame)];
  }
  const leftRows = segmentControlRows(left);
  const rightRows = segmentControlRows(right);
  // The left control is as wide as the first row of its outline, which is longer than its label.
  const leftWidth = (leftRows[1]?.length ?? 0) + SIDE_BY_SIDE_GAP;
  const rows = leftRows.map((row, index) => [
    ...fitCells(row, leftWidth, PANEL_FILL),
    ...(rightRows[index] ?? []),
  ]);
  return [controlUnit(rows, left.focused === true || right.focused === true)];
}

/**
 * The rows of the unit that a key shows whole (R15.5): the first unit with the focus or the
 * cursor, else the first chosen item of a single select. `undefined` for units with none.
 */
function focusRows(units: readonly Unit[]): DialogBody["focus"] {
  const focus = units.findIndex((unit) => unit.holds === "focus");
  const index = focus === -1 ? units.findIndex((unit) => unit.holds === "chosen") : focus;
  const unit = units[index];
  return unit === undefined
    ? undefined
    : { first: rowsOf(units.slice(0, index)).length, rows: unit.rows.length };
}

/** A select with no label starts with an item box, and each select ends with one. */
function isItemBox(child: DialogChild | undefined, edge: "top" | "bottom"): boolean {
  return child?.type === "select" && (edge === "bottom" || child.label === undefined);
}

/**
 * The rows inside the panel in a form, in three parts, each row as long as its content. An item
 * box has its edge 20 px into its row, and a label or a segment control has 29 px free. So in a
 * form with blank rows the description sits 9 px higher above an item box, and the hint row 9 px
 * lower below one: 69 px at each end of the children.
 */
type DialogParts = {
  /** The title, the description, and the blank row of a form with blank rows. */
  readonly header: UiCell[][];
  /** The children as units, top to bottom. */
  readonly units: Unit[];
  /** The blank row of a form with blank rows, and the hint row. */
  readonly footer: UiCell[][];
};

/**
 * The three parts of a dialog in a form, for a content of `width` cells. A select is as wide as
 * the content, or `selectWidth` cells.
 */
function partsOf(
  props: DialogProps,
  form: DialogForm,
  width: number,
  selectWidth = width,
): DialogParts {
  const children = withOneCursor(props.children);
  const labels = segmentControlsOf(children).map((control) => [...control.label].length);
  const frame = { form, width: selectWidth, labelWidth: Math.max(0, ...labels) + 2 };
  const blankRow = form.blankRows ? [[]] : [];
  return {
    header: [
      ...titleRows(props.title, form),
      ...descriptionRows(props.description, width, form.blankRows && isItemBox(children[0], "top")),
      ...blankRow,
    ],
    units: children.flatMap((child) => childUnits(child, frame)),
    footer: [
      ...blankRow,
      hintCells({
        hints: props.hints,
        backgroundColor: PANEL_FILL,
        low: form.blankRows && isItemBox(children.at(-1), "bottom"),
      }),
    ],
  };
}

/** The forms that differ for a dialog: with no 1.5x cells and no pair, each row count shows once. */
function formsOf(props: DialogProps): DialogForm[] {
  const hasLargeTitle = largeTitleOf(props.title) !== undefined;
  const hasPair = props.children.some((child) => child.type === "sideBySide");
  return FORMS.filter(
    (form) => (hasLargeTitle || !form.largeTitle) && (hasPair || !form.sideBySide),
  );
}

/** A cell of the 3 px line of the panel, at an edge of its cell. */
function lineCell(char: string): UiCell {
  return { char, fg: PANEL_LINE, bg: PANEL_FILL };
}

/** The two cells of a corner of the panel: its picture, and the cell that the picture covers. */
function cornerCells(corner: PanelCorner): UiCell[] {
  return [
    { char: " ", picture: panelCornerPicture(corner) },
    { char: " ", covered: true },
  ];
}

/**
 * The panel round the rows of the content, which is `width` cells wide: the line at the edges
 * of its cells, the four corner pictures, and the padding. Each row ends with U+2800, so the
 * cell after the panel is no space.
 */
function panelRows(content: readonly (readonly UiCell[])[], width: number): UiCell[][] {
  const padding = Array.from({ length: PADDING }, () => blankCell(PANEL_FILL));
  const edgeRow = (edge: string, left: PanelCorner, right: PanelCorner): UiCell[] => [
    ...cornerCells(left),
    ...Array.from({ length: width + 2 * PADDING - 2 }, () => lineCell(edge)),
    ...cornerCells(right),
  ];
  return [
    edgeRow(PANEL_EDGES.top, "top-left", "top-right"),
    ...content.map((row) => [
      lineCell(PANEL_EDGES.left),
      ...safeBlanks([...padding, ...fitCells(row, width, PANEL_FILL), ...padding]),
      lineCell(PANEL_EDGES.right),
    ]),
    edgeRow(PANEL_EDGES.bottom, "bottom-left", "bottom-right"),
  ].map((row) => [...row, { char: BLANK }]);
}

/** The rows of a site that the parts of a dialog take, with the two edge rows of the panel. */
function rowCount(parts: DialogParts): number {
  return PANEL_ROWS + parts.header.length + rowsOf(parts.units).length + parts.footer.length;
}

/** The layout of a dialog that shows each row of its parts. */
function wholeLayout(
  props: DialogProps,
  form: DialogForm,
  parts: DialogParts,
  width: number,
): DialogLayout {
  const controls = rowsOf(parts.units);
  const content = [...parts.header, ...controls, ...parts.footer];
  const tallerThanBand = rowCount(parts) > props.maxRows;
  return {
    form,
    rows: panelRows(content, width),
    fits: !tallerThanBand && content.every((row) => row.length <= width),
    tallerThanBand,
    body: { rows: controls.length, shown: controls.length },
    wheel: false,
  };
}

/**
 * The rows of a body with its marks, each in the last cell of the content, in the gray of the
 * hints: the mark `above` in the first row, and the mark `below` in the last row.
 */
function withMarks(
  rows: readonly UiCell[][],
  marks: { readonly above: boolean; readonly below: boolean },
  width: number,
): UiCell[][] {
  const marked = (row: readonly UiCell[], char: string): UiCell[] => [
    ...fitCells(row, width - 1, PANEL_FILL),
    { char, fg: DIM_GRAY, bg: PANEL_FILL },
  ];
  return rows.map((row, index) => {
    if (index === 0 && marks.above) {
      return marked(row, MARKS.above);
    }
    if (index === rows.length - 1 && marks.below) {
      return marked(row, MARKS.below);
    }
    return row;
  });
}

/**
 * The dialog in the band in fullscreen rendering (R15.5, DEC-209): the full form at each
 * `maxRows`.
 * - A dialog that fits the band shows whole, with no other row.
 * - Each other dialog has three parts. The header and the footer do not move. The body between
 *   them shows the rows of the controls from the first body row on, and it fills each of its
 *   rows. So a control can show in part: the cut is at a row edge. A mark at the right edge of
 *   the body says that rows are above it, or below it, and a select is `MARK_CELLS` less wide.
 * - A dialog whose body scrolls takes `maxRows - 1` rows, and one blank row follows it. Claude
 *   Code raises `ui.scroll` only for a tree that is taller than the band, and the blank row is
 *   where its row "n more" then shows (RES-310).
 * - The minimum height (agent's choice 123): the body is never smaller than the tallest unit of
 *   the controls. In a band of exactly that height the dialog takes each row, and no blank row
 *   follows it. In a band with fewer rows, a low window, the dialog keeps that height and is
 *   taller than the band.
 */
function fullFormLayout(props: DialogProps, width: number): DialogLayout {
  const whole = partsOf(props, FULL_FORM, width);
  if (rowCount(whole) <= props.maxRows) {
    return wholeLayout(props, FULL_FORM, whole, width);
  }
  const { header, footer } = whole;
  // The rows of the band between the header and the footer.
  const room = props.maxRows - PANEL_ROWS - header.length - footer.length;
  const tallest = Math.max(0, ...whole.units.map((unit) => unit.rows.length));
  const body = {
    rows: rowsOf(whole.units).length,
    shown: Math.max(tallest, room - 1),
    focus: focusRows(whole.units),
  };
  // A select has the same rows at each width, so the counts of `whole` hold.
  const { units } =
    body.shown < body.rows ? partsOf(props, FULL_FORM, width, width - MARK_CELLS) : whole;
  const first = bodyRowInRange(body, props.bodyRow ?? 0);
  const shown = rowsOf(units).slice(first, first + body.shown);
  const marks = { above: first > 0, below: first + body.shown < body.rows };
  const panel = panelRows([...header, ...withMarks(shown, marks, width), ...footer], width);
  const tallerThanBand = room < tallest;
  const wheel = room > tallest;
  return {
    form: FULL_FORM,
    rows: wheel ? [...panel, [{ char: BLANK }]] : panel,
    fits: !tallerThanBand && [...header, ...shown, ...footer].every((row) => row.length <= width),
    tallerThanBand,
    body,
    wheel,
  };
}

/**
 * The layout of a dialog at a site. A caller gives the size of the site (`columns`, `maxRows`)
 * and gets the form, the rows and whether they fit.
 * - The band in fullscreen rendering (`fullscreenBand`): the full form (`fullFormLayout`).
 * - Each other site: the first form that fits the rows of the site, roomiest first. When no
 *   form fits, the rows are those of the one-row form.
 */
export function dialogLayout(props: DialogProps): DialogLayout {
  // The cells of the content: the columns without U+2800, the two lines and the padding.
  const width = Math.max(MIN_COLUMNS, props.columns) - 1 - 2 - 2 * PADDING;
  if (props.fullscreenBand === true) {
    return fullFormLayout(props, width);
  }
  const form =
    formsOf(props).find((entry) => rowCount(partsOf(props, entry, width)) <= props.maxRows) ??
    ONE_ROW_FORM;
  return wholeLayout(props, form, partsOf(props, form, width), width);
}

/** The key of the tree of a dialog that the wheel moves: it makes the tree a hover scope. */
const HOVER_SCOPE = "dialog";

/**
 * A dialog as a column of rows of the tree, in the form of its site (`dialogLayout`).
 * A dialog that the wheel moves gets the row of the pointer after its blank row (R15.5, DEC-209):
 * one more blank row, which shows only while the pointer is over the dialog. The tree is then 1
 * row taller than the band, and only then Claude Code raises `ui.scroll` and draws its row
 * "n more" in the place of the first blank row (RES-310).
 */
export function Dialog<Tree>(props: DialogProps, elements: Elements<Tree>): Tree {
  const { rows, wheel } = dialogLayout(props);
  if (!wheel) {
    return columnTree(rows, elements);
  }
  const { Box, Text } = elements;
  return Box({
    key: HOVER_SCOPE,
    flexDirection: "column",
    children: [
      ...rows.map((cells) => rowTree(cells, elements)),
      Box({
        flexDirection: "row",
        display: "none",
        hover: { display: "flex" },
        children: [Text({ children: BLANK })],
      }),
    ],
  });
}
