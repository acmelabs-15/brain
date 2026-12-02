// The draw at the `StatusLine` site (SPEC-010 R1, R2): the gates of R1.2, the reads of the inputs
// of R2, the layout and the tree. `api.ts` gives the mods API calls and the elements; a test gives
// a stand-in. When a gate fails, the draw gives what `next(e)` gives, so a person's own command
// shows unchanged (R1.3).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountFacts, accountPillInputs, newAccountFactsState } from "./account-pills";
import type { AccountFactCalls, AccountFactsState } from "./account-pills";
import { readRepo } from "./git";
import type { GitCalls } from "./git";
import { parseFontRecord, parseNameList } from "./icons";
import type { NameList } from "./icons";
import { statuslineRows } from "./layout";
import type { Cell } from "./layout";
import { leftPills } from "./pills-left";
import type { RepoInput } from "./pills-left";
import { rightPills } from "./pills-right";
import type { RateLimit } from "./pills-right";
import { newPullRequestState, pullRequestOf } from "./pull-request";
import type { PullRequestCalls, PullRequestState } from "./pull-request";
import { statuslineTree } from "./tree";
import type { TreeElements } from "./tree";
import { isStatuslineOn } from "./values";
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

/** The mods API calls of a draw, each as `api.ts` spells it. */
export type DrawCalls = ReadCalls & {
  /** `$.settings.read({ key: "statusLine" })`: no value with no command (RES-295). */
  readonly statusLineSetting: () => Promise<unknown>;
  /** `isScreenReader` of `$.session.info()`; absent reads as false. */
  readonly isScreenReader: () => Promise<boolean>;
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
  /** The `fast` row of `$.config.list()` is on. */
  readonly fastMode: () => Promise<boolean>;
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
};

/** The facts that change slowly: read at the first draw, at a change of directory and each 5 s. */
type SlowFacts = {
  readonly commandSet: boolean;
  readonly isScreenReader: boolean;
  readonly version?: string;
  readonly repo?: RepoInput;
  readonly modelLabel?: string;
  readonly savedSettings?: unknown;
};

type Icons = { readonly names: NameList; readonly fontCodes?: ReadonlySet<number> };

/** What the draw keeps between two draws in one copy of the mod. */
export type DrawState = {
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
type SlowRead = {
  readonly key: string;
  readAt: number;
  latest?: SlowFacts;
  reading?: Promise<SlowFacts>;
};

/** The fields of a `turn.step` event that the effort chain reads. */
export type TurnStep = { readonly effort?: unknown; readonly agentId?: string };

/** The props of the `Welcome` site that the effort chain reads. */
export type WelcomeProps = { readonly model: string; readonly isLive: boolean };

// The git state and the other slow facts are read each 5 seconds (R2.1, agent's choice 3).
const SLOW_READ_MS = 5000;

export function newDrawState(): DrawState {
  return {};
}

/** A `turn.step` of the main conversation: its typed effort wins from now on (R2.3). */
export function noteTurnStep(state: DrawState, step: TurnStep): void {
  if (step.agentId !== undefined) {
    return;
  }
  state.turnStep = typeof step.effort === "string" ? { effort: step.effort } : {};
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
    state.account.stale = true;
  }
}

/** The answer of a call, or `fallback` when it fails. */
async function settled<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch {
    return fallback;
  }
}

async function readSlowFacts(calls: DrawCalls, directory: string): Promise<SlowFacts> {
  const [setting, isScreenReader, version, repo, modelLabel, savedSettings] = await Promise.all([
    // A failed read counts as a command: the person's command wins (DEC-128).
    settled(calls.statusLineSetting, "unknown"),
    settled(calls.isScreenReader, false),
    settled(calls.version, undefined),
    directory === "" ? undefined : readRepo(calls, directory),
    settled(calls.modelLabel, undefined),
    settled(calls.savedSettings, undefined),
  ]);
  return {
    commandSet: setting !== undefined && setting !== null,
    isScreenReader,
    ...(version === undefined ? {} : { version }),
    ...(repo === undefined ? {} : { repo }),
    ...(modelLabel === undefined ? {} : { modelLabel }),
    savedSettings,
  };
}

/** A new read of the slow facts beside the draws. It never rejects: each read has its fallback. */
async function refreshSlowFacts(
  slow: SlowRead,
  calls: DrawCalls,
  directory: string,
): Promise<SlowFacts> {
  const facts = await readSlowFacts(calls, directory);
  slow.latest = facts;
  slow.reading = undefined;
  return facts;
}

/**
 * The slow facts of a directory and a model. The first draw and a change of either one wait for a
 * new read: the git state and the model name belong to them. After that, a read each 5 s runs
 * beside the draws, and each draw takes the last answer, so no draw waits for git.
 */
async function slowFacts(
  state: DrawState,
  calls: DrawCalls,
  read: { readonly directory: string; readonly modelId?: string; readonly now: number },
): Promise<SlowFacts> {
  const { directory, now } = read;
  const key = `${directory}\n${read.modelId ?? ""}`;
  const slow = state.slow?.key === key ? state.slow : undefined;
  if (slow?.latest === undefined) {
    if (slow?.reading !== undefined) {
      return await slow.reading;
    }
    const reading = readSlowFacts(calls, directory);
    const entry: SlowRead = { key, readAt: now, reading };
    state.slow = entry;
    const facts = await reading;
    entry.latest = facts;
    entry.reading = undefined;
    return facts;
  }
  const age = now - slow.readAt;
  if ((age >= SLOW_READ_MS || age < 0) && slow.reading === undefined) {
    slow.readAt = now;
    slow.reading = refreshSlowFacts(slow, calls, directory);
  }
  return slow.latest;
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

/** The rows of the statusline, or `undefined` when a gate of R1.2 fails after the props. */
async function drawRows(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Cell[][] | undefined> {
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
  const [usage, fast, icon, account] = await Promise.all([
    settled(calls.usage, NO_USAGE),
    settled(calls.fastMode, false),
    icons(state, calls),
    accountFacts(state.account, calls, options, now),
  ]);
  const rateLimits = usage.rateLimits.map(({ kind, percentUsed, resetsAt }) => ({
    kind,
    percentUsed,
    ...(resetsAt === undefined ? {} : { resetsAt }),
  }));
  // The age limits of R6.6 hold at each draw: the facts are a minute old at most, the clock is new.
  const { account: figures, weeklyPercent } = accountPillInputs({
    ...(account.data === undefined ? {} : { data: account.data }),
    options,
    hasLogin: account.hasLogin,
    rateLimits,
    ...(modelId === undefined ? {} : { modelId }),
    now,
  });
  const repo = withPullRequest(state, calls, { repo: slow.repo, options, now });
  const left = leftPills({
    directory,
    ...(repo === undefined ? {} : { repo }),
    model: {
      ...(modelId === undefined ? {} : { id: modelId }),
      ...(slow.modelLabel === undefined ? {} : { name: slow.modelLabel }),
      effort: {
        ...(state.turnStep === undefined ? {} : { turnStep: state.turnStep }),
        ...(state.welcomeText === undefined ? {} : { welcomeText: state.welcomeText }),
        savedSettings: slow.savedSettings,
      },
      fast,
      ...(weeklyPercent === undefined ? {} : { weeklyPercent }),
    },
    options,
    ...icon,
  });
  const right = rightPills({
    context: usage.context,
    rateLimits,
    ...(figures === undefined ? {} : { account: figures }),
    ...(account.extraUsageDisabledReason === undefined
      ? {}
      : { extraUsageDisabledReason: account.extraUsageDisabledReason }),
    hasLogin: account.hasLogin,
    now,
    options,
    ...icon,
  });
  return statuslineRows({ left, right, columns: props.columns, maxRows: props.maxRows });
}

/**
 * The answer of the `StatusLine` hook (R1): the tree of the layout while each gate of R1.2 holds,
 * else what `pass` (`next(e)`) gives. With the option off it calls no API. An error goes to the
 * debug log, and the hook then gives `next(e)`.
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
  if (!isStatuslineOn(options) || props.text !== null || props.isManaged) {
    return pass();
  }
  let rows: Cell[][] | undefined;
  try {
    rows = await drawRows(state, calls, options, props);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return pass();
  }
  return rows === undefined ? pass() : statuslineTree(rows, elements);
}
