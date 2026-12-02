// The draw at the `StatusLine` site (SPEC-010 R1, R2): the gates of R1.2, the reads of the inputs
// of R2, the layout and the tree. `api.ts` gives the mods API calls and the elements; a test gives
// a stand-in. When a gate fails, the draw gives what `next(e)` gives, so a person's own command
// shows unchanged (R1.3).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { readRepo } from "./git";
import type { GitCalls } from "./git";
import { parseFontRecord, parseNameList } from "./icons";
import type { NameList } from "./icons";
import { statuslineRows } from "./layout";
import { statuslineOptions } from "./options";
import { leftPills } from "./pills-left";
import type { RepoInput } from "./pills-left";
import { rightPills } from "./pills-right";
import type { RateLimit } from "./pills-right";
import { statuslineTree } from "./tree";
import type { TreeElements } from "./tree";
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

/** The mods API calls of a draw, each as `api.ts` spells it. */
export type DrawCalls = GitCalls & {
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
  icons?: Promise<Icons>;
  slow?: {
    readonly directory: string;
    readonly readAt: number;
    readonly facts: Promise<SlowFacts>;
  };
};

// The git state and the other slow facts are read each 5 seconds (R2.1, agent's choice 3).
const SLOW_READ_MS = 5000;

export function newDrawState(): DrawState {
  return {};
}

/** A `turn.step` of the main conversation: its typed effort wins from now on (R2.3). */
export function noteTurnStep(
  state: DrawState,
  step: { readonly effort?: unknown; readonly agentId?: string },
): void {
  if (step.agentId !== undefined) {
    return;
  }
  state.turnStep = typeof step.effort === "string" ? { effort: step.effort } : {};
}

/** The text of a live `Welcome` site: the first source of the effort chain (R2.3). */
export function noteWelcome(
  state: DrawState,
  props: { readonly model: string; readonly isLive: boolean },
): void {
  if (props.isLive) {
    state.welcomeText = props.model;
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

/** The option `statusline` is `on`. Its default is `off`, and a value out of its list counts as it. */
export function isStatuslineOn(options: OptionValues): boolean {
  const option = statuslineOptions.find((row) => row.key === "statusline");
  const value = options.statusline;
  const known =
    option?.kind === "pick" && typeof value === "string" && option.values.includes(value);
  return (known ? value : option?.default) === "on";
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

/** The slow facts: the last read while it is younger than 5 s and for the same directory. */
function slowFacts(
  state: DrawState,
  calls: DrawCalls,
  directory: string,
  now: number,
): Promise<SlowFacts> {
  const { slow } = state;
  const age = slow === undefined ? Number.POSITIVE_INFINITY : now - slow.readAt;
  if (slow !== undefined && slow.directory === directory && age >= 0 && age < SLOW_READ_MS) {
    return slow.facts;
  }
  const facts = readSlowFacts(calls, directory);
  state.slow = { directory, readAt: now, facts };
  return facts;
}

async function loadIcons(calls: DrawCalls): Promise<Icons> {
  const [namesText, recordText] = await Promise.all([
    settled(calls.nameListText, ""),
    settled(calls.fontRecordText, undefined),
  ]);
  const fontCodes = parseFontRecord(recordText);
  return { names: parseNameList(namesText), ...(fontCodes === undefined ? {} : { fontCodes }) };
}

/** The name list and the font record, read once; a failed read of the list is tried again. */
async function icons(state: DrawState, calls: DrawCalls): Promise<Icons> {
  state.icons ??= loadIcons(calls);
  const loaded = await state.icons;
  if (loaded.names.codes.size === 0) {
    state.icons = undefined;
  }
  return loaded;
}

const NO_USAGE: UsageReading = { context: { window: 0 }, rateLimits: [] };

/** The rows of the statusline, or `undefined` when a gate of R1.2 fails after the props. */
async function drawRows(
  state: DrawState,
  calls: DrawCalls,
  options: OptionValues,
  props: SiteProps,
): Promise<Parameters<typeof statuslineTree>[0] | undefined> {
  const [directory, now] = await Promise.all([calls.cwd(), settled(calls.now, Date.now())]);
  const slow = await slowFacts(state, calls, directory, now);
  if (slow.commandSet || slow.isScreenReader || !meetsVersionGate(slow.version)) {
    return undefined;
  }
  const [modelId, usage, fast, { names, fontCodes }] = await Promise.all([
    settled(calls.model, undefined),
    settled(calls.usage, NO_USAGE),
    settled(calls.fastMode, false),
    icons(state, calls),
  ]);
  const rateLimits = usage.rateLimits.map(({ kind, percentUsed, resetsAt }) => ({
    kind,
    percentUsed,
    ...(resetsAt === undefined ? {} : { resetsAt }),
  }));
  // With no account data the progress icon shows the `seven_day` limit (R6.4); task 23 adds the
  // account data.
  const weeklyPercent = rateLimits.find((limit) => limit.kind === "seven_day")?.percentUsed;
  const icon = { names, ...(fontCodes === undefined ? {} : { fontCodes }) };
  const left = leftPills({
    directory,
    ...(slow.repo === undefined ? {} : { repo: slow.repo }),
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
  // No account data and no login yet: task 23 fills both (R6.7, DEC-157).
  const right = rightPills({
    context: usage.context,
    rateLimits,
    hasLogin: false,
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
  let rows: Parameters<typeof statuslineTree>[0] | undefined;
  try {
    rows = await drawRows(state, calls, options, props);
  } catch (error) {
    calls.log(`statusline draw: ${String(error)}`);
    return pass();
  }
  return rows === undefined ? pass() : statuslineTree(rows, elements);
}
