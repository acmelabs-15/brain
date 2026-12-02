// The default look check (SPEC-010 R13, DEC-166): with each option at its default, the mod draws
// the same cells as `~/.claude/statusline.ts` for the same input. The golden files hold the cells
// of the script; `bun run statusline:golden` writes them on Peter's machine. This test reads only
// the golden files, so it runs in CI.
//
// Each difference that a decision names is an edit of the golden rows, and each edit belongs to one
// row of the exception table of R13.5. The test applies the edits of a case to the script's rows
// and then compares each cell with the mod's rows. Any other difference fails the test.
import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import path from "node:path";

import { goldenCases, offsetMs } from "../../../scripts/statusline/golden/cases";
import type { CaseLimit, GoldenCase } from "../../../scripts/statusline/golden/cases";
import { decodeRow, encodeRow } from "../../../scripts/statusline/golden/golden-file";
import type { GoldenCell, GoldenFile } from "../../../scripts/statusline/golden/golden-file";
import { accountCredits, weeklyLimitOfModel } from "../account";
import { freshFigures } from "../account-file";
import type { AccountFileData, UsageLimit } from "../account-file";
import type { EffortSources } from "../effort";
import { parseNameList } from "../icons";
import { statuslineRows } from "../layout";
import type { Cell } from "../layout";
import { leftPills } from "../pills-left";
import type { RepoInput } from "../pills-left";
import { rightPills } from "../pills-right";
import type { AccountFigures, RateLimit } from "../pills-right";

const GOLDEN_DIR = path.join(import.meta.dir, "golden");

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

const goldenFiles = new Map<string, GoldenFile>(
  await Promise.all(
    readdirSync(GOLDEN_DIR)
      .filter((file) => file.endsWith(".json"))
      .map(async (file): Promise<[string, GoldenFile]> => {
        const golden = (await Bun.file(path.join(GOLDEN_DIR, file)).json()) as GoldenFile;
        return [file.replace(/\.json$/u, ""), golden];
      }),
  ),
);

function goldenOf(id: string): GoldenFile {
  const golden = goldenFiles.get(id);
  if (golden === undefined) {
    throw new Error(`no golden file for the case ${id}: run bun run statusline:golden`);
  }
  return golden;
}

// ---------------------------------------------------------------------------------------------
// The exception table of R13.5. Each edit of the golden rows belongs to one row.

const exceptionTable = {
  worktreeIcon: {
    text: "A linked worktree shows nf-cod-worktree_small",
    decisions: ["DEC-122"],
  },
  contextSmallWindow: {
    text: "The context pill on a small window: warning from 50 %, critical from 80 %",
    decisions: ["DEC-138"],
  },
  reloadsLabel: {
    text: "The reloads segment has the label reloads, not auto",
    decisions: ["DEC-133", "DEC-163"],
  },
  noVimNoReviewState: {
    text: "No vim mode text; the pull request number has no review state",
    decisions: ["DEC-127"],
  },
  noLoginNoUsageCreditsPill: {
    text: "No usage credits pill for a person with no login",
    decisions: ["DEC-157"],
  },
  creditsTwoHours: {
    text: "Credits amounts stay for 2 hours, not 1",
    decisions: ["DEC-157"],
  },
  stepsAndHideOrder: {
    text: "The steps and the hide order in a narrow row",
    decisions: ["DEC-133", "DEC-140", "DEC-141", "DEC-150", "DEC-167"],
  },
  lowTerminalRows: {
    text: "The rows in a low terminal",
    decisions: ["DEC-140", "DEC-161"],
  },
  noEffortBeforeFirstTurn: {
    text: "No effort segment before the first turn when no source gives one",
    decisions: ["DEC-151"],
  },
} as const;

type ExceptionId = keyof typeof exceptionTable;

type PillName =
  | "directory"
  | "repo"
  | "model"
  | "context"
  | "usage5h"
  | "usage7d"
  | "usageSpend"
  | "usageCredits";

type Level = "good" | "warning" | "critical";

/** One edit of the golden rows: what a decision changes in the script's look. */
type Edit =
  /** The icon of a linked worktree is `nf-cod-worktree_small`, not `nf-custom-folder_git`. */
  | { readonly op: "worktreeIcon" }
  /** The context pill takes the colors of another level. */
  | { readonly op: "contextLevel"; readonly from: Level; readonly to: Level }
  /** The progress bar of the context pill breaks at one more cell edge, a limit of DEC-138. */
  | { readonly op: "contextBreak"; readonly edge: number }
  /** The reloads segment says `reloads`, not `auto`. */
  | { readonly op: "reloadsLabel" }
  /** No vim mode text. */
  | { readonly op: "noVimMode" }
  /** The pull request number in the color of an open pull request, whatever its review state. */
  | { readonly op: "pullRequestColor" }
  /** No usage credits pill. */
  | { readonly op: "noUsageCreditsPill" }
  /** The rows of a case whose credits amounts are new: the mod keeps them for 2 hours. */
  | { readonly op: "freshCredits"; readonly golden: string }
  /** The two rows of the script become one row, because the steps make it fit. */
  | { readonly op: "oneRow" }
  /** Each pill with a progress bar at a width step. */
  | { readonly op: "step"; readonly step: 1 | 2 | 3 }
  | { readonly op: "hideSegment"; readonly pill: PillName; readonly segment: string }
  | { readonly op: "hidePill"; readonly pill: PillName }
  /** A name cut with `...`, by as much as its row needs. */
  | { readonly op: "cut"; readonly name: "branch" | "directory" }
  /** The two rows of the script become one shared row, because the rows permit only one. */
  | { readonly op: "sharedRow" }
  /** No empty row after the pill row. */
  | { readonly op: "noEmptyRow" }
  /** No row at all. */
  | { readonly op: "noRows" }
  /** No effort segment. */
  | { readonly op: "noEffortSegment" };

/** The row of the exception table that each edit belongs to. */
const exceptionOfEdit: Readonly<Record<Edit["op"], ExceptionId>> = {
  worktreeIcon: "worktreeIcon",
  contextLevel: "contextSmallWindow",
  contextBreak: "contextSmallWindow",
  reloadsLabel: "reloadsLabel",
  noVimMode: "noVimNoReviewState",
  pullRequestColor: "noVimNoReviewState",
  noUsageCreditsPill: "noLoginNoUsageCreditsPill",
  freshCredits: "creditsTwoHours",
  oneRow: "stepsAndHideOrder",
  step: "stepsAndHideOrder",
  hideSegment: "stepsAndHideOrder",
  hidePill: "stepsAndHideOrder",
  cut: "stepsAndHideOrder",
  sharedRow: "lowTerminalRows",
  noEmptyRow: "lowTerminalRows",
  noRows: "lowTerminalRows",
  noEffortSegment: "noEffortBeforeFirstTurn",
};

const reloads: Edit = { op: "reloadsLabel" };
const step3: Edit = { op: "step", step: 3 };
/** The hide order of the right row up to the usage pill 7d (DEC-133 rule 4, DEC-167). */
const rightOrder: readonly Edit[] = [
  { op: "hideSegment", pill: "usageCredits", segment: "reloads" },
  { op: "hideSegment", pill: "usageCredits", segment: "total" },
  { op: "hidePill", pill: "usageCredits" },
  { op: "hideSegment", pill: "usageSpend", segment: "reset" },
  { op: "hidePill", pill: "usageSpend" },
  { op: "hideSegment", pill: "usage7d", segment: "reset" },
  { op: "hidePill", pill: "usage7d" },
];

/**
 * The edits of each case, in order. A case that is not here has none: its cells are the script's.
 * Each usage credits pill with auto reload needs `reloadsLabel` before a width step.
 */
const editsOfCase: Readonly<Record<string, readonly Edit[]>> = {
  "all-pills": [reloads],
  "repo-main-github": [reloads],
  "repo-main-other-host": [reloads],
  "repo-branch-other-host": [reloads],
  "repo-worktree": [{ op: "worktreeIcon" }, reloads],
  "repo-detached": [reloads],
  "repo-merge": [reloads],
  "repo-rebase": [reloads],
  "repo-bisect": [reloads],
  "repo-cherry-pick": [reloads],
  "repo-revert": [reloads],
  "repo-none": [reloads],
  "repo-pull-request": [reloads],
  "repo-pull-request-review-vim": [{ op: "noVimMode" }, { op: "pullRequestColor" }, reloads],
  "model-effort-saved": [reloads],
  "model-effort-none": [{ op: "noEffortSegment" }, reloads],
  "model-no-effort": [reloads],
  "level-context-warning": [reloads],
  "level-context-critical": [reloads],
  // 40k of 200k: good on both sides, but the bar breaks at the limits of DEC-138 (cells 5 and 8).
  "level-context-small-good": [
    { op: "contextBreak", edge: 5 },
    { op: "contextBreak", edge: 8 },
    reloads,
  ],
  // 120k of 200k: the script is good below 70 %; the mod has warning from 50 %.
  "level-context-small-warning": [
    { op: "contextLevel", from: "good", to: "warning" },
    { op: "contextBreak", edge: 8 },
    reloads,
  ],
  // 170k of 200k: the script has warning below 90 %; the mod has critical from 80 %.
  "level-context-small-critical": [
    { op: "contextLevel", from: "warning", to: "critical" },
    reloads,
  ],
  "level-usage-warning": [reloads],
  "level-empty-and-full": [reloads],
  "context-no-window": [reloads],
  "model-weekly-limit": [reloads],
  "level-credits-warning": [reloads],
  "level-credits-critical": [reloads],
  "credits-auto-reload-no-limit": [reloads],
  "credits-no-login": [{ op: "noUsageCreditsPill" }],
  "fast-mode": [reloads],
  // The script drops the amounts after 1 hour; the mod shows them as the script does when new.
  "account-credits-90-minutes": [{ op: "freshCredits", golden: "all-pills" }, reloads],
  "width-pull-request-goes": [reloads],
  "width-step-1": [reloads, { op: "oneRow" }, { op: "step", step: 1 }],
  "width-step-2": [reloads, { op: "oneRow" }, { op: "step", step: 2 }],
  "width-step-3": [reloads, { op: "oneRow" }, step3],
  "two-rows-right-step-1": [reloads, { op: "step", step: 1 }],
  "two-rows-right-step-2": [reloads, { op: "step", step: 2 }],
  "two-rows-right-step-3": [reloads, step3],
  "right-hide-credits-segments": [reloads, step3, ...rightOrder.slice(0, 2)],
  "right-hide-credits-pill": [reloads, step3, ...rightOrder.slice(0, 3)],
  "right-hide-spend-reset": [reloads, step3, ...rightOrder.slice(0, 4)],
  "right-hide-spend-pill": [reloads, step3, ...rightOrder.slice(0, 5)],
  "right-hide-7d-reset": [reloads, step3, ...rightOrder.slice(0, 6)],
  "right-hide-7d-pill": [reloads, step3, ...rightOrder],
  // Right row: after its hide order the usage pill 5h goes whole (R4.5). Left row: the effort
  // segment goes; the directory name `app` is too short to cut.
  "hide-from-the-right-end": [
    reloads,
    step3,
    ...rightOrder,
    { op: "hidePill", pill: "usage5h" },
    { op: "hideSegment", pill: "model", segment: "effort" },
  ],
  "left-cut-branch": [{ op: "cut", name: "branch" }],
  "left-hide-branch": [{ op: "hideSegment", pill: "repo", segment: "branch" }],
  "left-cut-directory": [
    { op: "hideSegment", pill: "repo", segment: "branch" },
    { op: "cut", name: "directory" },
  ],
  "left-hide-effort": [
    { op: "hideSegment", pill: "repo", segment: "branch" },
    { op: "hideSegment", pill: "model", segment: "effort" },
    { op: "cut", name: "directory" },
  ],
  // One shared row (DEC-140 rule 3): the right list goes first (DEC-141 reading 9).
  "rows-3": [{ op: "sharedRow" }, reloads, step3, ...rightOrder.slice(0, 6)],
  "rows-1": [{ op: "sharedRow" }, reloads, step3, ...rightOrder.slice(0, 6), { op: "noEmptyRow" }],
  "rows-0": [{ op: "noRows" }],
};

// ---------------------------------------------------------------------------------------------
// The mod's rows for a case: the same inputs, through the pill functions and the layout.

/** The clock of the mod: the offsets of a case count from it, as the capture counts from its clock. */
const NOW = Date.parse("2026-12-01T12:00:00Z");

const resetsAt = (limit: CaseLimit): string | undefined =>
  limit.resetMinutes === undefined
    ? undefined
    : new Date(NOW + offsetMs(limit.resetMinutes)).toISOString();

const usageLimit = (limit: CaseLimit | undefined): UsageLimit | undefined =>
  limit === undefined
    ? undefined
    : {
        percentUsed: limit.percent,
        ...(resetsAt(limit) === undefined ? {} : { resetsAt: resetsAt(limit) }),
      };

/**
 * The shared account file that holds the account data of the case, as the mod saves it (R6.5):
 * the usage answer with the credits used and the weekly limits, and the credits answer.
 */
function accountFile(entry: GoldenCase): AccountFileData {
  const { account } = entry;
  if (account === undefined) {
    return { usage: {}, credits: {} };
  }
  const { credits } = account;
  return {
    usage: {
      answeredAt: NOW - offsetMs(account.usageAgeMinutes ?? account.ageMinutes),
      figures: {
        fiveHour: usageLimit(account.fiveHour),
        sevenDay: usageLimit(account.sevenDay),
        models: (account.models ?? []).map((limit) => ({
          ...usageLimit(limit),
          percentUsed: limit.percent,
          modelName: limit.name,
        })),
        ...(credits === undefined
          ? {}
          : {
              extraUsage: {
                enabled: true,
                usedUsd: credits.usedUsd,
                ...(credits.monthlyLimitUsd === undefined
                  ? {}
                  : { monthlyLimitUsd: credits.monthlyLimitUsd }),
              },
              creditsLeftUsd: credits.leftUsd,
            }),
      },
    },
    credits:
      credits === undefined
        ? {}
        : {
            answeredAt: NOW - offsetMs(account.ageMinutes),
            figures: {
              leftUsd: credits.leftUsd,
              ...(credits.autoReloadUsd === undefined
                ? {}
                : { autoReloadUsd: credits.autoReloadUsd }),
            },
          },
  };
}

/** The effort sources of the case (R2.3). */
function effortSources(entry: GoldenCase): EffortSources {
  const { effort, effortSource, id } = entry.model;
  switch (effortSource ?? "turn") {
    case "turn": {
      return { turnStep: effort === undefined ? {} : { effort } };
    }
    case "saved": {
      return { savedSettings: { [id]: { effortLevel: effort } } };
    }
    default: {
      return {};
    }
  }
}

function repoInput(entry: GoldenCase, golden: GoldenFile): RepoInput | undefined {
  const facts = golden.git;
  if (facts === undefined) {
    return undefined;
  }
  const number = entry.git?.pullRequest?.number;
  return {
    root: `/work/${entry.directory}`,
    mainRoot: `/work/${facts.mainFolder}`,
    branch: facts.branch,
    revision: facts.revision,
    defaultBranch: null,
    remote: facts.remote,
    markers: facts.markers as RepoInput["markers"],
    ...(facts.savedHead === undefined ? {} : { savedHead: facts.savedHead }),
    ...(number === undefined ? {} : { pullRequest: number }),
  };
}

/** The `rateLimits` of `$.session.usage()` for the case. */
function rateLimits(entry: GoldenCase): RateLimit[] {
  const kinds = [
    ["five_hour", entry.rateLimits?.fiveHour],
    ["seven_day", entry.rateLimits?.sevenDay],
    ["spend_limit", entry.rateLimits?.spend],
  ] as const;
  return kinds.flatMap(([kind, limit]) => {
    const figure = usageLimit(limit);
    return figure === undefined ? [] : [{ kind, ...figure }];
  });
}

/** The name of an icon code: the first name of the list with that code. */
const nameOfCode = new Map<number, string>();
for (const [name, code] of names.codeOfName) {
  if (!nameOfCode.has(code)) {
    nameOfCode.set(code, name);
  }
}

/** The same icon under the first of its names, so that two names of one code compare equal. */
function iconName(name: string): string {
  const code = names.codeOfName.get(name);
  return code === undefined ? name : (nameOfCode.get(code) ?? name);
}

function modCell(cell: Cell): GoldenCell {
  const colors = {
    ...(cell.fg === undefined ? {} : { fg: cell.fg }),
    ...(cell.bg === undefined ? {} : { bg: cell.bg }),
  };
  if (cell.icon !== undefined) {
    const name = nameOfCode.get(cell.icon.source) ?? `U+${cell.icon.source.toString(16)}`;
    // The golden form has no dim icon: the script draws none. A dim icon of the mod gets another
    // name, so that it differs from each golden icon.
    return { char: "", icon: cell.dim === true ? `${name} (dim)` : name, ...colors };
  }
  return { char: cell.char, ...colors, ...(cell.dim === true ? { dim: true as const } : {}) };
}

/** The rows that the mod draws for the case, with each option at its default. */
function modRows(entry: GoldenCase, golden: GoldenFile): GoldenCell[][] {
  const data = accountFile(entry);
  const usage = freshFigures(data, "usage", NOW);
  const credits = freshFigures(data, "credits", NOW);
  const limits = rateLimits(entry);
  const account: AccountFigures | undefined =
    entry.account === undefined
      ? undefined
      : {
          fiveHour: usage?.fiveHour,
          sevenDay: usage?.sevenDay,
          credits: accountCredits(usage, credits),
        };
  // R6.4: the weekly limit of the model from the account data, else `seven_day` of `rateLimits`.
  const weekly =
    (usage === undefined ? undefined : weeklyLimitOfModel(usage, entry.model.id)) ??
    limits.find((limit) => limit.kind === "seven_day");
  const left = leftPills({
    directory: `/work/${entry.directory}`,
    repo: repoInput(entry, golden),
    model: {
      id: entry.model.id,
      name: entry.model.name,
      effort: effortSources(entry),
      fast: entry.model.fast === true,
      ...(weekly === undefined ? {} : { weeklyPercent: weekly.percentUsed }),
    },
    options: {},
    names,
  });
  const right = rightPills({
    context: {
      tokens: entry.context.tokens,
      window: entry.context.window,
      ...(entry.context.window > 0
        ? { percent: (entry.context.tokens / entry.context.window) * 100 }
        : {}),
    },
    rateLimits: limits,
    account,
    extraUsageDisabledReason: entry.extraUsageOffReason,
    hasLogin: entry.hasLogin ?? true,
    now: NOW,
    options: {},
    names,
  });
  // The script and the mod both take 4 cells off the terminal width (`statusline.ts`, line 490).
  const rows = statuslineRows({
    left,
    right,
    columns: golden.columns - 4,
    maxRows: entry.maxRows ?? 5,
  });
  return rows.map((row) => row.map((cell) => modCell(cell)));
}

// ---------------------------------------------------------------------------------------------
// The golden rows as pills, so that an edit can change a pill and the rows can be drawn again by
// the script's rules (`statusline.ts`, lines 361-383 and 887-900).

const LEFT_END = "\u{E0B6}";
const RIGHT_END = "\u{E0B4}";
const DIVIDER_CLOSE = "\u{E0D6}";
const SPACER = "\u{2800}";
const codeOf = (cell: GoldenCell): number => cell.char.codePointAt(0) ?? 0;
/** A piece of a progress bar: U+16D8 to U+16DB. */
const isBar = (cell: GoldenCell): boolean => codeOf(cell) >= 0x16_d8 && codeOf(cell) <= 0x16_db;
/** A part of a progress icon or of a progress bar: the Runic codes U+16A0 to U+16DF. */
const isRunic = (cell: GoldenCell): boolean => codeOf(cell) >= 0x16_a0 && codeOf(cell) <= 0x16_df;
const isBlank = (cell: GoldenCell): boolean =>
  cell.char === " " && cell.fg === undefined && cell.bg === undefined && cell.dim === undefined;
const blanks = (count: number): GoldenCell[] =>
  Array.from({ length: count }, () => ({ char: " " }));
const textOf = (cells: readonly GoldenCell[]): string => cells.map((cell) => cell.char).join("");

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
type Layout = { usable: number; rows: Row[]; separator: GoldenCell[] };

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

const RIGHT_WORDS: Readonly<Record<string, PillName>> = {
  ctx: "context",
  "5h": "usage5h",
  "7d": "usage7d",
  spend: "usageSpend",
  credits: "usageCredits",
};

const RIGHT_PILLS = new Set<PillName>(Object.values(RIGHT_WORDS));

/** The name of a pill from its first division: its icon, else the label after its ring. */
function pillName(first: readonly GoldenCell[]): PillName {
  const icon = first.find((cell) => cell.icon !== undefined)?.icon;
  if (icon === "nf-md-folder_outline") {
    return "directory";
  }
  if (icon !== undefined && REPO_ICONS.has(icon)) {
    return "repo";
  }
  const word =
    textOf(first.filter((cell) => !isRunic(cell)))
      .trim()
      .split(" ")[0] ?? "";
  return RIGHT_WORDS[word] ?? "model";
}

/** The tag of a segment: the name that a hide entry uses for it. */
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
  const parts: { cells: GoldenCell[]; joint: GoldenCell[] }[] = [{ cells: [], joint: [] }];
  for (let at = 0; at < inner.length; at += 1) {
    if (inner[at + 1]?.char === DIVIDER_CLOSE) {
      parts.push({ cells: [], joint: inner.slice(at, at + 4) });
      at += 3;
    } else {
      parts.at(-1)?.cells.push(inner[at] as GoldenCell);
    }
  }
  const name = pillName(parts[0]?.cells ?? []);
  return {
    name,
    head: cells.slice(0, 2),
    tail: cells.slice(-2),
    divisions: parts.map((part, index) => ({ ...part, tag: segmentTag(name, index, part.cells) })),
  };
}

function pillCells(pill: GoldenPill): GoldenCell[] {
  return [
    ...pill.head,
    ...pill.divisions.flatMap((division) => [...division.joint, ...division.cells]),
    ...pill.tail,
  ];
}

/** A pill row of the script: pills with two blanks between them, the aux texts, the padding. */
function parsePillRow(cells: readonly GoldenCell[], separator: GoldenCell[]): PillRow {
  const row: PillRow = { kind: "pills", left: [], aux: [], right: [] };
  let auxCells: GoldenCell[] = [];
  for (let at = 0; at < cells.length;) {
    const cell = cells[at] as GoldenCell;
    if (cell.char === LEFT_END) {
      const end = cells.findIndex((next, index) => index > at && next.char === RIGHT_END);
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
  // The aux texts are joined with ` · `: split them there, and keep the separator to draw it.
  const items: GoldenCell[][] = [[]];
  for (let at = 0; at < auxCells.length; at += 1) {
    if (auxCells[at + 1]?.char === "·") {
      separator.splice(0, separator.length, ...auxCells.slice(at, at + 3));
      items.push([]);
      at += 2;
    } else {
      items.at(-1)?.push(auxCells[at] as GoldenCell);
    }
  }
  row.aux = auxCells.length === 0 ? [] : items;
  return row;
}

function parseLayout(golden: GoldenFile): Layout {
  const separator: GoldenCell[] = [];
  const rows = golden.rows.map((runs): Row => {
    const cells = decodeRow(runs);
    return cells.length === 1 && cells[0]?.char === SPACER
      ? { kind: "spacer" }
      : parsePillRow(cells, separator);
  });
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
function drawLayout(layout: Layout): GoldenCell[][] {
  return layout.rows.map((row) => {
    if (row.kind === "spacer") {
      return [{ char: SPACER }];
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
// The edits.

/** The colors of the script's levels (`LEVEL_LOOKS`): the fill and the free part of the bar. */
const LEVEL_COLORS: Readonly<Record<Level, { readonly fill: string; readonly free: string }>> = {
  good: { fill: "#ff6b80", free: "#c25161" },
  warning: { fill: "#c4881c", free: "#956715" },
  critical: { fill: "#c9343f", free: "#992830" },
};

// The bar pieces, by their round ends (`statusline.ts`, lines 283-286).
const BAR_LEFT = 0x16_d8;
const BAR_MID = 0x16_d9;
const BAR_RIGHT = 0x16_da;
const BAR_BOTH = 0x16_db;

/** A bar piece with one more round end, on the side where the bar breaks. */
function roundEnd(cell: GoldenCell, side: "left" | "right"): GoldenCell {
  const code = cell.char.codePointAt(0) ?? 0;
  const left = code === BAR_LEFT || code === BAR_BOTH || side === "left";
  const right = code === BAR_RIGHT || code === BAR_BOTH || side === "right";
  let piece = BAR_MID;
  if (left && right) {
    piece = BAR_BOTH;
  } else if (left) {
    piece = BAR_LEFT;
  } else if (right) {
    piece = BAR_RIGHT;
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

function removePill(layout: Layout, name: PillName): void {
  for (const row of pillRows(layout)) {
    row.left = row.left.filter((pill) => pill.name !== name);
    row.right = row.right.filter((pill) => pill.name !== name);
  }
}

/** A width step on each pill with a progress bar (R4.2). */
function applyStep(layout: Layout, step: 1 | 2 | 3): Layout {
  for (const pill of allPills(layout)) {
    for (const division of pill.divisions) {
      const first = division.cells.findIndex((cell) => isBar(cell));
      const last = division.cells.findLastIndex((cell) => isBar(cell));
      if (first === -1) {
        continue;
      }
      // Step 1: the space and the progress value after the bar go. Step 3: the space and the bar go.
      division.cells = division.cells.slice(0, step >= 3 ? first - 1 : last + 1);
    }
    if (step >= 2 && pill.name === "usageCredits") {
      for (const division of pill.divisions) {
        const text = textOf(division.cells);
        if (division.tag === "total") {
          division.cells = division.cells.slice("total ".length);
        } else if (division.tag === "reloads") {
          if (!text.startsWith("reloads ")) {
            throw new Error("step 2 needs the label reloads: put reloadsLabel first");
          }
          division.cells = division.cells.slice(0, "reloads".length);
        }
      }
    }
  }
  return layout;
}

/** Cuts a name to as much as its row needs, at least 8 characters and `...` (DEC-141, DEC-150). */
function cutName(layout: Layout, name: "branch" | "directory"): Layout {
  const row = pillRows(layout).find((candidate) =>
    candidate.left.some((pill) => pill.name === (name === "branch" ? "repo" : "directory")),
  );
  const pill = row?.left.find(
    (candidate) => candidate.name === (name === "branch" ? "repo" : "directory"),
  );
  if (row === undefined || pill === undefined) {
    throw new Error(`no ${name} name to cut`);
  }
  const division =
    name === "branch" ? pill.divisions.find((part) => part.tag === "branch") : pill.divisions[0];
  if (division === undefined) {
    throw new Error(`no ${name} name to cut`);
  }
  // The directory name follows its icon and a space; the branch name is the whole segment.
  const start = name === "directory" ? 2 : 0;
  const letters = division.cells.slice(start);
  const excess = rowWidth(row, layout.separator) - layout.usable;
  const keep = Math.max(8, letters.length - excess - 3);
  if (excess <= 0 || letters.length <= keep + 3) {
    throw new Error(`the ${name} name needs no cut here`);
  }
  const dots = Array.from({ length: 3 }, () => ({ ...(letters[0] as GoldenCell), char: "." }));
  division.cells = [...division.cells.slice(0, start), ...letters.slice(0, keep), ...dots];
  return layout;
}

function mergeRows(layout: Layout): Layout {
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

function hideSegment(layout: Layout, name: PillName, segment: string): Layout {
  const pill = onePill(layout, name);
  if (!pill.divisions.some((part) => part.tag === segment)) {
    throw new Error(`no ${segment} segment in the ${name} pill`);
  }
  pill.divisions = pill.divisions.filter((part) => part.tag !== segment);
  return layout;
}

function hidePill(layout: Layout, name: PillName): Layout {
  onePill(layout, name);
  removePill(layout, name);
  return layout;
}

/** The context pill in the colors of another level: its fill and the free part of its bar. */
function contextLevel(layout: Layout, from: Level, to: Level): Layout {
  const swaps = new Map([
    [LEVEL_COLORS[from].fill, LEVEL_COLORS[to].fill],
    [LEVEL_COLORS[from].free, LEVEL_COLORS[to].free],
  ]);
  mapCells(onePill(layout, "context"), (cell) => {
    const fg = cell.fg === undefined ? undefined : (swaps.get(cell.fg) ?? cell.fg);
    const bg = cell.bg === undefined ? undefined : (swaps.get(cell.bg) ?? cell.bg);
    return { ...cell, ...(fg === undefined ? {} : { fg }), ...(bg === undefined ? {} : { bg }) };
  });
  return layout;
}

/** A break of the context pill's bar at a cell edge: round ends on both sides of the edge. */
function contextBreak(layout: Layout, edge: number): Layout {
  const division = onePill(layout, "context").divisions[0] as Division;
  const before = division.cells.findIndex((cell) => isBar(cell)) + edge - 1;
  division.cells[before] = roundEnd(division.cells[before] as GoldenCell, "right");
  division.cells[before + 1] = roundEnd(division.cells[before + 1] as GoldenCell, "left");
  return layout;
}

function reloadsLabel(layout: Layout): Layout {
  const division = onePill(layout, "usageCredits").divisions.find((part) => part.tag === "reloads");
  if (division === undefined || !textOf(division.cells).startsWith("auto ")) {
    throw new Error("no auto reload segment to relabel");
  }
  const label = [..."reloads"].map((char) => ({ ...(division.cells[0] as GoldenCell), char }));
  division.cells = [...label, ...division.cells.slice("auto".length)];
  return layout;
}

/** The aux texts of the first pill row, changed. */
function editAux(layout: Layout, change: (aux: GoldenCell[][]) => GoldenCell[][]): Layout {
  const row = pillRows(layout)[0] as PillRow;
  row.aux = change(row.aux);
  return layout;
}

function noEmptyRow(layout: Layout): Layout {
  if (layout.rows.at(-1)?.kind !== "spacer") {
    throw new Error("no empty row at the end");
  }
  layout.rows = layout.rows.slice(0, -1);
  return layout;
}

/**
 * The rows of a case whose credits amounts are new. The script's rows of the two cases must differ
 * only in the usage credits pill, so that the swap cannot hide a difference of another pill.
 */
function freshCredits(layout: Layout, golden: string): Layout {
  const fresh = parseLayout(goldenOf(golden));
  const otherPills = (rows: Layout): string =>
    JSON.stringify(allPills(rows).filter((pill) => pill.name !== "usageCredits"));
  if (otherPills(layout) !== otherPills(fresh)) {
    throw new Error(`the script's rows of ${golden} differ in more than the usage credits pill`);
  }
  return fresh;
}

/** How each edit changes the rows. */
const editHandlers: {
  readonly [Op in Edit["op"]]: (layout: Layout, edit: Extract<Edit, { readonly op: Op }>) => Layout;
} = {
  worktreeIcon: (layout) => {
    mapCells(onePill(layout, "repo"), (cell) =>
      cell.icon === "nf-custom-folder_git" ? { ...cell, icon: "nf-cod-worktree_small" } : cell,
    );
    return layout;
  },
  contextLevel: (layout, edit) => contextLevel(layout, edit.from, edit.to),
  contextBreak: (layout, edit) => contextBreak(layout, edit.edge),
  reloadsLabel: (layout) => reloadsLabel(layout),
  noVimMode: (layout) =>
    editAux(layout, (aux) => aux.filter((item) => !textOf(item).startsWith("-- "))),
  pullRequestColor: (layout) =>
    editAux(layout, (aux) =>
      aux.map((item) =>
        textOf(item).startsWith("#") ? item.map((cell) => ({ ...cell, fg: "#dcb464" })) : item,
      ),
    ),
  noUsageCreditsPill: (layout) => hidePill(layout, "usageCredits"),
  freshCredits: (layout, edit) => freshCredits(layout, edit.golden),
  oneRow: (layout) => mergeRows(layout),
  step: (layout, edit) => applyStep(layout, edit.step),
  hideSegment: (layout, edit) => hideSegment(layout, edit.pill, edit.segment),
  hidePill: (layout, edit) => hidePill(layout, edit.pill),
  cut: (layout, edit) => cutName(layout, edit.name),
  sharedRow: (layout) => mergeRows(layout),
  noEmptyRow: (layout) => noEmptyRow(layout),
  noRows: (layout) => ({ ...layout, rows: [] }),
  noEffortSegment: (layout) => hideSegment(layout, "model", "effort"),
};

function applyEdit(layout: Layout, edit: Edit): Layout {
  const handler = editHandlers[edit.op] as (layout: Layout, edit: Edit) => Layout;
  return handler(layout, edit);
}

/**
 * The script's rows with the edits of the case: what the decisions say the mod draws. An edit that
 * changes nothing is an error in the case, not a pass.
 */
function expectedRows(golden: GoldenFile, edits: readonly Edit[]): GoldenCell[][] {
  const cells = golden.rows.map((runs) => decodeRow(runs));
  if (edits.length === 0) {
    return cells;
  }
  let layout = parseLayout(golden);
  for (const edit of edits) {
    const before = JSON.stringify(layout);
    layout = applyEdit(layout, edit);
    if (JSON.stringify(layout) === before) {
      throw new Error(`the edit ${JSON.stringify(edit)} changes nothing in ${golden.id}`);
    }
  }
  return drawLayout(layout);
}

/** The rows as runs, with each icon under the first of its names: the form that the test compares. */
function comparable(rows: readonly (readonly GoldenCell[])[]): string[][] {
  return rows.map((row) =>
    encodeRow(
      row.map((cell) => (cell.icon === undefined ? cell : { ...cell, icon: iconName(cell.icon) })),
    ),
  );
}

// ---------------------------------------------------------------------------------------------

describe("default look check (R13)", () => {
  test("each case has its golden file, at the width of the case, and each golden file has its case", () => {
    expect([...goldenFiles.keys()].toSorted()).toEqual(
      goldenCases.map((entry) => entry.id).toSorted(),
    );
    for (const entry of goldenCases) {
      expect({ id: entry.id, columns: goldenOf(entry.id).columns }).toEqual({
        id: entry.id,
        columns: entry.columns,
      });
    }
  });

  test("the pill model draws each golden file back to its own cells", () => {
    for (const golden of goldenFiles.values()) {
      const cells = golden.rows.map((runs) => decodeRow(runs));
      expect({ id: golden.id, rows: comparable(drawLayout(parseLayout(golden))) }).toEqual({
        id: golden.id,
        rows: comparable(cells),
      });
    }
  });

  test("each edit belongs to a row of the exception table, and each row is used", () => {
    const caseIds = new Set(goldenCases.map((entry) => entry.id));
    const used = new Set<ExceptionId>();
    for (const [id, edits] of Object.entries(editsOfCase)) {
      expect(caseIds.has(id)).toBe(true);
      for (const edit of edits) {
        used.add(exceptionOfEdit[edit.op]);
      }
    }
    expect([...used].toSorted() as string[]).toEqual(Object.keys(exceptionTable).toSorted());
  });

  for (const entry of goldenCases) {
    const edits = editsOfCase[entry.id] ?? [];
    const named = [...new Set(edits.map((edit) => exceptionOfEdit[edit.op]))]
      .map((id) => `${exceptionTable[id].decisions.join(", ")}`)
      .join("; ");
    test(`${entry.id}: ${entry.title}${named === "" ? "" : ` (${named})`}`, () => {
      const golden = goldenOf(entry.id);
      expect(comparable(modRows(entry, golden))).toEqual(comparable(expectedRows(golden, edits)));
    });
  }

  test("each case with an exception differs from the script without its edits", () => {
    for (const [id, edits] of Object.entries(editsOfCase)) {
      const entry = goldenCases.find((candidate) => candidate.id === id) as GoldenCase;
      const golden = goldenOf(id);
      expect({
        id,
        edits: edits.length,
        same: Bun.deepEquals(
          comparable(modRows(entry, golden)),
          comparable(expectedRows(golden, [])),
        ),
      }).toEqual({
        id,
        edits: edits.length,
        same: false,
      });
    }
  });

  test("a difference outside the exception table fails the check", () => {
    const golden = goldenOf("credits-all-credits");
    const entry = goldenCases.find(
      (candidate) => candidate.id === "credits-all-credits",
    ) as GoldenCase;
    const rows = expectedRows(golden, []);
    const first = rows[0] as GoldenCell[];
    // One cell of the directory pill in another color: the mod's rows no longer match.
    first[3] = { ...(first[3] as GoldenCell), fg: "#000000" };
    expect(Bun.deepEquals(comparable(modRows(entry, golden)), comparable(rows))).toBe(false);
  });
});
