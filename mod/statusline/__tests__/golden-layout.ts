// The golden rows of the default look check (SPEC-010 R13) as pills, and the edits that the
// exception table permits on them. `default-look.test.ts` parses the script's rows, applies the
// edits of a case, and draws the rows again by the script's rules (`statusline.ts`, lines 361-383
// and 887-900). This is a helper of the test, not a test file.
import { GLYPH, decodeRow } from "../../../scripts/statusline/golden/golden-file";
import type { GoldenCell, GoldenFile } from "../../../scripts/statusline/golden/golden-file";

export type PillName =
  | "directory"
  | "repo"
  | "model"
  | "context"
  | "usage5h"
  | "usage7d"
  | "usageSpend"
  | "usageCredits";

export type Level = "good" | "warning" | "critical";

/** One division of a pill: the first one, or a segment after a divider with its 4 joint cells. */
type Division = { tag: string; cells: GoldenCell[]; joint: GoldenCell[] };

type GoldenPill = {
  name: PillName;
  /** The round end and the space at the start, and the space and round end at the end. */
  head: GoldenCell[];
  tail: GoldenCell[];
  divisions: Division[];
};

type PillRow = { kind: "pills"; left: GoldenPill[]; aux: GoldenCell[][]; right: GoldenPill[] };
type Row = PillRow | { kind: "spacer" };

/** The rows of a golden file as pills, with the usable width of the row. */
export type Layout = { usable: number; rows: Row[]; separator: GoldenCell[] };

const codeOf = (cell: GoldenCell): number => cell.char.codePointAt(0) ?? 0;
const isGlyph = (cell: GoldenCell, code: number): boolean => codeOf(cell) === code;
const isProgressBar = (cell: GoldenCell): boolean =>
  codeOf(cell) >= GLYPH.progressBarLeft && codeOf(cell) <= GLYPH.progressBarBoth;
/** A cell of a progress icon or of a progress bar. */
const isProgressGlyph = (cell: GoldenCell): boolean =>
  codeOf(cell) >= GLYPH.progressFirst && codeOf(cell) <= GLYPH.progressLast;
const isBlank = (cell: GoldenCell): boolean =>
  cell.char === " " && cell.fg === undefined && cell.bg === undefined && cell.dim === undefined;
const blanks = (count: number): GoldenCell[] =>
  Array.from({ length: count }, () => ({ char: " " }));
const textOf = (cells: readonly GoldenCell[]): string => cells.map((cell) => cell.char).join("");
const SPACER_ROW: readonly GoldenCell[] = [{ char: String.fromCodePoint(GLYPH.spacer) }];

const REPO_ICONS = new Set([
  "nf-dev-git",
  "nf-cod-github",
  "nf-dev-git_branch",
  "nf-custom-folder_git",
  "nf-cod-worktree_small",
  "nf-dev-git_merge",
  "nf-dev-git_compare",
  "nf-dev-git_commit",
]);

const RIGHT_LABELS: Readonly<Record<string, PillName>> = {
  ctx: "context",
  "5h": "usage5h",
  "7d": "usage7d",
  spend: "usageSpend",
  credits: "usageCredits",
};

const RIGHT_PILLS = new Set<PillName>(Object.values(RIGHT_LABELS));

/** The name of a pill from its first division: its icon, else the label after its progress icon. */
function pillName(first: readonly GoldenCell[]): PillName {
  const icon = first.find((cell) => cell.icon !== undefined)?.icon;
  if (icon === "nf-md-folder_outline") {
    return "directory";
  }
  if (icon !== undefined && REPO_ICONS.has(icon)) {
    return "repo";
  }
  const label =
    textOf(first.filter((cell) => !isProgressGlyph(cell)))
      .trim()
      .split(" ")[0] ?? "";
  return RIGHT_LABELS[label] ?? "model";
}

/** The tag of a segment: the name that a hide edit uses for it. */
function segmentTag(pill: PillName, index: number, cells: readonly GoldenCell[]): string {
  const text = textOf(cells).trim();
  if (index === 0) {
    return "main";
  }
  switch (pill) {
    case "repo": {
      return "branch";
    }
    case "model": {
      return text === "fast" ? "fast" : "effort";
    }
    case "usageCredits": {
      return text.startsWith("total") ? "total" : "reloads";
    }
    default: {
      return "reset";
    }
  }
}

function parsePill(cells: GoldenCell[]): GoldenPill {
  const inner = cells.slice(2, -2);
  const divisions: { cells: GoldenCell[]; joint: GoldenCell[] }[] = [{ cells: [], joint: [] }];
  for (let at = 0; at < inner.length; at += 1) {
    const next = inner[at + 1];
    if (next !== undefined && isGlyph(next, GLYPH.dividerClose)) {
      divisions.push({ cells: [], joint: inner.slice(at, at + 4) });
      at += 3;
    } else {
      divisions.at(-1)?.cells.push(inner[at] as GoldenCell);
    }
  }
  const name = pillName(divisions[0]?.cells ?? []);
  return {
    name,
    head: cells.slice(0, 2),
    tail: cells.slice(-2),
    divisions: divisions.map((division, index) => ({
      ...division,
      tag: segmentTag(name, index, division.cells),
    })),
  };
}

function pillCells(pill: GoldenPill): GoldenCell[] {
  return [
    ...pill.head,
    ...pill.divisions.flatMap((division) => [...division.joint, ...division.cells]),
    ...pill.tail,
  ];
}

/** The aux texts are joined with ` · `: split them there, and keep the separator to draw it. */
function auxItems(cells: readonly GoldenCell[], separator: GoldenCell[]): GoldenCell[][] {
  if (cells.length === 0) {
    return [];
  }
  const items: GoldenCell[][] = [[]];
  for (let at = 0; at < cells.length; at += 1) {
    if (cells[at + 1]?.char === "·") {
      separator.splice(0, separator.length, ...cells.slice(at, at + 3));
      items.push([]);
      at += 2;
    } else {
      items.at(-1)?.push(cells[at] as GoldenCell);
    }
  }
  return items;
}

/** A pill row of the script: pills with two blanks between them, the aux texts, the padding. */
function parsePillRow(cells: readonly GoldenCell[], separator: GoldenCell[]): PillRow {
  const row: PillRow = { kind: "pills", left: [], aux: [], right: [] };
  let auxCells: GoldenCell[] = [];
  for (let at = 0; at < cells.length;) {
    const cell = cells[at] as GoldenCell;
    if (isGlyph(cell, GLYPH.leftEnd)) {
      const end = cells.findIndex((next, index) => index > at && isGlyph(next, GLYPH.rightEnd));
      if (end === -1) {
        throw new Error("a pill with no right end");
      }
      const pill = parsePill(cells.slice(at, end + 1));
      (RIGHT_PILLS.has(pill.name) ? row.right : row.left).push(pill);
      at = end + 1;
    } else if (isBlank(cell)) {
      at += 1;
    } else {
      // An aux text runs to the next blank cell (`statusline.ts`, lines 817-885).
      const end = cells.findIndex((next, index) => index > at && isBlank(next));
      auxCells = cells.slice(at, end === -1 ? cells.length : end);
      at += auxCells.length;
    }
  }
  row.aux = auxItems(auxCells, separator);
  return row;
}

/** The rows of a golden file as pills. */
export function parseLayout(golden: GoldenFile): Layout {
  const separator: GoldenCell[] = [];
  const rows = golden.rows.map((runs): Row => {
    const cells = decodeRow(runs);
    return cells.length === 1 && isGlyph(cells[0] as GoldenCell, GLYPH.spacer)
      ? { kind: "spacer" }
      : parsePillRow(cells, separator);
  });
  // The script and the mod both take 4 cells off the terminal width (`statusline.ts`, line 490).
  return { usable: golden.columns - 4, rows, separator };
}

function groupCells(pills: readonly GoldenPill[]): GoldenCell[] {
  return pills.flatMap((pill, index) => [...(index === 0 ? [] : blanks(2)), ...pillCells(pill)]);
}

/** The left group and the aux texts after it. */
function leftCells(row: PillRow, separator: readonly GoldenCell[]): GoldenCell[] {
  const pills = groupCells(row.left);
  if (row.aux.length === 0) {
    return pills;
  }
  const aux = row.aux.flatMap((item, index) => [...(index === 0 ? [] : separator), ...item]);
  return [...pills, ...blanks(2), ...aux];
}

/** The width that a pill row needs with the gap of 2 between its groups. */
function rowWidth(row: PillRow, separator: readonly GoldenCell[]): number {
  const left = leftCells(row, separator).length;
  const right = groupCells(row.right).length;
  return left + right + (left > 0 && right > 0 ? 2 : 0);
}

/** The cells of the rows: with both groups, the padding puts the right group at the right end. */
export function drawLayout(layout: Layout): GoldenCell[][] {
  return layout.rows.map((row) => {
    if (row.kind === "spacer") {
      return [...SPACER_ROW];
    }
    const left = leftCells(row, layout.separator);
    const right = groupCells(row.right);
    if (left.length === 0 || right.length === 0) {
      return [...left, ...right];
    }
    const padding = layout.usable - left.length - right.length;
    if (padding < 2) {
      throw new Error(
        `the edited row needs ${left.length + right.length + 2} cells; it has ${layout.usable}`,
      );
    }
    return [...left, ...blanks(padding), ...right];
  });
}

// ---------------------------------------------------------------------------------------------
// The edits. Each one changes the layout in place, or throws when it finds nothing to change.

/** The colors of the script's levels (`LEVEL_LOOKS`): the fill, and the free progress bar. */
const LEVEL_COLORS: Readonly<Record<Level, { readonly fill: string; readonly free: string }>> = {
  good: { fill: "#ff6b80", free: "#c25161" },
  warning: { fill: "#c4881c", free: "#956715" },
  critical: { fill: "#c9343f", free: "#992830" },
};

/** A progress bar piece with one more round end, on the side where the progress bar breaks. */
function roundEnd(cell: GoldenCell, side: "left" | "right"): GoldenCell {
  const code = codeOf(cell);
  const both = code === GLYPH.progressBarBoth;
  const left = both || code === GLYPH.progressBarLeft || side === "left";
  const right = both || code === GLYPH.progressBarRight || side === "right";
  let piece: number = GLYPH.progressBarMid;
  if (left && right) {
    piece = GLYPH.progressBarBoth;
  } else if (left) {
    piece = GLYPH.progressBarLeft;
  } else if (right) {
    piece = GLYPH.progressBarRight;
  }
  return { ...cell, char: String.fromCodePoint(piece) };
}

const pillRows = (layout: Layout): PillRow[] =>
  layout.rows.filter((row): row is PillRow => row.kind === "pills");

const allPills = (layout: Layout): GoldenPill[] =>
  pillRows(layout).flatMap((row) => [...row.left, ...row.right]);

function onePill(layout: Layout, name: PillName): GoldenPill {
  const pill = allPills(layout).find((candidate) => candidate.name === name);
  if (pill === undefined) {
    throw new Error(`no ${name} pill to edit`);
  }
  return pill;
}

function mapCells(pill: GoldenPill, change: (cell: GoldenCell) => GoldenCell): void {
  pill.head = pill.head.map(change);
  pill.tail = pill.tail.map(change);
  for (const division of pill.divisions) {
    division.joint = division.joint.map(change);
    division.cells = division.cells.map(change);
  }
}

/** The repo pill shows the worktree icon of DEC-122 in the place of `nf-custom-folder_git`. */
export function worktreeIcon(layout: Layout): Layout {
  mapCells(onePill(layout, "repo"), (cell) =>
    cell.icon === "nf-custom-folder_git" ? { ...cell, icon: "nf-cod-worktree_small" } : cell,
  );
  return layout;
}

/** A width step on each pill with a progress bar (R4.2). */
export function applyStep(layout: Layout, step: 1 | 2 | 3): Layout {
  for (const pill of allPills(layout)) {
    for (const division of pill.divisions) {
      const first = division.cells.findIndex((cell) => isProgressBar(cell));
      const last = division.cells.findLastIndex((cell) => isProgressBar(cell));
      if (first === -1) {
        continue;
      }
      // Step 1: the space and the progress value after the progress bar go. Step 3: the space
      // and the progress bar go too.
      division.cells = division.cells.slice(0, step >= 3 ? first - 1 : last + 1);
    }
    if (step >= 2 && pill.name === "usageCredits") {
      for (const division of pill.divisions) {
        if (division.tag === "total") {
          division.cells = division.cells.slice("total ".length);
        } else if (division.tag === "reloads") {
          if (!textOf(division.cells).startsWith("reloads ")) {
            throw new Error("step 2 needs the label reloads: put the reloads label edit first");
          }
          division.cells = division.cells.slice(0, "reloads".length);
        }
      }
    }
  }
  return layout;
}

/** A name that the fixed cut can cut. The width cut of `cutName` does not cut the repo name. */
export type FixedCutTarget = "directory" | "repo" | "branch";

/** Where a name is: its row, its division, and the cell of the division where the name starts. */
function namePlace(
  layout: Layout,
  name: FixedCutTarget,
): { row: PillRow; division: Division; start: number } {
  const pillOfName: PillName = name === "directory" ? "directory" : "repo";
  const row = pillRows(layout).find((candidate) =>
    candidate.left.some((pill) => pill.name === pillOfName),
  );
  const pill = row?.left.find((candidate) => candidate.name === pillOfName);
  const division =
    name === "branch"
      ? pill?.divisions.find((candidate) => candidate.tag === "branch")
      : pill?.divisions[0];
  if (row === undefined || division === undefined) {
    throw new Error(`no ${name} name to cut`);
  }
  // The directory name and the repo name follow an icon and a space; the branch name is the
  // whole segment.
  return { row, division, start: name === "branch" ? 0 : 2 };
}

/** The cell of the mark `…` (U+2026), in the colors of the name. */
const markCell = (letter: GoldenCell): GoldenCell => ({ ...letter, char: "…" });

/**
 * The fixed cut of R4.1 with the defaults: a name longer than 20 cells shows 19 cells and `…`.
 * Each golden name has only characters of one cell.
 */
export function fixedCutName(layout: Layout, name: FixedCutTarget): Layout {
  const { division, start } = namePlace(layout, name);
  const letters = division.cells.slice(start);
  if (letters.length <= 20) {
    throw new Error(`the ${name} name is not longer than 20 cells`);
  }
  division.cells = [
    ...division.cells.slice(0, start),
    ...letters.slice(0, 19),
    markCell(letters[0] as GoldenCell),
  ];
  return layout;
}

/**
 * The width cut of R4.4: a name cut to as much as its row needs, at least 8 cells and `…`
 * (DEC-141, DEC-150, DEC-178). A name that the fixed cut left with a mark loses that mark with
 * the cells that go, so the name has one mark.
 */
export function cutName(layout: Layout, name: "branch" | "directory"): Layout {
  const { row, division, start } = namePlace(layout, name);
  const letters = division.cells.slice(start);
  const excess = rowWidth(row, layout.separator) - layout.usable;
  const keep = Math.max(8, letters.length - excess - 1);
  if (excess <= 0 || letters.length <= keep + 1) {
    throw new Error(`the ${name} name needs no cut here`);
  }
  division.cells = [
    ...division.cells.slice(0, start),
    ...letters.slice(0, keep),
    markCell(letters[0] as GoldenCell),
  ];
  return layout;
}

/** The two pill rows of the script become one pill row and its empty row. */
export function mergeRows(layout: Layout): Layout {
  const [first, , second] = layout.rows;
  if (layout.rows.length !== 4 || first?.kind !== "pills" || second?.kind !== "pills") {
    throw new Error("only the two rows of the script become one row");
  }
  layout.rows = [
    { kind: "pills", left: first.left, aux: first.aux, right: second.right },
    { kind: "spacer" },
  ];
  return layout;
}

export function hideSegment(layout: Layout, name: PillName, segment: string): Layout {
  const pill = onePill(layout, name);
  if (!pill.divisions.some((division) => division.tag === segment)) {
    throw new Error(`no ${segment} segment in the ${name} pill`);
  }
  pill.divisions = pill.divisions.filter((division) => division.tag !== segment);
  return layout;
}

export function hidePill(layout: Layout, name: PillName): Layout {
  onePill(layout, name);
  for (const row of pillRows(layout)) {
    row.left = row.left.filter((pill) => pill.name !== name);
    row.right = row.right.filter((pill) => pill.name !== name);
  }
  return layout;
}

/** Each cell of the pill whose color is a key of `swaps` takes the color of that key. */
function swapColors(pill: GoldenPill, swaps: ReadonlyMap<string, string>): void {
  mapCells(pill, (cell) => {
    const fg = cell.fg === undefined ? undefined : (swaps.get(cell.fg) ?? cell.fg);
    const bg = cell.bg === undefined ? undefined : (swaps.get(cell.bg) ?? cell.bg);
    return { ...cell, ...(fg === undefined ? {} : { fg }), ...(bg === undefined ? {} : { bg }) };
  });
}

/** The context pill in the colors of another level: its fill and its free progress bar. */
export function contextLevel(layout: Layout, from: Level, to: Level): Layout {
  swapColors(
    onePill(layout, "context"),
    new Map([
      [LEVEL_COLORS[from].fill, LEVEL_COLORS[to].fill],
      [LEVEL_COLORS[from].free, LEVEL_COLORS[to].free],
    ]),
  );
  return layout;
}

/**
 * The colors of the level warning (R3.6, DEC-182), each by the color that the script has in its
 * place: the fill, the text and used progress, and the free progress.
 */
const WARNING_COLORS: ReadonlyMap<string, string> = new Map([
  [LEVEL_COLORS.warning.fill, "#f58130"],
  ["#ffe8ee", "#fff1e6"],
  [LEVEL_COLORS.warning.free, "#b85f22"],
]);

/** Each pill at the level warning in the colors of DEC-182. A pill at another level stays. */
export function warningColors(layout: Layout): Layout {
  // The left round end of a pill has the fill of the pill as its color.
  const pills = allPills(layout).filter((pill) => pill.head[0]?.fg === LEVEL_COLORS.warning.fill);
  if (pills.length === 0) {
    throw new Error("no pill at the level warning to color");
  }
  for (const pill of pills) {
    swapColors(pill, WARNING_COLORS);
  }
  return layout;
}

/** The effort segment of the model pill says `medium`, the last step of the chain (DEC-187). */
export function mediumEffort(layout: Layout): Layout {
  const effort = onePill(layout, "model").divisions.find((division) => division.tag === "effort");
  const [first] = effort?.cells ?? [];
  if (effort === undefined || first === undefined) {
    throw new Error("no effort segment to change");
  }
  effort.cells = [..."medium"].map((char) => ({ ...first, char }));
  return layout;
}

/** A break of the context pill's progress bar at a cell edge: round ends on both sides of it. */
export function contextBreak(layout: Layout, edge: number): Layout {
  const division = onePill(layout, "context").divisions[0] as Division;
  const before = division.cells.findIndex((cell) => isProgressBar(cell)) + edge - 1;
  division.cells[before] = roundEnd(division.cells[before] as GoldenCell, "right");
  division.cells[before + 1] = roundEnd(division.cells[before + 1] as GoldenCell, "left");
  return layout;
}

/** The reloads segment says `reloads`, not `auto`. */
export function reloadsLabel(layout: Layout): Layout {
  const reloads = onePill(layout, "usageCredits").divisions.find(
    (division) => division.tag === "reloads",
  );
  if (reloads === undefined || !textOf(reloads.cells).startsWith("auto ")) {
    throw new Error("no auto reload segment to relabel");
  }
  const label = [..."reloads"].map((char) => ({ ...(reloads.cells[0] as GoldenCell), char }));
  reloads.cells = [...label, ...reloads.cells.slice("auto".length)];
  return layout;
}

/** The aux texts of the first pill row, changed. */
function editAux(layout: Layout, change: (aux: GoldenCell[][]) => GoldenCell[][]): Layout {
  const row = pillRows(layout)[0] as PillRow;
  row.aux = change(row.aux);
  return layout;
}

/** No vim mode text. */
export function noVimMode(layout: Layout): Layout {
  return editAux(layout, (aux) => aux.filter((item) => !textOf(item).startsWith("-- ")));
}

/** The pull request number in the color of an open pull request (the script's `WARN_FG`). */
export function pullRequestColor(layout: Layout): Layout {
  return editAux(layout, (aux) =>
    aux.map((item) =>
      textOf(item).startsWith("#") ? item.map((cell) => ({ ...cell, fg: "#dcb464" })) : item,
    ),
  );
}

export function noEmptyRow(layout: Layout): Layout {
  if (layout.rows.at(-1)?.kind !== "spacer") {
    throw new Error("no empty row at the end");
  }
  layout.rows = layout.rows.slice(0, -1);
  return layout;
}

/**
 * The rows of another case, whose account data the script still shows. The script's rows of the
 * two cases must differ only in the named pills, so that the swap cannot hide a difference of
 * another pill.
 */
export function swapRows(layout: Layout, other: Layout, pills: readonly PillName[]): Layout {
  const otherPills = (rows: Layout): string =>
    JSON.stringify(allPills(rows).filter((pill) => !pills.includes(pill.name)));
  if (otherPills(layout) !== otherPills(other)) {
    throw new Error(`the script's rows differ in more than the pills ${pills.join(", ")}`);
  }
  return other;
}
