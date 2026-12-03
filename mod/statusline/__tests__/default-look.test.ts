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
import type { AccountFileData, UsageLimit } from "../account-file";
import { accountPillInputs, accountValueOf } from "../account-pills";
import { effortLevel } from "../effort";
import { parseNameList } from "../icons";
import { statuslineRows } from "../layout";
import type { Cell } from "../layout";
import { leftPills } from "../pills-left";
import type { RepoInput } from "../pills-left";
import { rightPills } from "../pills-right";
import type { RateLimit } from "../pills-right";
import {
  applyStep,
  contextBreak,
  contextLevel,
  cutName,
  drawLayout,
  fixedCutName,
  hidePill,
  hideSegment,
  mediumEffort,
  mergeRows,
  noEmptyRow,
  noVimMode,
  parseLayout,
  pullRequestColor,
  reloadsLabel,
  swapRows,
  warningColors,
  worktreeIcon,
} from "./golden-layout";
import type { FixedCutTarget, Layout, Level, PillName } from "./golden-layout";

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
  usageNineHours: {
    text: "Usage figures stay up to 9 hours; the script drops all account data after 1 hour",
    decisions: ["DEC-157"],
  },
  stepsAndHideOrder: {
    text: "The steps, the hide order and the width cut with … in a narrow row",
    decisions: ["DEC-133", "DEC-140", "DEC-141", "DEC-150", "DEC-167", "DEC-178"],
  },
  fixedCut: {
    text: "The fixed cut: a directory name, a repo name or a branch name longer than 20 cells shows 19 cells and …",
    decisions: ["DEC-178", "DEC-179", "DEC-180"],
  },
  lowTerminalRows: {
    text: "The rows in a low terminal",
    decisions: ["DEC-140", "DEC-161"],
  },
  mediumEffortBeforeFirstTurn: {
    text: "The effort segment shows medium before the first turn when no other source gives an effort level",
    decisions: ["DEC-151", "DEC-187"],
  },
  warningColors: {
    text: "A pill at the level warning has the fill #f58130, the text and used progress #fff1e6 and the free progress #b85f22",
    decisions: ["DEC-182"],
  },
} as const;

type ExceptionId = keyof typeof exceptionTable;

/** One edit of the golden rows: what a decision changes in the script's look. */
type Edit =
  | { readonly op: "worktreeIcon" }
  | { readonly op: "contextLevel"; readonly from: Level; readonly to: Level }
  | { readonly op: "contextBreak"; readonly edge: number }
  | { readonly op: "reloadsLabel" }
  | { readonly op: "noVimMode" }
  | { readonly op: "pullRequestColor" }
  | { readonly op: "noUsageCreditsPill" }
  | { readonly op: "freshCredits"; readonly golden: string }
  | { readonly op: "freshUsage"; readonly golden: string }
  | { readonly op: "oneRow" }
  | { readonly op: "step"; readonly step: 1 | 2 | 3 }
  | { readonly op: "hideSegment"; readonly pill: PillName; readonly segment: string }
  | { readonly op: "hidePill"; readonly pill: PillName }
  | { readonly op: "cut"; readonly name: "branch" | "directory" }
  | { readonly op: "fixedCut"; readonly name: FixedCutTarget }
  | { readonly op: "sharedRow" }
  | { readonly op: "noEmptyRow" }
  | { readonly op: "noRows" }
  | { readonly op: "mediumEffort" }
  | { readonly op: "warningColors" };

/** An edit's row of the exception table, and how it changes the rows. */
type EditRule<Op extends Edit["op"]> = {
  readonly exception: ExceptionId;
  readonly apply: (layout: Layout, edit: Extract<Edit, { readonly op: Op }>) => Layout;
};

const editRules: { readonly [Op in Edit["op"]]: EditRule<Op> } = {
  // The icon of a linked worktree is `nf-cod-worktree_small`, not `nf-custom-folder_git`.
  worktreeIcon: { exception: "worktreeIcon", apply: (layout) => worktreeIcon(layout) },
  // The context pill takes the colors of another level.
  contextLevel: {
    exception: "contextSmallWindow",
    apply: (layout, edit) => contextLevel(layout, edit.from, edit.to),
  },
  // The progress bar of the context pill breaks at one more cell edge, a limit of DEC-138.
  contextBreak: {
    exception: "contextSmallWindow",
    apply: (layout, edit) => contextBreak(layout, edit.edge),
  },
  reloadsLabel: { exception: "reloadsLabel", apply: (layout) => reloadsLabel(layout) },
  noVimMode: { exception: "noVimNoReviewState", apply: (layout) => noVimMode(layout) },
  // The pull request number in the color of an open pull request, whatever its review state.
  pullRequestColor: {
    exception: "noVimNoReviewState",
    apply: (layout) => pullRequestColor(layout),
  },
  noUsageCreditsPill: {
    exception: "noLoginNoUsageCreditsPill",
    apply: (layout) => hidePill(layout, "usageCredits"),
  },
  // The rows of a case whose credits amounts are new: the mod keeps them for 2 hours. The two
  // script rows may differ only in the usage credits pill.
  freshCredits: {
    exception: "creditsTwoHours",
    apply: (layout, edit) => swapRows(layout, parseLayout(goldenOf(edit.golden)), ["usageCredits"]),
  },
  // The rows of a case whose usage figures are new: the mod keeps them for 9 hours. The two
  // script rows may differ only in the pills that show usage figures: the progress icon of the
  // model pill, and the usage pills `5h` and `7d`.
  freshUsage: {
    exception: "usageNineHours",
    apply: (layout, edit) =>
      swapRows(layout, parseLayout(goldenOf(edit.golden)), ["model", "usage5h", "usage7d"]),
  },
  // `oneRow` and `sharedRow` make the same change for two reasons: the steps make one row fit
  // (DEC-133), or the rows permit only one (DEC-140). Each names its own row of the table.
  oneRow: { exception: "stepsAndHideOrder", apply: (layout) => mergeRows(layout) },
  sharedRow: { exception: "lowTerminalRows", apply: (layout) => mergeRows(layout) },
  step: { exception: "stepsAndHideOrder", apply: (layout, edit) => applyStep(layout, edit.step) },
  hideSegment: {
    exception: "stepsAndHideOrder",
    apply: (layout, edit) => hideSegment(layout, edit.pill, edit.segment),
  },
  hidePill: {
    exception: "stepsAndHideOrder",
    apply: (layout, edit) => hidePill(layout, edit.pill),
  },
  // The width cut: a name cut with `…`, by as much as its row needs (R4.4).
  cut: { exception: "stepsAndHideOrder", apply: (layout, edit) => cutName(layout, edit.name) },
  // A name longer than 20 cells shows 19 cells and `…`, before the row is measured (R4.1).
  fixedCut: { exception: "fixedCut", apply: (layout, edit) => fixedCutName(layout, edit.name) },
  noEmptyRow: { exception: "lowTerminalRows", apply: (layout) => noEmptyRow(layout) },
  noRows: { exception: "lowTerminalRows", apply: (layout) => ({ ...layout, rows: [] }) },
  // The script draws the effort level of its input; the mod has no source and draws `medium`.
  mediumEffort: {
    exception: "mediumEffortBeforeFirstTurn",
    apply: (layout) => mediumEffort(layout),
  },
  // Each pill that the rows have at the level warning, in the colors of R3.6.
  warningColors: { exception: "warningColors", apply: (layout) => warningColors(layout) },
};

const exceptionOf = (edit: Edit): ExceptionId => editRules[edit.op].exception;

function applyEdit(layout: Layout, edit: Edit): Layout {
  const rule = editRules[edit.op] as EditRule<Edit["op"]>;
  return (rule.apply as (layout: Layout, edit: Edit) => Layout)(layout, edit);
}

const reloads: Edit = { op: "reloadsLabel" };
/** The colors of the level warning (DEC-182): on each case whose rows have a pill at that level. */
const warningLook: Edit = { op: "warningColors" };
const step3: Edit = { op: "step", step: 3 };
/** The first entry of the left row's hide order that the cases reach (DEC-133 rule 4). */
const hideBranch: Edit = { op: "hideSegment", pill: "repo", segment: "branch" };
/** The fixed cut of a name longer than 20 cells (DEC-178, DEC-180). */
const fixedCutDirectory: Edit = { op: "fixedCut", name: "directory" };
const fixedCutBranch: Edit = { op: "fixedCut", name: "branch" };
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
  "model-effort-none": [{ op: "mediumEffort" }, reloads],
  "model-no-effort": [reloads],
  "level-context-warning": [warningLook, reloads],
  "level-context-critical": [reloads],
  // 40k of 200k: good on both sides, but the progress bar breaks at the limits of DEC-138
  // (cells 5 and 8).
  "level-context-small-good": [
    { op: "contextBreak", edge: 5 },
    { op: "contextBreak", edge: 8 },
    reloads,
  ],
  // 120k of 200k: the script is good below 70 %; the mod has warning from 50 %. First the
  // warning of the script, then its colors of DEC-182.
  "level-context-small-warning": [
    { op: "contextLevel", from: "good", to: "warning" },
    warningLook,
    { op: "contextBreak", edge: 8 },
    reloads,
  ],
  // 170k of 200k: the script has warning below 90 %; the mod has critical from 80 %.
  "level-context-small-critical": [
    { op: "contextLevel", from: "warning", to: "critical" },
    reloads,
  ],
  "level-usage-warning": [warningLook, reloads],
  "level-empty-and-full": [warningLook, reloads],
  "context-no-window": [reloads],
  "model-weekly-limit": [reloads],
  "level-credits-warning": [warningLook, reloads],
  "level-credits-critical": [reloads],
  "credits-auto-reload-no-limit": [reloads],
  "credits-no-login": [{ op: "noUsageCreditsPill" }],
  "fast-mode": [reloads],
  // The script drops the amounts after 1 hour; the mod shows them as the script does when new.
  "account-credits-90-minutes": [{ op: "freshCredits", golden: "all-pills" }, reloads],
  // The script drops all account data after 1 hour; the mod shows the usage figures as the
  // script does when they are new, and no credits amounts (they are older than 2 hours).
  "account-usage-3-hours-fast": [{ op: "freshUsage", golden: "fast-mode-no-credits" }],
  // The account data in the pills (task 23). Each source of a figure is the script's (R6.4).
  "account-figures-fast": [reloads],
  "model-no-weekly-limit": [reloads],
  "model-no-weekly-limit-fast": [reloads],
  // The script shows the 7-day limit of Claude Code after 1 hour; the mod keeps the weekly limit
  // of the model for 9 hours, and no credits amounts (they are older than 2 hours).
  "model-weekly-limit-3-hours": [{ op: "freshUsage", golden: "model-weekly-limit-no-credits" }],
  "no-login-api-key": [{ op: "noUsageCreditsPill" }],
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
  // The four cases of the long names: the directory name has 31 cells and the branch name 41, so
  // the fixed cut comes first (R4.1). The left row then needs 97 cells, not 129, and each case
  // gets to an earlier entry of the hide order than its id says. A row has 4 cells fewer than the
  // columns of its case (`golden.columns - 4`).
  // 124 columns, a row of 120 cells: the row fits after the fixed cut.
  "left-cut-branch": [fixedCutDirectory, fixedCutBranch],
  // 94 columns, a row of 90 cells: the width cut cuts the branch name further.
  "left-hide-branch": [fixedCutDirectory, fixedCutBranch, { op: "cut", name: "branch" }],
  // 79 columns, a row of 75 cells: the branch segment goes.
  "left-cut-directory": [fixedCutDirectory, hideBranch],
  // 64 columns, a row of 60 cells: the effort segment goes, and the width cut cuts the directory
  // name further.
  "left-hide-effort": [
    fixedCutDirectory,
    hideBranch,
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

/** The effort level of the case, from the source that the case names (R2.3). */
function effortOf(entry: GoldenCase): string | undefined {
  const { effort, effortSource } = entry.model;
  switch (effortSource ?? "turn") {
    case "turn": {
      return effortLevel({
        effortStep: effort === undefined ? {} : { level: effort },
        effortNewer: "step",
      });
    }
    case "saved": {
      return effortLevel(effort === undefined ? {} : { effortSaved: effort });
    }
    default: {
      return effortLevel({});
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
  const limits = rateLimits(entry);
  // The account data goes through the functions that the account read and the draw of the mod use
  // (R6.4, R6.6, R6.7, R16.7).
  const facts = { hasLogin: entry.hasLogin ?? true, tokenVariableSet: false };
  const { account, weeklyPercent } = accountPillInputs({
    account: accountValueOf({ ...facts, data: accountFile(entry) }, {}, entry.model.id),
    rateLimits: limits,
    now: NOW,
  });
  const effort = effortOf(entry);
  const left = leftPills({
    directory: `/work/${entry.directory}`,
    repo: repoInput(entry, golden),
    model: {
      id: entry.model.id,
      name: entry.model.name,
      ...(effort === undefined ? {} : { effort }),
      fast: entry.model.fast === true,
      ...(weeklyPercent === undefined ? {} : { weeklyPercent }),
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
        used.add(exceptionOf(edit));
      }
    }
    expect([...used].toSorted() as string[]).toEqual(Object.keys(exceptionTable).toSorted());
  });

  for (const entry of goldenCases) {
    const edits = editsOfCase[entry.id] ?? [];
    const named = [...new Set(edits.map((edit) => exceptionOf(edit)))]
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
