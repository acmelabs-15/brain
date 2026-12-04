// The cases of the default look check (SPEC-010 R13.4). The capture tool (`capture.ts`) runs
// `~/.claude/statusline.ts` for each case and saves its cells as a golden file; the test
// `mod/statusline/__tests__/default-look.test.ts` gives the same inputs to the mod and compares
// the cells. Each figure here is made up, and each name is a throwaway name.
//
// Times are offsets in minutes, not clock times: the capture adds them to the clock when it runs,
// and the test adds them to a fixed clock. Each offset gets a margin of 30 seconds, so that the
// whole minutes of a reset time and the age of the account data are the same on both sides.

/** The state of the working tree that the capture makes in the throwaway git repo. */
export type GitState =
  | "main"
  | "branch"
  | "worktree"
  | "detached"
  | "merge"
  | "rebase"
  | "bisect"
  | "cherryPick"
  | "revert";

/** A usage limit: the share used, in percent, and the minutes to its reset. */
export type CaseLimit = { readonly percent: number; readonly resetMinutes?: number };

/** The account data: what the script reads from `statusline-credits.json`. */
export type CaseAccount = {
  /** The age of the credits amounts (the script's `at`). */
  readonly ageMinutes: number;
  /** The age of the usage figures (the script's `usage_at`); the default is `ageMinutes`. */
  readonly usageAgeMinutes?: number;
  readonly credits?: {
    readonly usedUsd: number;
    /** The credits left. The script's `total_usd` is `usedUsd + leftUsd`. */
    readonly leftUsd: number;
    readonly monthlyLimitUsd?: number;
    readonly autoReloadUsd?: number;
  };
  readonly fiveHour?: CaseLimit;
  readonly sevenDay?: CaseLimit;
  /** The weekly limit of a model family, such as `Fable`. */
  readonly models?: readonly (CaseLimit & { readonly name: string })[];
};

export type GoldenCase = {
  /** The name of the golden file. */
  readonly id: string;
  /** What the case shows. */
  readonly title: string;
  /** `STATUSLINE_COLUMNS` for the script. The script and the mod use 4 cells less. */
  readonly columns: number;
  /** `maxRows` of the `StatusLine` site, for the mod only. The default is 5. */
  readonly maxRows?: number;
  /** The name of the folder that the session works in. */
  readonly directory: string;
  /** The throwaway git repo; absent: the folder is not in a git repo. */
  readonly git?: {
    readonly state: GitState;
    /** The branch of the states `branch` and `worktree`, and the branch that a rebase moves. */
    readonly branch?: string;
    /** The host of `origin`: GitHub, or another host. */
    readonly host: "github" | "other";
    /** An open pull request of the branch, with the review state that the script colors. */
    readonly pullRequest?: { readonly number: number; readonly review?: string };
  };
  readonly model: {
    /** The display name, such as `Fable 5.2`. */
    readonly name: string;
    /** The model id, such as `claude-fable-5-2`: the key of the saved effort setting. */
    readonly id: string;
    /** The effort level of the statusline JSON. */
    readonly effort?: string;
    /**
     * Where the mod gets the effort level (R2.3, DEC-151): the first `turn.step` (the default),
     * the saved setting before the first turn, or no source before the first turn.
     */
    readonly effortSource?: "turn" | "saved" | "none";
    readonly fast?: boolean;
  };
  /** The context tokens and the window size; a window of 0 is a statusline JSON with no size. */
  readonly context: { readonly tokens: number; readonly window: number };
  /** `rate_limits` of the statusline JSON; Claude Code gives none in fast mode. */
  readonly rateLimits?: {
    readonly fiveHour?: CaseLimit;
    readonly sevenDay?: CaseLimit;
    readonly spend?: CaseLimit;
  };
  /** Absent: no `statusline-credits.json`, so no account data. */
  readonly account?: CaseAccount;
  /** `cachedExtraUsageDisabledReason` in `.claude.json`; absent: the key is absent. */
  readonly extraUsageOffReason?: string;
  /** The mod only: the person has a login (DEC-157). The default is `true`. */
  readonly hasLogin?: boolean;
  /** `vim.mode` of the statusline JSON. */
  readonly vimMode?: string;
};

/** The margin of each offset (see the top of this file). */
const MARGIN_MS = 30_000;

/** An offset of the case in milliseconds, with its margin. */
export function offsetMs(minutes: number): number {
  return minutes * 60_000 + MARGIN_MS;
}

const DAY = 1440;

/** The facts of the session that most cases share. */
const model = { name: "Fable 5.2", id: "claude-fable-5-2", effort: "high" } as const;
const fiveHour: CaseLimit = { percent: 41, resetMinutes: 2 * 60 + 30 };
const sevenDay: CaseLimit = { percent: 12, resetMinutes: 5 * DAY + 19 * 60 };
const spend: CaseLimit = { percent: 30, resetMinutes: 20 * DAY + 4 * 60 };
const github = { state: "branch", branch: "feature/pills", host: "github" } as const;

/**
 * The account data of most cases: credits with a monthly spend limit and auto reload, and the
 * weekly limit of the model at the same share as `seven_day`. With equal figures a case does not
 * show which source a pill takes; the cases with `otherAccount` show it.
 */
const account: CaseAccount = {
  ageMinutes: 2,
  credits: { usedUsd: 30, leftUsd: 170, monthlyLimitUsd: 100, autoReloadUsd: 50 },
  fiveHour,
  sevenDay,
  models: [{ name: "Fable", ...sevenDay }],
};

/**
 * Account data whose figures all differ from `rate_limits`, so that a case shows which source a
 * pill takes (R6.4): the weekly limit of the model family Fable, then `seven_day` of
 * `rate_limits`, then `seven_day` of the account data.
 */
const otherAccount: CaseAccount = {
  ...account,
  fiveHour: { percent: 27, resetMinutes: 95 },
  sevenDay: { percent: 55, resetMinutes: 2 * DAY + 6 * 60 },
  models: [{ name: "Fable", percent: 63, resetMinutes: 3 * DAY }],
};

/** A model with no weekly limit of its own in the account data. */
const haiku = { ...model, name: "Haiku 5.5", id: "claude-haiku-5-5" } as const;

/**
 * The full statusline: each pill and each segment, on one row. The left group is 84 cells and the
 * right group 197 in the script, 200 in the mod (the label `reloads`).
 */
const full: GoldenCase = {
  id: "all-pills",
  title: "each pill and each segment on one row",
  columns: 300,
  directory: "sample-project",
  git: github,
  model,
  context: { tokens: 120_000, window: 1_000_000 },
  rateLimits: { fiveHour, sevenDay, spend },
  account,
};

/** A short left group (34 cells), so that only the right row hides parts. */
const shortLeft: GoldenCase = { ...full, directory: "app", git: undefined };

/** Long names and a short right group (43 cells), so that only the left row hides parts. */
const longNames: GoldenCase = {
  ...full,
  directory: "sample-project-with-a-long-name",
  git: { ...github, branch: "feature/statusline-pills-with-a-long-name" },
  rateLimits: undefined,
  account: undefined,
};

export const goldenCases: readonly GoldenCase[] = [
  full,

  // Each state of the repo pill (R2.2).
  {
    ...full,
    id: "repo-main-github",
    title: "main branch of a GitHub project",
    git: { state: "main", host: "github" },
  },
  {
    ...full,
    id: "repo-main-other-host",
    title: "main branch of a project on another host",
    git: { state: "main", host: "other" },
  },
  {
    ...full,
    id: "repo-branch-other-host",
    title: "a branch of a project on another host",
    git: { ...github, host: "other" },
  },
  {
    ...full,
    id: "repo-worktree",
    title: "a linked worktree",
    directory: "sample-worktree",
    git: { ...github, state: "worktree", branch: "feature/worktree" },
  },
  {
    ...full,
    id: "repo-detached",
    title: "a detached HEAD",
    git: { state: "detached", host: "github" },
  },
  {
    ...full,
    id: "repo-merge",
    title: "a merge that is not finished",
    git: { state: "merge", host: "github" },
  },
  {
    ...full,
    id: "repo-rebase",
    title: "a rebase that is not finished",
    git: { state: "rebase", branch: "feature/rebase", host: "github" },
  },
  { ...full, id: "repo-bisect", title: "a bisect", git: { state: "bisect", host: "github" } },
  {
    ...full,
    id: "repo-cherry-pick",
    title: "a cherry-pick that is not finished",
    git: { state: "cherryPick", host: "github" },
  },
  {
    ...full,
    id: "repo-revert",
    title: "a revert that is not finished",
    git: { state: "revert", host: "github" },
  },
  {
    ...full,
    id: "repo-none",
    title: "a folder outside a git repo",
    directory: "sample-folder",
    git: undefined,
  },
  {
    ...full,
    id: "repo-pull-request",
    title: "an open pull request with no review",
    git: { ...github, pullRequest: { number: 42 } },
  },
  {
    ...full,
    id: "repo-pull-request-review-vim",
    title: "a pull request with a review state, and vim mode",
    columns: 320,
    git: { ...github, pullRequest: { number: 42, review: "APPROVED" } },
    vimMode: "NORMAL",
  },

  // The model pill (R2.3, R2.4).
  {
    ...full,
    id: "model-effort-saved",
    title: "the effort level from the saved setting before the first turn",
    model: { ...model, effortSource: "saved" },
  },
  {
    ...full,
    id: "model-effort-none",
    title: "no source of the effort level before the first turn",
    model: { ...model, effortSource: "none" },
  },
  {
    ...full,
    id: "model-no-effort",
    title: "a model with no effort level",
    model: { name: "Haiku 5.5", id: "claude-haiku-5-5" },
  },

  // Each level (R3).
  {
    ...full,
    id: "level-context-warning",
    title: "context pill: warning on a large window",
    context: { tokens: 250_000, window: 1_000_000 },
  },
  {
    ...full,
    id: "level-context-critical",
    title: "context pill: critical on a large window",
    context: { tokens: 450_000, window: 1_000_000 },
  },
  {
    ...full,
    id: "level-context-small-good",
    title: "context pill: good on a small window",
    context: { tokens: 40_000, window: 200_000 },
  },
  {
    ...full,
    id: "level-context-small-warning",
    title: "context pill: warning from 50 % on a small window",
    context: { tokens: 120_000, window: 200_000 },
  },
  {
    ...full,
    id: "level-context-small-critical",
    title: "context pill: critical from 80 % on a small window",
    context: { tokens: 170_000, window: 200_000 },
  },
  {
    ...full,
    id: "level-usage-warning",
    title: "usage pills: warning from 75 %",
    rateLimits: {
      fiveHour: { ...fiveHour, percent: 80 },
      sevenDay,
      spend: { ...spend, percent: 95 },
    },
  },
  {
    ...full,
    id: "level-empty-and-full",
    title: "an empty and a full progress icon and progress bar, and no reset time",
    rateLimits: { fiveHour: { percent: 0, resetMinutes: 45 }, sevenDay: { percent: 100 }, spend },
  },
  {
    ...full,
    id: "model-weekly-limit",
    title: "model pill: the weekly limit of the model, not the 7-day limit for all models",
    account: { ...account, models: [{ name: "Fable", percent: 63, resetMinutes: 3 * DAY }] },
  },
  {
    ...full,
    id: "context-no-window",
    title: "context pill with no window size: measured against the critical tokens",
    context: { tokens: 120_000, window: 0 },
  },
  {
    ...full,
    id: "level-credits-warning",
    title: "usage credits pill: warning",
    account: {
      ...account,
      credits: { usedUsd: 80, leftUsd: 120, monthlyLimitUsd: 100, autoReloadUsd: 50 },
    },
  },
  {
    ...full,
    id: "level-credits-critical",
    title: "usage credits pill: critical",
    account: {
      ...account,
      credits: { usedUsd: 95, leftUsd: 105, monthlyLimitUsd: 100, autoReloadUsd: 50 },
    },
  },

  // The forms of the usage credits pill (R2.6).
  {
    ...full,
    id: "credits-all-credits",
    title: "usage credits pill: no limit and no auto reload, the progress bar is all the credits",
    account: { ...account, credits: { usedUsd: 30, leftUsd: 170 } },
  },
  {
    ...full,
    id: "credits-auto-reload-no-limit",
    title: "usage credits pill: auto reload and no limit, no progress bar",
    account: { ...account, credits: { usedUsd: 30, leftUsd: 170, autoReloadUsd: 50 } },
  },
  {
    ...full,
    id: "credits-off",
    title: "usage credits are off in the config file",
    extraUsageOffReason: "org_level_disabled",
  },
  { ...full, id: "credits-no-login", title: "a person with no login", hasLogin: false },

  // Fast mode, and no or old account data (DEC-157).
  {
    ...full,
    id: "fast-mode",
    title: "fast mode: the usage pills from the account data",
    model: { ...model, fast: true },
    rateLimits: undefined,
  },
  {
    ...full,
    id: "fast-mode-no-account",
    title: "fast mode with no account data",
    model: { ...model, fast: true },
    rateLimits: undefined,
    account: undefined,
  },
  { ...full, id: "account-none", title: "no account data", account: undefined },
  {
    ...full,
    id: "account-credits-90-minutes",
    title: "credits amounts 90 minutes old",
    account: { ...account, ageMinutes: 90 },
  },
  {
    ...full,
    id: "account-credits-3-hours",
    title: "account data 3 hours old",
    account: { ...account, ageMinutes: 180 },
  },
  {
    ...full,
    id: "account-usage-3-hours-fast",
    title: "fast mode with account data 3 hours old: the usage figures stay up to 9 hours",
    model: { ...model, fast: true },
    rateLimits: undefined,
    account: { ...account, ageMinutes: 180 },
  },
  {
    // The look that the mod keeps for the case above: new usage figures, no credits amounts.
    ...full,
    id: "fast-mode-no-credits",
    title: "fast mode with new usage figures and no credits amounts",
    model: { ...model, fast: true },
    rateLimits: undefined,
    account: { ...account, credits: undefined },
  },

  // Which source each pill takes for its figures (R6.4, DEC-157): the figures all differ.
  {
    ...full,
    id: "account-figures-fast",
    title: "fast mode: the weekly limit of the model, and the usage pills from the account data",
    model: { ...model, fast: true },
    rateLimits: undefined,
    account: otherAccount,
  },
  {
    ...full,
    id: "model-no-weekly-limit",
    title: "a model with no weekly limit of its own: the 7-day limit that Claude Code gives",
    model: haiku,
    account: otherAccount,
  },
  {
    ...full,
    id: "model-no-weekly-limit-fast",
    title:
      "fast mode, a model with no weekly limit of its own: the 7-day limit of the account data",
    model: { ...haiku, fast: true },
    rateLimits: undefined,
    account: otherAccount,
  },
  {
    ...full,
    id: "model-weekly-limit-3-hours",
    title: "the weekly limit of the model 3 hours old: the usage figures stay up to 9 hours",
    account: { ...otherAccount, ageMinutes: 180 },
  },
  {
    // The look that the mod keeps for the case above: the weekly limit of the model, no amounts.
    ...full,
    id: "model-weekly-limit-no-credits",
    title: "the weekly limit of the model with no credits amounts",
    account: { ...otherAccount, credits: undefined },
  },
  {
    ...full,
    id: "account-usage-10-hours-fast",
    title: "fast mode with account data 10 hours old: the pills act as with no account data",
    model: { ...model, fast: true },
    rateLimits: undefined,
    account: { ...otherAccount, ageMinutes: 600 },
  },
  {
    ...full,
    id: "no-login-api-key",
    title: "a person with an API key: no limits of Claude Code, no account data and no login",
    rateLimits: undefined,
    account: undefined,
    hasLogin: false,
  },

  // Each width step of one row (R4.2). The columns are the script's: the mod uses 4 cells less.
  {
    ...full,
    id: "width-pull-request-goes",
    title: "the pull request number goes first",
    columns: 292,
    git: { ...github, pullRequest: { number: 42 } },
  },
  { ...full, id: "width-step-1", title: "one row at step 1: the progress values go", columns: 274 },
  {
    ...full,
    id: "width-step-2",
    title: "one row at step 2: the short total and reloads segments",
    columns: 255,
  },
  { ...full, id: "width-step-3", title: "one row at step 3: the progress bars go", columns: 220 },

  // Two rows (R4.3): each row is measured alone, and its steps start again.
  {
    ...full,
    id: "two-rows",
    title: "two rows, each with all its parts",
    columns: 100,
    rateLimits: undefined,
    account: undefined,
  },
  {
    ...full,
    id: "two-rows-right-step-1",
    title: "two rows, the right row at step 1",
    columns: 185,
  },
  {
    ...full,
    id: "two-rows-right-step-2",
    title: "two rows, the right row at step 2",
    columns: 169,
  },
  {
    ...full,
    id: "two-rows-right-step-3",
    title: "two rows, the right row at step 3",
    columns: 130,
  },

  // Each hide step of the right row (R4.4, DEC-167), and the pills that go whole (R4.5).
  {
    ...shortLeft,
    id: "right-hide-credits-segments",
    title: "right row: the reloads and total segments go",
    columns: 100,
  },
  {
    ...shortLeft,
    id: "right-hide-credits-pill",
    title: "right row: the usage credits pill goes",
    columns: 84,
  },
  {
    ...shortLeft,
    id: "right-hide-spend-reset",
    title: "right row: the reset segment of the spend pill goes",
    columns: 70,
  },
  {
    ...shortLeft,
    id: "right-hide-spend-pill",
    title: "right row: the spend pill goes",
    columns: 58,
  },
  {
    ...shortLeft,
    id: "right-hide-7d-reset",
    title: "right row: the reset segment of the usage pill 7d goes",
    columns: 48,
  },
  {
    ...shortLeft,
    id: "right-hide-7d-pill",
    title: "right row: the usage pill 7d goes",
    columns: 40,
  },
  {
    ...shortLeft,
    id: "hide-from-the-right-end",
    title: "pills go whole from the right end of a row",
    columns: 30,
  },

  // The hide steps of the left row (R4.4, DEC-150). Each id names the step that its width got to
  // before the fixed cut (R4.1, DEC-178); the id is the name of the golden file, so it stays. Each
  // title says what the mod draws at that width now.
  {
    ...longNames,
    id: "left-cut-branch",
    title: "left row: the long names fit after the fixed cut",
    columns: 124,
  },
  {
    ...longNames,
    id: "left-hide-branch",
    title: "left row: the width cut cuts the branch name further",
    columns: 94,
  },
  {
    ...longNames,
    id: "left-cut-directory",
    title: "left row: the branch segment goes",
    columns: 79,
  },
  {
    ...longNames,
    id: "left-hide-effort",
    title: "left row: the effort segment goes, and the directory name is cut further",
    columns: 64,
  },

  // The rows in a low terminal (R4.6, DEC-140).
  {
    ...full,
    id: "rows-3",
    title: "3 rows: one shared pill row and its empty row",
    columns: 130,
    maxRows: 3,
  },
  {
    ...full,
    id: "rows-1",
    title: "1 row: one shared pill row with no empty row",
    columns: 130,
    maxRows: 1,
  },
  { ...full, id: "rows-0", title: "0 rows: nothing", maxRows: 0 },
];
