// The draw at the `StatusLine` site (SPEC-010 R1, R2): the gates of R1.2, the reads of the inputs
// of R2, the layout and the tree. `api.ts` gives the mods API calls and the elements; a test gives
// a stand-in. When a gate fails, the draw gives what `next(e)` gives, so a person's own command
// shows unchanged (R1.3). The draw reads the focus value and writes nothing: what it learned of
// the focus goes through the writer after the draw (R16.4).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountFacts, markStale, newAccountFactsState } from "./account-facts";
import type { AccountFactCalls, AccountFactsState } from "./account-facts";
import { accountPillInputs } from "./account-pills";
import type { CutSwitch } from "./actions";
import { newStateWriter, writeStateAfterDraw } from "./atoms";
import type { StateRead, StateWriter } from "./atoms";
import { effortLevel } from "./effort";
import type { EffortSources } from "./effort";
import { accountCanRunFastMode } from "./fast-mode";
import { focusRows, focusStateOf, focusValueOf, noteDraw, noteNoDraw } from "./focus";
import type { FocusFacts, FocusMemory } from "./focus";
import type { FocusCalls } from "./focus-hooks";
import { readRepo } from "./git";
import type { GitCalls } from "./git";
import { parseFontRecord, parseNameList } from "./icons";
import type { NameList } from "./icons";
import { keptRead, newKeptRead } from "./kept-read";
import type { KeptRead } from "./kept-read";
import { statuslineRows } from "./layout";
import type { Cell } from "./layout";
import { isDirectoryNameLong, leftPills } from "./pills-left";
import type { RepoInput } from "./pills-left";
import { rightPills } from "./pills-right";
import type { RateLimit } from "./pills-right";
import { newPullRequestState, pullRequestOf } from "./pull-request";
import type { PullRequestCalls, PullRequestState } from "./pull-request";
import { newReadMemory } from "./session-read";
import type { ReadMemory } from "./session-read";
import { settled } from "./settled";
import { statuslineTree } from "./tree";
import type { TreeElements } from "./tree";
import { fixedCutOf, isStatuslineOn } from "./values";
import type { OptionValues } from "./values";
import { meetsVersionGate } from "./version-gate";

/** The props of the `StatusLine` site that the draw reads (RES-270, RES-279). */
export type SiteProps = {
  /** The output of a `statusLine` command; null with no command and where `isManaged`. */
  readonly text: string | null;
  /** Managed settings name a command. */
  readonly isManaged: boolean;
  readonly maxRows: number;
  readonly columns: number;
};

/** The figures of `$.session.usage()` that the pills use. */
export type UsageReading = {
  readonly context: {
    readonly tokens?: number;
    readonly window: number;
    readonly percent?: number;
  };
  readonly rateLimits: readonly RateLimit[];
};

/** The calls of the reads beside a draw: the git facts, the pull request number, the account. */
type ReadCalls = GitCalls & PullRequestCalls & AccountFactCalls;

/**
 * The mods API calls of a draw, each as `api.ts` spells it. The read of the focus value and the
 * calls of the writer are `FocusCalls`.
 */
export type DrawCalls = ReadCalls & {
  /** `$.settings.read({ key: "statusLine" })`: no value with no command (RES-295). */
  readonly statusLineSetting: () => Promise<unknown>;
  /** `isScreenReader` of `$.session.info()`; absent reads as false. */
  readonly isScreenReader: () => Promise<boolean>;
  /** `platform` of `$.session.info()`: `macos`, `linux`, `wsl`, `windows` or `unknown`. */
  readonly platform: () => Promise<string | undefined>;
  /**
   * `$.env.get("BRAIN_STATUSLINE_TEST_DIALOG")`: `1` turns on the test dialog of the multi
   * select (R15.8, agent's choice 44).
   */
  readonly testDialogVariable: () => Promise<string | undefined>;
  /** The version of Claude Code from `$.session.version()`. */
  readonly version: () => Promise<string | undefined>;
  /** `$.session.cwd()`. */
  readonly cwd: () => Promise<string>;
  /** `$.session.model()`. */
  readonly model: () => Promise<string>;
  /** `$.session.usage()`, which costs nothing. */
  readonly usage: () => Promise<UsageReading>;
  /** `modelLabel` of `$.session.usage({ breakdown: "summary" })`. */
  readonly modelLabel: () => Promise<string | undefined>;
  /** The value of the `fast` row of `$.config.list()`: fast mode is on. `undefined` with no row. */
  readonly fastMode: () => Promise<boolean | undefined>;
  /**
   * `$.state.get` of the value `statuslineSessionDirectoryCut`: the fixed cut of the directory
   * name for this session, which the key `t` sets (R15.6). `undefined` before the first `t`.
   */
  readonly sessionDirectoryCut: () => Promise<CutSwitch | undefined>;
  /** `$.settings.read({ key: "modelSettings" })`. */
  readonly savedSettings: () => Promise<unknown>;
  /** The text of the name list of the plugin (R5.5). */
  readonly nameListText: () => Promise<string>;
  /** The text of `statusline-font.json` of the font build (R10.6), or `undefined` with none. */
  readonly fontRecordText: () => Promise<string | undefined>;
  /** `$.clock.now()`. */
  readonly now: () => Promise<number>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
} & FocusCalls;

/** The facts that change slowly: read at the first draw, at a change of directory and each 5 s. */
type SlowFacts = {
  readonly commandSet: boolean;
  readonly isScreenReader: boolean;
  readonly platform?: string;
  readonly testDialog: boolean;
  readonly version?: string;
  readonly repo?: RepoInput;
  readonly modelLabel?: string;
  readonly savedSettings?: unknown;
};

type Icons = { readonly names: NameList; readonly fontCodes?: ReadonlySet<number> };

/** What the draw keeps between two draws in one copy of the mod. */
export type DrawState = {
  /** The writer of the state values (R16.4), with its copy of each value. */
  readonly writer: StateWriter;
  /** What the keyboard focus keeps beside its state value (R16.8). */
  readonly focus: FocusMemory;
  /** What the session read keeps between two reads (R16.1). */
  readonly reads: ReadMemory;
  /** The effort of the last `turn.step` of the main conversation; absent before the first. */
  turnStep?: { readonly effort?: string };
  /** `props.model` of the last live `Welcome` site. */
  welcomeText?: string;
  /** The name list and the font record; `undefined` inside after a failed read of the list. */
  icons?: Promise<Icons | undefined>;
  slow?: SlowRead;
  /** The pull request number of the branch and its read (R7). */
  pullRequest?: PullRequestState;
  /** The login, the config file key and the shared account file, and their read (R2.6, R6). */
  account?: AccountFactsState;
};

/** The slow facts of one directory and one model: the last answer and a read that runs. */
type SlowRead = KeptRead<SlowFacts> & { readonly key: string };

/** The fields of a `turn.step` event that the effort chain reads. */
export type TurnStep = { readonly effort?: unknown; readonly agentId?: string };

/** The props of the `Welcome` site that the effort chain reads. */
export type WelcomeProps = { readonly model: string; readonly isLive: boolean };

// The git state and the other slow facts are read each 5 seconds (R2.1, agent's choice 3).
const SLOW_READ_MS = 5000;

export function newDrawState(): DrawState {
  return { writer: newStateWriter(), focus: {}, reads: newReadMemory() };
}

/**
 * A `turn.step` of the main conversation: its typed effort wins from now on (R2.3), also over
 * the level that the Model dialog set before it (R15.7).
 */
export function noteTurnStep(state: DrawState, step: TurnStep): void {
  if (step.agentId !== undefined) {
    return;
  }
  state.turnStep = typeof step.effort === "string" ? { effort: step.effort } : {};
  state.focus.effortSet = undefined;
}

/** The text of a live `Welcome` site: the first source of the effort chain (R2.3). */
export function noteWelcome(state: DrawState, props: WelcomeProps): void {
  if (props.isLive) {
    state.welcomeText = props.model;
  }
}

/**
 * A watched git file changed (`classic.FileChanged`, R2.1): the next draw waits for a new read of
 * the slow facts, so a checkout shows at the next tick and not up to 5 s later.
 */
export function forgetSlowFacts(state: DrawState): void {
  state.slow = undefined;
}

/**
 * A round of the account data ended (R6.3): the shared account file can hold a new answer, so the
 * next draw starts a new read of the account facts beside it. Before the first draw there is
 * nothing to read again.
 */
export function noteAccountRound(state: DrawState): void {
  if (state.account !== undefined) {
    markStale(state.account);
  }
}

async function readSlowFacts(calls: DrawCalls, directory: string): Promise<SlowFacts> {
  const [setting, isScreenReader, platform, testFlag, version, repo, modelLabel, savedSettings] =
    await Promise.all([
      // A failed read counts as a command: the person's command wins (DEC-128).
      settled(calls.statusLineSetting, "unknown"),
      settled(calls.isScreenReader, false),
      settled(calls.platform, undefined),
      settled(calls.testDialogVariable, undefined),
      settled(calls.version, undefined),
      directory === "" ? undefined : readRepo(calls, directory),
      settled(calls.modelLabel, undefined),
      settled(calls.savedSettings, undefined),
    ]);
  return {
    commandSet: setting !== undefined && setting !== null,
    isScreenReader,
    ...(platform === undefined ? {} : { platform }),
    testDialog: testFlag === "1",
    ...(version === undefined ? {} : { version }),
    ...(repo === undefined ? {} : { repo }),
    ...(modelLabel === undefined ? {} : { modelLabel }),
    savedSettings,
  };
}

/**
 * The slow facts of a directory and a model (`keptRead`). The first draw and a change of either
 * one wait for a new read: the git state and the model name belong to them. After that, a read
 * each 5 s runs beside the draws, and each draw takes the last answer, so no draw waits for git.
 */
function slowFacts(
  state: DrawState,
  calls: DrawCalls,
  read: { readonly directory: string; readonly modelId?: string; readonly now: number },
): Promise<SlowFacts> {
  const { directory, now } = read;
  const key = `${directory}\n${read.modelId ?? ""}`;
  // A change of the directory or the model drops the last answer: the draw waits for a new read.
  const slow = state.slow?.key === key ? state.slow : { ...newKeptRead<SlowFacts>(), key };
  state.slow = slow;
  return keptRead(slow, () => readSlowFacts(calls, directory), { now, everyMs: SLOW_READ_MS });
}

const NO_ICONS: Icons = { names: parseNameList("") };

/** The name list and the font record; `undefined` when the name list cannot be read. */
async function loadIcons(calls: DrawCalls): Promise<Icons | undefined> {
  const [namesText, recordText] = await Promise.all([
    settled(calls.nameListText, undefined),
    settled(calls.fontRecordText, undefined),
  ]);
  if (namesText === undefined) {
    return undefined;
  }
  const fontCodes = parseFontRecord(recordText);
  return { names: parseNameList(namesText), ...(fontCodes === undefined ? {} : { fontCodes }) };
}

/**
 * The name list and the font record, read once (R5.5). After a failed read of the list the draw
 * shows no icons, and the next draw reads it again.
 */
async function icons(state: DrawState, calls: DrawCalls): Promise<Icons> {
  state.icons ??= loadIcons(calls);
  const loaded = await state.icons;
  if (loaded === undefined) {
    state.icons = undefined;
    return NO_ICONS;
  }
  return loaded;
}

const NO_USAGE: UsageReading = { context: { window: 0 }, rateLimits: [] };

/** The sources of the effort chain at a draw (R2.3): what the hooks noted, and the saved setting. */
function effortSourcesOf(state: DrawState, savedSettings: unknown): EffortSources {
  return {
    ...(state.turnStep === undefined ? {} : { turnStep: state.turnStep }),
    ...(state.welcomeText === undefined ? {} : { welcomeText: state.welcomeText }),
    savedSettings,
  };
}

/**
 * The git facts with the pull request number of the branch, when a read gave one (R7). The call
 * comes after the gates of R1.2, so a draw that gives `next(e)` starts no read.
 */
function withPullRequest(
  state: DrawState,
  calls: DrawCalls,
  input: { readonly repo?: RepoInput; readonly options: OptionValues; readonly now: number },
): RepoInput | undefined {
  const { repo, options, now } = input;
  if (repo === undefined) {
    return undefined;
  }
  state.pullRequest ??= newPullRequestState();
  const pullRequest = pullRequestOf(state.pullRequest, calls, { repo, options, now });
  return pullRequest === undefined ? repo : { ...repo, pullRequest };
}

/** The rows of a draw, and the facts of the draw for the keyboard focus (R15.4). */
type Drawn = { readonly rows: Cell[][]; readonly focusFacts: FocusFacts };

/** What the statusline draws, or `undefined` when a gate of R1.2 fails after the props. */
async function drawRows(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Drawn | undefined> {
  const [directory, modelId, now] = await Promise.all([
    calls.cwd(),
    settled(calls.model, undefined),
    settled(calls.now, Date.now()),
  ]);
  const slow = await slowFacts(state, calls, {
    directory,
    ...(modelId === undefined ? {} : { modelId }),
    now,
  });
  if (slow.commandSet || slow.isScreenReader || !meetsVersionGate(slow.version)) {
    return undefined;
  }
  // The account facts come after the gates, so a draw that gives `next(e)` starts no read of them.
  state.account ??= newAccountFactsState();
  const [usage, fastRow, icon, facts, sessionCut] = await Promise.all([
    settled(calls.usage, NO_USAGE),
    settled(calls.fastMode, undefined),
    icons(state, calls),
    accountFacts(state.account, calls, options, now),
    settled(calls.sessionDirectoryCut, undefined),
  ]);
  // The value of the session for the fixed cut of the directory name wins over its option (R15.6).
  const leftOptions: OptionValues =
    sessionCut === undefined ? options : { ...options, statuslineDirectoryCut: sessionCut };
  const rateLimits = usage.rateLimits.map(({ kind, percentUsed, resetsAt }) => ({
    kind,
    percentUsed,
    ...(resetsAt === undefined ? {} : { resetsAt }),
  }));
  // The age limits of R6.6 hold at each draw: the facts are a minute old at most, the clock is new.
  const { account, weeklyPercent } = accountPillInputs({
    facts,
    options,
    rateLimits,
    ...(modelId === undefined ? {} : { modelId }),
    now,
  });
  const repo = withPullRequest(state, calls, { repo: slow.repo, options, now });
  const effortSources = effortSourcesOf(state, slow.savedSettings);
  // The level of the session for the Model dialog (R15.7): the level that the dialog set, else
  // the level that the model pill shows.
  const effort = state.focus.effortSet ?? effortLevel(effortSources, modelId);
  const left = leftPills({
    directory,
    ...(repo === undefined ? {} : { repo }),
    model: {
      ...(modelId === undefined ? {} : { id: modelId }),
      ...(slow.modelLabel === undefined ? {} : { name: slow.modelLabel }),
      effort: effortSources,
      fast: fastRow === true,
      ...(weeklyPercent === undefined ? {} : { weeklyPercent }),
    },
    options: leftOptions,
    ...icon,
  });
  const right = rightPills({
    context: usage.context,
    rateLimits,
    ...(account === undefined ? {} : { account }),
    ...(facts.extraUsageDisabledReason === undefined
      ? {}
      : { extraUsageDisabledReason: facts.extraUsageDisabledReason }),
    hasLogin: facts.hasLogin,
    now,
    options,
    ...icon,
  });
  return {
    rows: statuslineRows({ left, right, columns: props.columns, maxRows: props.maxRows }),
    focusFacts: {
      directory,
      directoryNameIsLong: isDirectoryNameLong(directory, options),
      directoryCutOn: fixedCutOf(leftOptions, "statuslineDirectoryCut").on,
      ...(slow.platform === undefined ? {} : { platform: slow.platform }),
      ...(fastRow === undefined ? {} : { fastRow }),
      ...(modelId === undefined ? {} : { modelId }),
      ...(effort === undefined ? {} : { effort }),
      accountCanRunFastMode: accountCanRunFastMode({ facts, options, now }),
      testDialog: slow.testDialog,
    },
  };
}

/**
 * The rows of a draw while the gates of the props hold (R1.2), or `undefined`: when a gate fails,
 * and after an error, which goes to the debug log. It never rejects.
 */
async function rowsAtSite(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Drawn | undefined> {
  if (props.text !== null || props.isManaged) {
    return undefined;
  }
  try {
    return await drawRows(state, calls, options, props);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return undefined;
  }
}

/**
 * The answer of the `StatusLine` hook (R1): the tree of the layout while each gate of R1.2 holds,
 * else what `pass` (`next(e)`) gives. With the option off it calls no API. An error goes to the
 * debug log, and the hook then gives `next(e)`. While the keyboard focus is on, each pill without
 * the focus is dim (R15.2), and the hint row of the focused pill shows (R15.4).
 * The draw reads the focus value, which subscribes the site: a write of the value draws it again
 * (R16.1). It learns the focus stops that the rows show and the facts for the keys, or that the
 * mod does not draw, which ends the focus. It uses them at once, and the write goes after the
 * draw, only at a change (R16.4).
 */
export async function drawAtSite<Tree>(input: {
  readonly state: DrawState;
  readonly calls: DrawCalls;
  readonly options: OptionValues;
  readonly props: SiteProps;
  readonly elements: TreeElements<Tree>;
  readonly pass: () => Promise<Tree>;
}): Promise<Tree> {
  const { state, calls, options, props, elements, pass } = input;
  if (!isStatuslineOn(options)) {
    return pass();
  }
  let read: StateRead<"statuslineFocus">;
  let drawn: Drawn | undefined;
  try {
    [read, drawn] = await Promise.all([
      calls.readFocus(),
      rowsAtSite(state, calls, options, props),
    ]);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return pass();
  }
  const focus = focusStateOf(read.value);
  if (drawn === undefined) {
    // No pill shows the focus now, so the focus ends and the command does nothing (R15.1).
    noteNoDraw(focus);
  } else {
    noteDraw(focus, drawn.rows, drawn.focusFacts);
  }
  state.focus.facts = drawn?.focusFacts;
  writeStateAfterDraw(state.writer, calls, "statuslineFocus", focusValueOf(focus), read);
  return drawn === undefined
    ? pass()
    : statuslineTree(focusRows(focus, drawn.rows, props), elements);
}
