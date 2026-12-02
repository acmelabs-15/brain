// The left group of the statusline (SPEC-010 R2): the directory pill, the repo pill and the model
// pill, built from plain inputs into the shared form of `pill.ts`. The parts and the segments are
// the ones of `~/.claude/statusline.ts` (DEC-135, DEC-166); an option only permits a part, and the
// logic of a pill decides if it shows. `api.ts` fills `LeftGroupInput`; the layout of task 13
// turns the pills into cells.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { copyCode } from "./copy-code";
import { cellsOf, fixedCut, limitNoCellRuns } from "./cut";
import { effortLevel } from "./effort";
import type { EffortSources } from "./effort";
import type { NameList } from "./icons";
import { statuslineOptions } from "./options";
import { pillColors } from "./pill";
import type { IconPart, LabelPart, Part, Pill, PillOf, Segment } from "./pill";
import { fixedCutOf, iconValue } from "./values";
import type { CutSwitchKey, IconValue, OptionValues } from "./values";

/**
 * A marker that git keeps in the git dir while an operation is not finished (R2, RES-272). `api.ts`
 * checks each one with `$.fs.exists`.
 */
export type GitMarker =
  | "rebase-merge"
  | "rebase-apply"
  | "MERGE_HEAD"
  | "CHERRY_PICK_HEAD"
  | "REVERT_HEAD"
  | "BISECT_LOG";

/** The git facts of the directory, from `$.vcs.detect`, `$.session.repo()` and `$.fs`. */
export type RepoInput = {
  /** `root` of `$.vcs.detect`: the working tree of the directory. */
  readonly root: string;
  /** `mainRoot` of `$.vcs.detect`: the main working tree, another folder in a linked worktree. */
  readonly mainRoot?: string | null;
  /** `branch` of `$.vcs.detect`: null on a detached HEAD, and during a rebase. */
  readonly branch?: string | null;
  /** `revision` of `$.vcs.detect`: the full commit id of HEAD. */
  readonly revision?: string | null;
  /** `defaultBranch` of `$.vcs.detect`: the default branch of `origin` when git knows it. */
  readonly defaultBranch?: string | null;
  /** The URL of `origin`: `remote` of `$.session.repo()`. */
  readonly remote?: string | null;
  /** The markers that exist in the git dir. */
  readonly markers: readonly GitMarker[];
  /**
   * The branch that git saved for a detached HEAD: the first line of `rebase-merge/head-name` or
   * `rebase-apply/head-name` during a rebase, or of `BISECT_START` during a bisect.
   */
  readonly savedHead?: string;
  /** The number of the open pull request of the branch (R7): the read of `pull-request.ts`. */
  readonly pullRequest?: number;
};

/** The facts of the model pill. */
export type ModelInput = {
  /** `$.session.model()`, such as `claude-fable-5-2`: the key of the saved effort setting. */
  readonly id?: string;
  /** `modelLabel` of `$.session.usage({ breakdown: "summary" })`, such as `Fable 5.2`. */
  readonly name?: string;
  /** The sources of the effort chain (R2.3, DEC-151). */
  readonly effort: EffortSources;
  /** Fast mode is on: the `fast` row of `$.config.list()`. */
  readonly fast: boolean;
  /**
   * The used share of the weekly limit of the model, in percent (R6.4): the model entry of the
   * account data, else `seven_day` of `rateLimits`, else the limit for all models of the account
   * data (`accountPillInputs` of `account-pills.ts`). Absent with no limit at all.
   */
  readonly weeklyPercent?: number;
};

/** All inputs of the left group, as `api.ts` reads them at a tick. */
export type LeftGroupInput = {
  /** `$.session.cwd()`: the directory that the session works in. */
  readonly directory: string;
  /** The git facts of the directory; absent outside a git repo. */
  readonly repo?: RepoInput;
  /** The facts of the model pill. */
  readonly model: ModelInput;
  /** The options of the statusline, as `register(on, options)` gives them. */
  readonly options: OptionValues;
  /** The name list of Nerd Fonts (R5.2). */
  readonly names: NameList;
  /** The record of the font build (R10.6); absent: each code counts as present (R5.4). */
  readonly fontCodes?: ReadonlySet<number>;
};

/** The value of a pick option; a value out of its list gives the default (DEC-134). */
function pickValue(options: OptionValues, key: string): string {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "pick") {
    throw new Error(`${key} is not a pick option of the statusline`);
  }
  const value = options[key];
  return typeof value === "string" && option.values.includes(value) ? value : option.default;
}

const isOn = (options: OptionValues, key: string): boolean => pickValue(options, key) === "on";

/**
 * The label part of a label option: its text with no space at the start or end. `none` gives no
 * label; a value that is not a text, or an empty text, gives the default of the option.
 */
function labelPart(options: OptionValues, key: string): LabelPart | undefined {
  const option = statuslineOptions.find((row) => row.key === key);
  // A free-text option that takes a Nerd Font name is an icon option, not a label option.
  if (option?.kind !== "text" || option.values.includes("name")) {
    throw new Error(`${key} is not a label option of the statusline`);
  }
  const value = options[key];
  const text = typeof value === "string" && value.trim() !== "" ? value.trim() : option.default;
  return text === "none" ? undefined : { kind: "label", text };
}

function icon(input: LeftGroupInput, key: string): IconValue {
  return iconValue(input.options, key, input.names, input.fontCodes);
}

/** The parts in the order of the screen, with each absent part left out. */
function parts(...list: readonly (Part | undefined)[]): Part[] {
  return list.filter((part): part is Part => part !== undefined);
}

/** An icon value that is a copy, or none: the value of an option with no `progress` and no `host`. */
function plainIcon(value: IconValue): IconPart | undefined {
  return value.kind === "icon" ? value : undefined;
}

/** The name of a path: its last part, or the path itself when it has none (the script's `dirName`). */
export function lastName(path: string): string {
  return path.split("/").findLast((name) => name !== "") ?? path;
}

/**
 * A name as its pill gives it to the layout (R4.1): at most 30 characters in a row that take no
 * cell (the agent's choice 48), then the fixed cut of its two options. The limit comes first and
 * holds while the cut is `off` too, so the cells of each name bound its characters.
 */
function shownName(name: string, options: OptionValues, cutSwitch: CutSwitchKey): string {
  return fixedCut(limitNoCellRuns(name), fixedCutOf(options, cutSwitch));
}

/**
 * Whether the name of the directory takes more cells than the length of its fixed cut (R4.1),
 * with the cut switch on or off. The key `t` of the directory pill can then cut the name or show
 * it in full, so its hint shows (R15.4, agent's choice 31).
 */
export function isDirectoryNameLong(directory: string, options: OptionValues): boolean {
  const name = limitNoCellRuns(lastName(directory));
  return cellsOf(name) > fixedCutOf(options, "statuslineDirectoryCut").length;
}

/**
 * The directory pill: its icon, its label and the name of the directory, with its fixed cut
 * (R4.1). With no directory there is no pill, as in the script.
 */
export function directoryPill(input: LeftGroupInput): PillOf<"directory"> | undefined {
  if (!isOn(input.options, "statuslineDirectory") || input.directory === "") {
    return undefined;
  }
  const name = shownName(lastName(input.directory), input.options, "statuslineDirectoryCut");
  return {
    id: "directory",
    colors: pillColors.good,
    parts: parts(
      plainIcon(icon(input, "statuslineDirectoryIcon")),
      labelPart(input.options, "statuslineDirectoryLabel"),
      { kind: "text", text: name, cut: "directory" },
    ),
    segments: [],
  };
}

/** The state of the working tree, which picks the icon of the repo pill (DEC-136, DEC-165). */
type RepoState =
  | "rebase"
  | "merge"
  | "cherryPickRevert"
  | "bisect"
  | "detached"
  | "worktree"
  | "main"
  | "branch";

/** The icon option of each state. */
const repoIconKey: Readonly<Record<RepoState, string>> = {
  rebase: "statuslineRepoIconRebase",
  merge: "statuslineRepoIconMerge",
  cherryPickRevert: "statuslineRepoIconCherryPickRevert",
  bisect: "statuslineRepoIconBisect",
  detached: "statuslineRepoIconDetached",
  worktree: "statuslineRepoIconWorktree",
  main: "statuslineRepoIconMain",
  branch: "statuslineRepoIconBranch",
};

/** The unfinished operations in the order of the script: the first marker of the list wins. */
const operations: readonly (readonly [GitMarker, RepoState])[] = [
  ["rebase-merge", "rebase"],
  ["rebase-apply", "rebase"],
  ["MERGE_HEAD", "merge"],
  ["CHERRY_PICK_HEAD", "cherryPickRevert"],
  ["REVERT_HEAD", "cherryPickRevert"],
  ["BISECT_LOG", "bisect"],
];

// The logo of the host for the value `host` (DEC-165 point 3): nf-cod-github and nf-dev-git.
// The font build copies each icon of the Nerd Font (DEC-159), so these need no font record check.
const GITHUB_LOGO = 0xea_84;
const GIT_LOGO = 0xe7_02;

// The host and the repo name in the URL of `origin` (git@host:owner/name.git,
// https://host/owner/name, ...), as in the script.
const REMOTE_URL =
  /^(?:[a-z][a-z0-9+.-]*:\/\/)?(?:[^@/]+@)?(?<host>[^/:]+)[:/](?:.+\/)?(?<name>[^/]+?)(?:\.git)?\/?$/iu;

// The length of a short commit id, as `git rev-parse --short` gives it in a small repo.
const SHORT_ID = 7;

function textOf(value: string | null | undefined): string {
  return value ?? "";
}

/** A folder path with no `/` at its end, so that two forms of one folder compare equal. */
function folder(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/u, "") : path;
}

/** The main working tree: `mainRoot`, or the working tree itself when git gives none. */
function mainRootOf(repo: RepoInput): string {
  const mainRoot = textOf(repo.mainRoot);
  return folder(mainRoot === "" ? repo.root : mainRoot);
}

function repoState(repo: RepoInput): RepoState {
  const operation = operations.find(([marker]) => repo.markers.includes(marker))?.[1];
  if (operation !== undefined) {
    return operation;
  }
  const branch = textOf(repo.branch);
  if (branch === "") {
    return "detached";
  }
  if (mainRootOf(repo) !== folder(repo.root)) {
    return "worktree";
  }
  const onMain = branch === repo.defaultBranch || branch === "main" || branch === "master";
  return onMain ? "main" : "branch";
}

/**
 * The branch that git saved for a detached HEAD: a rebase saves `refs/heads/<branch>`; a bisect
 * saves the branch, or a full commit id. Each other state gives an empty text.
 */
function savedBranch(repo: RepoInput, state: RepoState): string {
  if (state !== "rebase" && state !== "bisect") {
    return "";
  }
  const saved = textOf(repo.savedHead).trim();
  if (saved.startsWith("refs/heads/")) {
    return saved.slice("refs/heads/".length);
  }
  if (state === "rebase") {
    return "";
  }
  return /^[0-9a-f]{40}$/u.test(saved) ? saved.slice(0, SHORT_ID) : saved;
}

/**
 * The name in the branch segment: the branch; on a detached HEAD the branch that a rebase or a
 * bisect saved, else the short commit id (the script's `branchLabel`).
 */
function branchName(repo: RepoInput, state: RepoState): string {
  const branch = textOf(repo.branch);
  if (branch !== "") {
    return branch;
  }
  const saved = savedBranch(repo, state);
  return saved === "" ? textOf(repo.revision).slice(0, SHORT_ID) : saved;
}

/** A host whose name holds `github`: github.com, or a GitHub Enterprise host. */
function isGitHubHost(host: string | undefined): boolean {
  return host !== undefined && host.toLowerCase().includes("github");
}

/** The host of a URL of `origin` is GitHub: the GitHub logo shows, and R7 reads pull requests. */
export function isGitHubRemote(remote: string | null | undefined): boolean {
  return isGitHubHost(REMOTE_URL.exec(textOf(remote))?.groups?.host);
}

/** The repo name and whether its host is GitHub. With no URL: the main working tree's folder. */
function project(repo: RepoInput): { readonly name: string; readonly onGitHub: boolean } {
  const groups = REMOTE_URL.exec(textOf(repo.remote))?.groups;
  if (groups?.host !== undefined && groups.name !== undefined) {
    return { name: groups.name, onGitHub: isGitHubHost(groups.host) };
  }
  return { name: lastName(mainRootOf(repo)).replace(/\.git$/u, ""), onGitHub: false };
}

function logo(source: number): IconPart {
  return { kind: "icon", source, copy: copyCode(source) };
}

function isPullRequest(value: number | undefined): value is number {
  return value !== undefined && Number.isInteger(value) && value > 0;
}

/**
 * The repo pill: the icon of the state of the working tree, the label and the repo name, then the
 * branch segment. The repo name and the branch name each have their fixed cut
 * (R4.1). Outside a git repo there is no pill.
 */
export function repoPill(input: LeftGroupInput): PillOf<"repo"> | undefined {
  const { repo, options } = input;
  if (repo === undefined || repo.root === "" || !isOn(options, "statuslineRepo")) {
    return undefined;
  }
  const state = repoState(repo);
  const { name: fullName, onGitHub } = project(repo);
  const name = shownName(fullName, options, "statuslineRepoCut");
  const stateIcon = icon(input, repoIconKey[state]);
  const branch = shownName(branchName(repo, state), options, "statuslineRepoBranchCut");
  const segments: Segment<"branch">[] = [];
  if (branch !== "" && isOn(options, "statuslineRepoBranch")) {
    segments.push({
      id: "branch",
      parts: parts(
        plainIcon(icon(input, "statuslineRepoBranchIcon")),
        labelPart(options, "statuslineRepoBranchLabel"),
        { kind: "text", text: branch, cut: "branch" },
      ),
    });
  }
  const pill: PillOf<"repo"> = {
    id: "repo",
    colors: pillColors.good,
    parts: parts(
      stateIcon.kind === "host" ? logo(onGitHub ? GITHUB_LOGO : GIT_LOGO) : plainIcon(stateIcon),
      labelPart(options, "statuslineRepoLabel"),
      { kind: "text", text: name },
    ),
    segments,
  };
  const showNumber = isPullRequest(repo.pullRequest) && isOn(options, "statuslinePullRequest");
  return showNumber ? { ...pill, pullRequest: repo.pullRequest } : pill;
}

// The icon of the model pill with no limit data: nf-md-robot_outline (DEC-157, DEC-141 reading 8).
const ROBOT = 0xf_16_7a;

// The name of a model with no name, as the script's `model` gives it.
const DEFAULT_MODEL_NAME = "Claude";

/** The icon of the model pill: `progress` is the progress icon of the weekly limit, else the robot. */
function modelIcon(input: LeftGroupInput): Part | undefined {
  const value = icon(input, "statuslineModelIcon");
  if (value.kind !== "progress") {
    return plainIcon(value);
  }
  const percent = input.model.weeklyPercent;
  return percent !== undefined && Number.isFinite(percent)
    ? { kind: "progressIcon", fraction: percent / 100 }
    : logo(ROBOT);
}

/**
 * The model pill: the icon, the label and the name of the model, then the effort segment and the
 * fast segment. The effort segment shows while its switch is on and the chain gives a level; the
 * fast segment shows while fast mode is on, its switch is on, and it has an icon or a label
 * (DEC-166).
 */
export function modelPill(input: LeftGroupInput): PillOf<"model"> | undefined {
  const { model, options } = input;
  if (!isOn(options, "statuslineModel")) {
    return undefined;
  }
  const segments: Segment<"effort" | "fast">[] = [];
  const effort = effortLevel(model.effort, model.id);
  if (effort !== undefined && isOn(options, "statuslineModelEffort")) {
    segments.push({
      id: "effort",
      parts: parts(
        plainIcon(icon(input, "statuslineModelEffortIcon")),
        labelPart(options, "statuslineModelEffortLabel"),
        { kind: "text", text: effort },
      ),
    });
  }
  if (model.fast && isOn(options, "statuslineModelFast")) {
    const fastParts = parts(
      plainIcon(icon(input, "statuslineModelFastIcon")),
      labelPart(options, "statuslineModelFastLabel"),
    );
    if (fastParts.length > 0) {
      segments.push({ id: "fast", parts: fastParts });
    }
  }
  const name = textOf(model.name).trim();
  return {
    id: "model",
    colors: pillColors.good,
    parts: parts(modelIcon(input), labelPart(options, "statuslineModelLabel"), {
      kind: "text",
      text: name === "" ? DEFAULT_MODEL_NAME : name,
    }),
    segments,
  };
}

/** The pills of the left group that show, in the order of the screen (R2). */
export function leftPills(input: LeftGroupInput): Pill[] {
  return [directoryPill(input), repoPill(input), modelPill(input)].filter(
    (pill): pill is Exclude<typeof pill, undefined> => pill !== undefined,
  );
}
