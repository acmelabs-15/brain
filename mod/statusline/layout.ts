// The plain layout of the statusline (SPEC-010 R4): it measures the pills of `pills-left.ts` and
// `pills-right.ts` against the width and the rows that the `StatusLine` site permits, applies the
// three width steps, moves the right group to a second row, applies the hide order of each row,
// and turns the pills into rows of cells. Task 15 turns the cells into the `Box` and `Text` tree;
// the default look check of task 14 compares them with the cells of `~/.claude/statusline.ts`.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { cellsOf, cutToCells } from "./cut";
import { leastCutLength } from "./options";
import type { Color, CutName, Part, Pill, PillColors, PillId, PillOf, SegmentIds } from "./pill";

/**
 * One cell of a row: one character with its colors, as the script prints it (R13). A cell with no
 * `bg` is on the background of the terminal; a cell with no `fg` has the text color of the
 * terminal. Each character of a row is one entry of this type. A wide character of a name takes
 * two cells of the terminal, and a combining mark takes none: `widthOf` measures a row so.
 */
export type Cell = {
  /** One code point. An icon cell holds the copy code of its icon (R5.3). */
  readonly char: string;
  readonly fg?: Color;
  readonly bg?: Color;
  /** Dim text: the pull request number (the script's `DIM`). */
  readonly dim?: true;
  /** On an icon cell: the source code and the copy code, so that a test can name the icon. */
  readonly icon?: { readonly source: number; readonly copy: number };
};

/** What the layout needs at a draw (R4.1). */
export type LayoutInput = {
  /** The pills of the left group, in the order of the screen (`leftPills`). */
  readonly left: readonly Pill[];
  /** The pills of the right group, in the order of the screen (`rightPills`). */
  readonly right: readonly Pill[];
  /** `e.props.columns`: the usable width of the row (RES-279). */
  readonly columns: number;
  /** `e.props.maxRows`: the rows that Claude Code permits (DEC-140). */
  readonly maxRows: number;
};

// The glyphs of the script (`~/.claude/statusline.ts`) and of the statusline font (R10.3).
const LEFT_END = 0xe0_b6;
const RIGHT_END = 0xe0_b4;
const DIVIDER_CLOSE = 0xe0_d6;
const DIVIDER_OPEN = 0xe0_d7;
const BAR_LEFT = 0x16_d8;
const BAR_MID = 0x16_d9;
const BAR_RIGHT = 0x16_da;
const BAR_BOTH = 0x16_db;
const RING_FILL = 0x16_a0;
const RING_TRACK = 0x16_c0;
const RING_STEPS = 20;
const BAR_CELLS = 10;
// U+2800 draws as empty, but Claude Code does not trim it (the script's `SPACER`).
const SPACER = "\u{2800}";
// Two cells between two pills, and at least two between the groups (the script's `MIN_GAP`).
const GAP = 2;
// The pull request number: dim and amber (the script's `DIM` and `WARN_FG`), two cells after the
// left group. It shows only while the row has its width and 7 cells more: the gap of 4 and the
// separator of 3 in the room of the script's aux segments (`~/.claude/statusline.ts:873-879`).
const PULL_REQUEST_COLOR: Color = "#dcb464";
const PULL_REQUEST_ROOM = 7;
// The most rows that the layout uses: two pill rows, each with its empty row (DEC-140).
const MOST_ROWS = 4;

/**
 * One entry of the hide order of a row (R4.4): segments of a pill go, a pill goes, or a name is
 * cut. An entry for a pill or a segment that does not show changes nothing.
 */
export type HideEntry =
  | {
      [Id in PillId]: {
        readonly kind: "segments";
        readonly pill: Id;
        readonly segments: readonly SegmentIds[Id][];
      };
    }[PillId]
  | { readonly kind: "pill"; readonly pill: PillId }
  | { readonly kind: "cut"; readonly name: CutName };

/** The hide order of the right row (DEC-133 rule 4, DEC-167). */
export const rightHideOrder: readonly HideEntry[] = [
  { kind: "segments", pill: "usageCredits", segments: ["reloads", "total"] },
  { kind: "pill", pill: "usageCredits" },
  { kind: "segments", pill: "usageSpend", segments: ["reset"] },
  { kind: "pill", pill: "usageSpend" },
  { kind: "segments", pill: "usage7d", segments: ["reset"] },
  { kind: "pill", pill: "usage7d" },
];

/** The hide order of the left row (DEC-133 rule 4, DEC-150). */
export const leftHideOrder: readonly HideEntry[] = [
  { kind: "cut", name: "branch" },
  { kind: "segments", pill: "repo", segments: ["branch"] },
  { kind: "cut", name: "directory" },
  { kind: "segments", pill: "model", segments: ["effort"] },
];

/** The width steps of R4.2: 0 is the full pill. */
type Step = 0 | 1 | 2 | 3;

/** What the layout leaves out of the pills of a row, at one level of its order. */
type Form = {
  /** The pull request number shows: only at the first level (R4.2). */
  readonly pullRequest: boolean;
  readonly step: Step;
  readonly hiddenPills: ReadonlySet<PillId>;
  /** Each hidden segment, by its `segmentKey`. */
  readonly hiddenSegments: ReadonlySet<string>;
  /**
   * The cut length of each name that the width cut cuts: the cells that the name can take, its
   * mark `…` included (R4.4).
   */
  readonly cuts: ReadonlyMap<CutName, number>;
};

const fullForm: Form = {
  pullRequest: false,
  step: 0,
  hiddenPills: new Set(),
  hiddenSegments: new Set(),
  cuts: new Map(),
};

const glyph = (code: number): string => String.fromCodePoint(code);

/** The key of a segment in `hiddenSegments`. */
const segmentKey = (pill: PillId, segment: string): string => `${pill}.${segment}`;

/** A fraction from 0 to 1. A value that is not a number is 0 (pill.ts). */
function clamp(fraction: number): number {
  return Number.isNaN(fraction) ? 0 : Math.min(1, Math.max(0, fraction));
}

// The characters that a text loses: control characters (C0, DEL, C1), format characters (bidi
// overrides, zero-width characters, the byte order mark, tag characters) and the line and
// paragraph separators.
const NOT_PRINTABLE = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu;

/**
 * A text with no character that acts on the terminal or hides from the reader: a branch name, a
 * directory name, an effort level or a label can hold one.
 */
function printable(text: string): string {
  return text.replaceAll(NOT_PRINTABLE, "");
}

/** A part with each text printable, or `undefined` for a text that is then empty. */
function drawable(part: Part): Part | undefined {
  if (part.kind !== "text" && part.kind !== "label" && part.kind !== "progressValue") {
    return part;
  }
  const text = printable(part.text);
  return text === "" ? undefined : { ...part, text };
}

/**
 * The parts of a division at a step, with printable texts: no progress value from step 1, no
 * progress bar at step 3.
 */
function partsAt(parts: readonly Part[], form: Form): Part[] {
  return parts
    .filter(
      (part) =>
        !(part.kind === "progressValue" && form.step >= 1) &&
        !(part.kind === "progressBar" && form.step >= 3),
    )
    .map((part) => drawable(part))
    .filter((part) => part !== undefined);
}

/**
 * The divisions of a pill that show: the parts, then each segment that is not hidden. An empty
 * division does not show; a hidden pill has none.
 */
function divisions(pill: Pill, form: Form): Part[][] {
  if (form.hiddenPills.has(pill.id)) {
    return [];
  }
  const segments = pill.segments
    .filter((segment) => !form.hiddenSegments.has(segmentKey(pill.id, segment.id)))
    .map((segment) =>
      partsAt(form.step >= 2 ? (segment.short ?? segment.parts) : segment.parts, form),
    );
  return [partsAt(pill.parts, form), ...segments].filter((parts) => parts.length > 0);
}

/** The step of the progress icon: 0 and the last step show only at 0 % and at 100 %. */
function ringStep(value: number): number {
  if (value <= 0 || value >= 1) {
    return value <= 0 ? 0 : RING_STEPS;
  }
  return Math.min(RING_STEPS - 1, Math.max(1, Math.round(value * RING_STEPS)));
}

/** The piece of a cell of the progress bar, by the round ends that it has. */
function barPiece(roundLeft: boolean, roundRight: boolean): number {
  if (roundLeft) {
    return roundRight ? BAR_BOTH : BAR_LEFT;
  }
  return roundRight ? BAR_RIGHT : BAR_MID;
}

/** The progress icon: the filled part, then the track, in two cells (the script's `ringOf`). */
function progressIconCells(fraction: number, colors: PillColors): Cell[] {
  const step = ringStep(clamp(fraction));
  return [
    { char: step > 0 ? glyph(RING_FILL + step) : " ", fg: colors.progressUsed, bg: colors.fill },
    {
      char: step < RING_STEPS ? glyph(RING_TRACK + step) : " ",
      fg: colors.progressFree,
      bg: colors.fill,
    },
  ];
}

/** The progress bar: ten cells that break at the tip and at each limit ahead of it (`barOf`). */
function progressBarCells(fraction: number, limits: readonly number[], colors: PillColors): Cell[] {
  const filled = Math.round(clamp(fraction) * BAR_CELLS);
  const edges = limits
    .filter((limit) => limit > 0 && limit < 1)
    .map((limit) => Math.min(BAR_CELLS - 1, Math.max(1, Math.round(limit * BAR_CELLS))))
    .filter((edge) => edge > filled);
  const breaks = new Set([filled, ...edges]);
  breaks.delete(0);
  breaks.delete(BAR_CELLS);
  return Array.from({ length: BAR_CELLS }, (_, index) => {
    const roundLeft = index === 0 || breaks.has(index);
    const roundRight = index === BAR_CELLS - 1 || breaks.has(index + 1);
    const piece = barPiece(roundLeft, roundRight);
    const fg = index < filled ? colors.progressUsed : colors.progressFree;
    return { char: glyph(piece), fg, bg: colors.fill };
  });
}

function textCells(text: string, colors: PillColors): Cell[] {
  return [...text].map((letter) => ({ char: letter, fg: colors.text, bg: colors.fill }));
}

function partCells(part: Part, colors: PillColors, form: Form): Cell[] {
  switch (part.kind) {
    case "icon": {
      const icon = { source: part.source, copy: part.copy };
      return [{ char: glyph(part.copy), fg: colors.text, bg: colors.fill, icon }];
    }
    case "progressIcon": {
      return progressIconCells(part.fraction, colors);
    }
    case "progressBar": {
      return progressBarCells(part.fraction, part.breaks, colors);
    }
    case "text": {
      // The width cut: it starts from the name as the fixed cut left it (R4.4).
      const cutLength = part.cut === undefined ? undefined : form.cuts.get(part.cut);
      const text = cutLength === undefined ? part.text : cutToCells(part.text, cutLength);
      return textCells(text, colors);
    }
    default: {
      return textCells(part.text, colors);
    }
  }
}

/**
 * The cells of a pill in a form: the round ends, a space of fill at each end, the divisions with a
 * divider between two of them, and one space between two parts. The progress icon takes the space
 * after it as its second cell. A pill with no division has no cell.
 */
function pillCells(pill: Pill, form: Form): Cell[] {
  const shown = divisions(pill, form);
  if (shown.length === 0) {
    return [];
  }
  const { colors } = pill;
  const space: Cell = { char: " ", fg: colors.text, bg: colors.fill };
  const edge = (code: number): Cell => ({ char: glyph(code), fg: colors.fill });
  const cells: Cell[] = [edge(LEFT_END), space];
  for (const [index, parts] of shown.entries()) {
    if (index > 0) {
      cells.push(space, edge(DIVIDER_CLOSE), edge(DIVIDER_OPEN), space);
    }
    for (const [at, part] of parts.entries()) {
      if (at > 0 && parts[at - 1]?.kind !== "progressIcon") {
        cells.push(space);
      }
      cells.push(...partCells(part, colors, form));
    }
  }
  cells.push(space, edge(RIGHT_END));
  return cells;
}

const blank = (count: number): Cell[] => Array.from({ length: count }, () => ({ char: " " }));

/**
 * The width of drawn characters, in cells of the terminal: the unit of `columns` and of a cut
 * length (R4.1). A wide character in a name takes two cells, and a combining mark takes none.
 */
function widthOf(cells: readonly Cell[]): number {
  let width = 0;
  for (const cell of cells) {
    width += cellsOf(cell.char);
  }
  return width;
}

/** The pills of a group with a gap between two of them. A pill with no cell is left out. */
function groupCells(pills: readonly Pill[], form: Form): Cell[] {
  const drawn = pills.map((pill) => pillCells(pill, form)).filter((cells) => cells.length > 0);
  return drawn.flatMap((cells, index) => (index === 0 ? cells : [...blank(GAP), ...cells]));
}

/** The pills of one row: the left group, the right group, or both (the one-row layout). */
type RowPills = {
  readonly left: readonly Pill[];
  readonly right: readonly Pill[];
};

/** The cells of the pull request number of the row's repo pill, when the form shows it. */
function pullRequestCells(row: RowPills, form: Form): Cell[] {
  const repo = row.left.find((pill): pill is PillOf<"repo"> => pill.id === "repo");
  if (!form.pullRequest || repo?.pullRequest === undefined) {
    return [];
  }
  return [...`#${repo.pullRequest}`].map((letter) => ({
    char: letter,
    fg: PULL_REQUEST_COLOR,
    dim: true,
  }));
}

/**
 * The width that a row needs in a form, without the padding of the one-row layout. With the pull
 * request number the row needs 7 cells more than the number, not the 2 of its gap: the script
 * shows the number only in that room. This is a rule of the measure, not of the draw.
 */
function rowWidth(row: RowPills, form: Form): number {
  const left = widthOf(groupCells(row.left, form));
  const right = widthOf(groupCells(row.right, form));
  const pullRequest = widthOf(pullRequestCells(row, form));
  if (pullRequest > 0 && left > 0) {
    return left + PULL_REQUEST_ROOM + pullRequest + right;
  }
  return left + right + (left > 0 && right > 0 ? GAP : 0);
}

/**
 * The cells of a row in a form: the left group and the pull request number, then the right group.
 * With both groups, spaces fill the row to `columns`, so the right group ends at the right end of
 * the row (the script's one-row layout).
 */
function rowCells(row: RowPills, form: Form, columns: number): Cell[] {
  const leftPills = groupCells(row.left, form);
  const pullRequest = leftPills.length > 0 ? pullRequestCells(row, form) : [];
  const left = pullRequest.length > 0 ? [...leftPills, ...blank(GAP), ...pullRequest] : leftPills;
  const right = groupCells(row.right, form);
  if (left.length === 0 || right.length === 0) {
    return [...left, ...right];
  }
  return [...left, ...blank(Math.max(GAP, columns - widthOf(left) - widthOf(right))), ...right];
}

/**
 * The first levels of a row in their order: the full pills with the pull request number, the full
 * pills, then step 1, step 2 and step 3 (R4.2).
 */
function stepForms(): Form[] {
  const steps = ([0, 1, 2, 3] as const).map((step) => ({ ...fullForm, step }));
  return [{ ...fullForm, pullRequest: true }, ...steps];
}

function withEntry(form: Form, entry: HideEntry): Form {
  switch (entry.kind) {
    case "segments": {
      const hidden = entry.segments.map((segment) => segmentKey(entry.pill, segment));
      return { ...form, hiddenSegments: new Set([...form.hiddenSegments, ...hidden]) };
    }
    case "pill": {
      return { ...form, hiddenPills: new Set([...form.hiddenPills, entry.pill]) };
    }
    default: {
      // The width cut gives a name the cut length 9: 8 cells and the mark `…`, or one cell less
      // before a character of two cells (R4.4, DEC-178, DEC-141 reading 3). That is the least
      // length of a fixed cut, so a name of 9 cells or fewer is not cut.
      return { ...form, cuts: new Map([...form.cuts, [entry.name, leastCutLength]]) };
    }
  }
}

/**
 * All levels of a row in their order: the steps, each entry of the hide order, then each pill
 * hidden whole from the right end of the row (R4.5). At the last level no pill shows.
 */
function rowForms(row: RowPills, order: readonly HideEntry[]): Form[] {
  const forms = stepForms();
  let form = forms.at(-1) ?? fullForm;
  for (const entry of order) {
    form = withEntry(form, entry);
    forms.push(form);
  }
  for (const pill of [...row.left, ...row.right].toReversed()) {
    form = withEntry(form, { kind: "pill", pill: pill.id });
    forms.push(form);
  }
  return forms;
}

function firstFit(row: RowPills, forms: readonly Form[], columns: number): Form | undefined {
  return forms.find((form) => rowWidth(row, form) <= columns);
}

/**
 * The name that the width cut can cut, as the row has it before that cut, or `undefined` when no
 * pill of the row shows it.
 */
function cutNameText(row: RowPills, form: Form, name: CutName): string | undefined {
  for (const pill of [...row.left, ...row.right]) {
    for (const parts of divisions(pill, form)) {
      const part = parts.find((shown) => shown.kind === "text" && shown.cut === name);
      if (part?.kind === "text") {
        return part.text;
      }
    }
  }
  return undefined;
}

/**
 * A cut takes only as much as the row needs (DEC-141 reading 3): each cut name that still shows
 * gets back the room that the row has at its level, up to its length before the width cut. The
 * loop changes `cuts` in place, so each name measures the row with the cuts decided before it.
 */
function cutOnlyAsNeeded(row: RowPills, form: Form, columns: number): Form {
  const cuts = new Map(form.cuts);
  const result: Form = { ...form, cuts };
  for (const [name, cutLength] of [...form.cuts].toReversed()) {
    const text = cutNameText(row, result, name);
    if (text !== undefined) {
      const room = columns - rowWidth(row, result);
      // The longer cut length: the cells that the name takes now, and the room of the row.
      const longerCutLength = cellsOf(cutToCells(text, cutLength)) + room;
      if (cellsOf(text) <= longerCutLength) {
        cuts.delete(name);
      } else {
        cuts.set(name, longerCutLength);
      }
    }
  }
  return result;
}

/** A row that holds no pill: the spacer of the empty row. */
const emptyRow = (): Cell[] => [{ char: SPACER }];

/**
 * The cells of a row at the first level of its order that fits. When no pill fits, the row is the
 * empty row (R4.5).
 */
function layoutRow(row: RowPills, order: readonly HideEntry[], columns: number): Cell[] {
  const forms = rowForms(row, order);
  const form = firstFit(row, forms, columns) ?? forms.at(-1) ?? fullForm;
  const cells = rowCells(row, cutOnlyAsNeeded(row, form, columns), columns);
  return cells.length > 0 ? cells : emptyRow();
}

/**
 * The rows of the statusline at a draw (R4.6, DEC-140). With 4 rows or more: one pill row while
 * the steps make it fit, else the left group and the right group each in a row of its own. With 2
 * or 3 rows: one shared pill row. An empty row follows each pill row, except with 1 row. With 0
 * rows, or a width or a row count that is not a number, nothing.
 */
export function statuslineRows(input: LayoutInput): Cell[][] {
  const { left, right } = input;
  if (!Number.isFinite(input.columns) || !Number.isFinite(input.maxRows)) {
    return [];
  }
  const columns = Math.max(0, Math.floor(input.columns));
  const maxRows = Math.min(MOST_ROWS, Math.max(0, Math.floor(input.maxRows)));
  if (maxRows === 0) {
    return [];
  }
  const both: RowPills = { left, right };
  // The right group moves to a second row only when the rows permit it, both groups have a pill,
  // and step 3 is not enough. Else one shared row takes the hide orders too.
  const oneRowFits = firstFit(both, stepForms(), columns) !== undefined;
  const sharedRow = maxRows < MOST_ROWS || oneRowFits || left.length === 0 || right.length === 0;
  if (sharedRow) {
    // In one shared row the right list goes first, then the left list (DEC-141 reading 9).
    const row = layoutRow(both, [...rightHideOrder, ...leftHideOrder], columns);
    return maxRows === 1 ? [row] : [row, emptyRow()];
  }
  return [
    layoutRow({ left, right: [] }, leftHideOrder, columns),
    emptyRow(),
    layoutRow({ left: [], right }, rightHideOrder, columns),
    emptyRow(),
  ];
}
