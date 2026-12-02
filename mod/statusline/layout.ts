// The plain layout of the statusline (SPEC-010 R4): it measures the pills of `pills-left.ts` and
// `pills-right.ts` against the width and the rows that the `StatusLine` site permits, applies the
// three width steps, moves the right group to a second row, applies the hide order of each row,
// and turns the pills into rows of cells. Task 15 turns the cells into the `Box` and `Text` tree;
// the default look check of task 14 compares them with the cells of `~/.claude/statusline.ts`.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Color, CutName, Part, Pill, PillColors, PillId, SegmentId } from "./pill";

/**
 * One cell of a row: one character with its colors, as the script prints it (R13). A cell with no
 * `bg` is on the background of the terminal; a cell with no `fg` has the text color of the
 * terminal.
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
// A cut name keeps 8 characters at least, and ends with `...` (DEC-141 reading 3, DEC-150).
const CUT_KEEP = 8;
const CUT_END = "...";

/**
 * One entry of the hide order of a row (R4.4): segments of a pill go, a pill goes, or a name is
 * cut. An entry for a pill or a segment that does not show changes nothing.
 */
export type HideEntry =
  | {
      readonly kind: "segments";
      readonly pill: PillId;
      readonly segments: readonly SegmentId[];
    }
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
  readonly step: Step;
  readonly hiddenPills: ReadonlySet<PillId>;
  /** Each hidden segment as `<pill>.<segment>`. */
  readonly hiddenSegments: ReadonlySet<string>;
  /** The characters that each cut name keeps before `...`. */
  readonly cuts: ReadonlyMap<CutName, number>;
};

const fullForm: Form = {
  step: 0,
  hiddenPills: new Set(),
  hiddenSegments: new Set(),
  cuts: new Map(),
};

const char = (code: number): string => String.fromCodePoint(code);

/** A fraction from 0 to 1. A value that is not a number is 0 (pill.ts). */
function clamp(fraction: number): number {
  return Number.isNaN(fraction) ? 0 : Math.min(1, Math.max(0, fraction));
}

/** The parts of a division at a step: no progress value from step 1, no progress bar at step 3. */
function partsAt(parts: readonly Part[], form: Form): Part[] {
  return parts.filter(
    (part) =>
      !(part.kind === "progressValue" && form.step >= 1) &&
      !(part.kind === "progressBar" && form.step >= 3),
  );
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
    .filter((segment) => !form.hiddenSegments.has(`${pill.id}.${segment.id}`))
    .map((segment) =>
      partsAt(form.step >= 2 ? (segment.short ?? segment.parts) : segment.parts, form),
    );
  return [partsAt(pill.parts, form), ...segments].filter((parts) => parts.length > 0);
}

/** A name cut to `keep` characters and `...`. A name that is not longer than that stays whole. */
function cutText(text: string, keep: number | undefined): string {
  const letters = [...text];
  if (keep === undefined || letters.length <= keep + CUT_END.length) {
    return text;
  }
  return `${letters.slice(0, keep).join("")}${CUT_END}`;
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
    { char: step > 0 ? char(RING_FILL + step) : " ", fg: colors.progressUsed, bg: colors.fill },
    {
      char: step < RING_STEPS ? char(RING_TRACK + step) : " ",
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
    return { char: char(piece), fg, bg: colors.fill };
  });
}

function textCells(text: string, colors: PillColors): Cell[] {
  return [...text].map((letter) => ({ char: letter, fg: colors.text, bg: colors.fill }));
}

function partCells(part: Part, colors: PillColors, form: Form): Cell[] {
  switch (part.kind) {
    case "icon": {
      const icon = { source: part.source, copy: part.copy };
      return [{ char: char(part.copy), fg: colors.text, bg: colors.fill, icon }];
    }
    case "progressIcon": {
      return progressIconCells(part.fraction, colors);
    }
    case "progressBar": {
      return progressBarCells(part.fraction, part.breaks, colors);
    }
    case "text": {
      const keep = part.cut === undefined ? undefined : form.cuts.get(part.cut);
      return textCells(cutText(part.text, keep), colors);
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
  const edge = (code: number): Cell => ({ char: char(code), fg: colors.fill });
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

/** The cells that a row needs in a form, without the padding of the one-row layout. */
function rowWidth(row: RowPills, form: Form): number {
  const left = groupCells(row.left, form).length;
  const right = groupCells(row.right, form).length;
  return left + right + (left > 0 && right > 0 ? GAP : 0);
}

/**
 * The cells of a row in a form. With both groups, spaces fill the row to `columns`, so the right
 * group ends at the right end of the row (the script's one-row layout).
 */
function rowCells(row: RowPills, form: Form, columns: number): Cell[] {
  const left = groupCells(row.left, form);
  const right = groupCells(row.right, form);
  if (left.length === 0 || right.length === 0) {
    return [...left, ...right];
  }
  return [...left, ...blank(Math.max(GAP, columns - left.length - right.length)), ...right];
}

/** The first levels of a row in their order: the full pills, then step 1, step 2 and step 3. */
function stepForms(): Form[] {
  return ([0, 1, 2, 3] as const).map((step) => ({ ...fullForm, step }));
}

function withEntry(form: Form, entry: HideEntry): Form {
  switch (entry.kind) {
    case "segments": {
      const hidden = entry.segments.map((segment) => `${entry.pill}.${segment}`);
      return { ...form, hiddenSegments: new Set([...form.hiddenSegments, ...hidden]) };
    }
    case "pill": {
      return { ...form, hiddenPills: new Set([...form.hiddenPills, entry.pill]) };
    }
    default: {
      return { ...form, cuts: new Map([...form.cuts, [entry.name, CUT_KEEP]]) };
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

/** The length of the cut name in the row, or `undefined` when no pill of the row shows it. */
function cutNameLength(row: RowPills, form: Form, name: CutName): number | undefined {
  for (const pill of [...row.left, ...row.right]) {
    for (const parts of divisions(pill, form)) {
      const part = parts.find((shown) => shown.kind === "text" && shown.cut === name);
      if (part?.kind === "text") {
        return [...part.text].length;
      }
    }
  }
  return undefined;
}

/**
 * A cut takes only as much as the row needs (DEC-141 reading 3): each cut name that still shows
 * gets back the room that the row has at its level, up to its full length.
 */
function cutOnlyAsNeeded(row: RowPills, form: Form, columns: number): Form {
  const cuts = new Map(form.cuts);
  const result: Form = { ...form, cuts };
  for (const [name, keep] of [...form.cuts].toReversed()) {
    const length = cutNameLength(row, result, name);
    if (length !== undefined) {
      const room = columns - rowWidth(row, result);
      if (length <= keep + CUT_END.length + room) {
        cuts.delete(name);
      } else {
        cuts.set(name, keep + room);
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
 * The rows of the statusline at a draw (R4): one pill row while the steps make it fit, else the
 * left group and the right group each in a row of its own. An empty row follows each pill row.
 */
export function statuslineRows(input: LayoutInput): Cell[][] {
  const { left, right, columns } = input;
  const both: RowPills = { left, right };
  if (
    firstFit(both, stepForms(), columns) !== undefined ||
    left.length === 0 ||
    right.length === 0
  ) {
    // In one shared row the right list goes first, then the left list (DEC-141 reading 9).
    return [layoutRow(both, [...rightHideOrder, ...leftHideOrder], columns), emptyRow()];
  }
  return [
    layoutRow({ left, right: [] }, leftHideOrder, columns),
    emptyRow(),
    layoutRow({ left: [], right }, rightHideOrder, columns),
    emptyRow(),
  ];
}
