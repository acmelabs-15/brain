// The draw at the `StatusLine` site (SPEC-010 R1, R2): the gates of R1.2, the reads of the inputs
// of R2, the layout and the tree. `api.ts` gives the mods API calls and the elements; a test gives
// a stand-in. When a gate fails, the draw gives what `next(e)` gives, so a person's own command
// shows unchanged (R1.3). The draw reads the session value, the host value and the focus value,
// and makes no call for what they hold (R16.1). It writes nothing: what it learned of the focus
// goes through the writer after the draw (R16.4).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountFacts, markStale, newAccountFactsState } from "./account-facts";
import type { AccountFactCalls, AccountFactsState } from "./account-facts";
import { accountPillInputs } from "./account-pills";
import type { CutSwitch } from "./actions";
import { newStateWriter, writeStateAfterDraw } from "./atoms";
import type { SessionValue, StateRead, StateWriter } from "./atoms";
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
import { newPullRequestState, pullRequestOf } from "./pull-request";
import type { PullRequestCalls, PullRequestState } from "./pull-request";
import { newReadMemory } from "./session-read";
import type { ReadMemory, ValueReadCalls } from "./session-read";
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

/** The calls of the reads beside a draw: the git facts, the pull request number, the account. */
type ReadCalls = GitCalls & PullRequestCalls & AccountFactCalls;

/**
 * The mods API calls of a draw, each as `api.ts` spells it. The reads of the session value and of
 * the host value are `ValueReadCalls`. The read of the focus value and the calls of the writer
 * are `FocusCalls`.
 */
export type DrawCalls = ReadCalls & {
  /**
   * `$.state.get` of the value `statuslineSessionDirectoryCut`: the fixed cut of the directory
   * name for this session, which the key `t` sets (R15.6). `undefined` before the first `t`.
   */
  readonly sessionDirectoryCut: () => Promise<CutSwitch | undefined>;
  /** The text of the name list of the plugin (R5.5). */
  readonly nameListText: () => Promise<string>;
  /** The text of `statusline-font.json` of the font build (R10.6), or `undefined` with none. */
  readonly fontRecordText: () => Promise<string | undefined>;
  /** `$.clock.now()`. */
  readonly now: () => Promise<number>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
} & ValueReadCalls &
  FocusCalls;

/** The git facts of a directory: read at the first draw, at a change of directory and each 5 s. */
type SlowFacts = { readonly repo?: RepoInput };

type Icons = { readonly names: NameList; readonly fontCodes?: ReadonlySet<number> };

/** What the draw keeps between two draws in one copy of the mod. */
export type DrawState = {
  /** The writer of the state values (R16.4), with its copy of each value. */
  readonly writer: StateWriter;
  /** What the keyboard focus keeps beside its state value (R16.8). */
  readonly focus: FocusMemory;
  /** What the session read and the gate read keep between two reads (R16.1). */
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
  /**
   * The rows of the last draw, with the focus as that draw showed it (R16.5). Absent before the
   * first draw of this copy of the mod, and after a draw that gave `next(e)` for a gate.
   */
  lastRows?: Cell[][];
};

/** The slow facts of one directory: the last answer and a read that runs. */
type SlowRead = KeptRead<SlowFacts> & { readonly directory: string };

/** The fields of a `turn.step` event that the effort chain reads. */
export type TurnStep = { readonly effort?: unknown; readonly agentId?: string };

/** The props of the `Welcome` site that the effort chain reads. */
export type WelcomeProps = { readonly model: string; readonly isLive: boolean };

// The git state is read each 5 seconds (R2.1, agent's choice 3).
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
  const repo = directory === "" ? undefined : await readRepo(calls, directory);
  return repo === undefined ? {} : { repo };
}

/**
 * The slow facts of a directory (`keptRead`): the git state. The first draw and a change of the
 * directory wait for a new read. After that, a read each 5 s runs beside the draws, and each draw
 * takes the last answer, so no draw waits for git.
 */
function slowFacts(
  state: DrawState,
  calls: DrawCalls,
  read: { readonly directory: string; readonly now: number },
): Promise<SlowFacts> {
  const { directory, now } = read;
  // A change of the directory drops the last answer: the draw waits for a new read.
  const slow =
    state.slow?.directory === directory ? state.slow : { ...newKeptRead<SlowFacts>(), directory };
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

/**
 * The sources of the effort chain at a draw (R2.3): what the hooks noted, and the saved effort
 * level of the model, which the session value holds. The chain reads that level from the saved
 * settings, so it gets the one entry of the model.
 */
function effortSourcesOf(state: DrawState, session: SessionValue): EffortSources {
  const { modelId, effortSaved } = session;
  return {
    ...(state.turnStep === undefined ? {} : { turnStep: state.turnStep }),
    ...(state.welcomeText === undefined ? {} : { welcomeText: state.welcomeText }),
    ...(modelId === undefined || effortSaved === undefined
      ? {}
      : { savedSettings: { [modelId]: { effortLevel: effortSaved } } }),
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

/**
 * A draw that has no rows of the mod: a gate of R1.2 fails, or a state value that the draw needs
 * is absent (R16.5).
 */
type NoRows = "gate" | "absent";

/** What the statusline draws, or why it has no rows after the gates of the props. */
async function drawRows(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Drawn | NoRows> {
  const [{ value: session }, { value: host }, now] = await Promise.all([
    calls.getState.statuslineSession(),
    calls.getState.statuslineHost(),
    settled(calls.now, Date.now()),
  ]);
  if (session === undefined || host === undefined) {
    return "absent";
  }
  if (host.commandSet || host.isScreenReader || !meetsVersionGate(host.version)) {
    return "gate";
  }
  const { directory, modelId } = session;
  const slow = await slowFacts(state, calls, { directory, now });
  // The account facts come after the gates, so a draw that gives `next(e)` starts no read of them.
  state.account ??= newAccountFactsState();
  const [icon, facts, sessionCut] = await Promise.all([
    icons(state, calls),
    accountFacts(state.account, calls, options, now),
    settled(calls.sessionDirectoryCut, undefined),
  ]);
  // The value of the session for the fixed cut of the directory name wins over its option (R15.6).
  const leftOptions: OptionValues =
    sessionCut === undefined ? options : { ...options, statuslineDirectoryCut: sessionCut };
  const rateLimits = session.usageLimits;
  // The age limits of R6.6 hold at each draw: the facts are a minute old at most, the clock is new.
  const { account, weeklyPercent } = accountPillInputs({
    facts,
    options,
    rateLimits,
    ...(modelId === undefined ? {} : { modelId }),
    now,
  });
  const repo = withPullRequest(state, calls, { repo: slow.repo, options, now });
  const effortSources = effortSourcesOf(state, session);
  // The level of the session for the Model dialog (R15.7): the level that the dialog set, else
  // the level that the model pill shows.
  const effort = state.focus.effortSet ?? effortLevel(effortSources, modelId);
  const left = leftPills({
    directory,
    ...(repo === undefined ? {} : { repo }),
    model: {
      ...(modelId === undefined ? {} : { id: modelId }),
      ...(session.modelName === undefined ? {} : { name: session.modelName }),
      effort: effortSources,
      fast: session.fast === true,
      ...(weeklyPercent === undefined ? {} : { weeklyPercent }),
    },
    options: leftOptions,
    ...icon,
  });
  const right = rightPills({
    context: session.context,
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
      ...(host.platform === undefined ? {} : { platform: host.platform }),
      ...(session.fast === undefined ? {} : { fastRow: session.fast }),
      ...(modelId === undefined ? {} : { modelId }),
      ...(effort === undefined ? {} : { effort }),
      accountCanRunFastMode: accountCanRunFastMode({ facts, options, now }),
      testDialog: host.testDialog,
    },
  };
}

/**
 * The rows of a draw while the gates of the props hold (R1.2), or why the draw has none. An error
 * goes to the debug log and counts as a gate that fails. It never rejects.
 */
async function rowsAtSite(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Drawn | NoRows> {
  if (props.text !== null || props.isManaged) {
    return "gate";
  }
  try {
    return await drawRows(state, calls, options, props);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return "gate";
  }
}

/**
 * The answer of the `StatusLine` hook (R1): the tree of the layout while each gate of R1.2 holds,
 * else what `pass` (`next(e)`) gives. With the option off it calls no API. An error goes to the
 * debug log, and the hook then gives `next(e)`. While the keyboard focus is on, each pill without
 * the focus is dim (R15.2), and the hint row of the focused pill shows (R15.4).
 * The draw reads the session value, the host value and the focus value, which subscribes the
 * site: a write of one of them draws it again (R16.1). While the session value or the host value
 * is absent, the draw gives the rows of its last draw, and `next(e)` with no last draw (R16.5,
 * agent's choice 78); it learns nothing then.
 * Else it learns the focus stops that the rows show and the facts for the keys, or that the mod
 * does not draw, which ends the focus. It uses them at once, and the write goes after the draw,
 * only at a change (R16.4).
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
  let drawn: Drawn | NoRows;
  try {
    [read, drawn] = await Promise.all([
      calls.readFocus(),
      rowsAtSite(state, calls, options, props),
    ]);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return pass();
  }
  if (drawn !== "absent") {
    const focus = focusStateOf(read.value);
    if (drawn === "gate") {
      // No pill shows the focus now, so the focus ends and the command does nothing (R15.1).
      noteNoDraw(focus);
      state.focus.facts = undefined;
      state.lastRows = undefined;
    } else {
      noteDraw(focus, drawn.rows, drawn.focusFacts);
      state.focus.facts = drawn.focusFacts;
      state.lastRows = focusRows(focus, drawn.rows, props);
    }
    writeStateAfterDraw(state.writer, calls, "statuslineFocus", focusValueOf(focus), read);
  }
  return state.lastRows === undefined ? pass() : statuslineTree(state.lastRows, elements);
}
