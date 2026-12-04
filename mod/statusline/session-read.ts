// The session read and the gate read (SPEC-010 R16.1, R16.3): the reads that give the state values
// `statuslineSession`, the values that Claude Code owns, and `statuslineHost`, the gates of R1.2
// and the facts of the process. They run beside the draws: a draw of the statusline reads the two
// state values and makes no call for them. Each read also makes the facts that the keys and the
// dialogs of the keyboard focus read from the two values (R16.8). `session-events.ts` has what
// each event of the session does with the session value. `api.ts` gives the mods API calls; a
// test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { startAccount, writeAccountValue } from "./account-facts";
import type { AccountGetCalls, AccountReadCalls, AccountReadMemory } from "./account-facts";
import type { CutSwitch } from "./actions";
import { takeIntoCopy, writeState } from "./atoms";
import type { HostValue, SessionValue, StateRead, WriterCalls } from "./atoms";
import { effortLevel, savedEffort } from "./effort";
import type { ValueFacts } from "./focus";
import { putCutBack, writeFocusFacts } from "./focus-hooks";
import type { FocusCalls } from "./focus-hooks";
import { readGit, startRepo } from "./git";
import type { GitReadCalls, RepoGetCalls, RepoReadMemory } from "./git";
import { isDirectoryNameLong } from "./pills-left";
import type { RateLimit } from "./pills-right";
import { settled } from "./settled";
import { fixedCutOf } from "./values";
import type { OptionValues } from "./values";
import { isGateClosed } from "./version-gate";

/** The figures of `$.session.usage()` that the pills use. */
export type UsageReading = {
  readonly context: { readonly tokens?: number; readonly window: number };
  readonly rateLimits: readonly RateLimit[];
};

/**
 * The mods API calls of the session read, each as `api.ts` spells it, with the calls of the git
 * read, which the session read starts at a new directory.
 */
export type SessionReadCalls = GitReadCalls & {
  /** `$.session.cwd()`. */
  readonly cwd: () => Promise<string>;
  /** `$.session.model()`. */
  readonly model: () => Promise<string>;
  /** `$.session.usage()`, which costs nothing. */
  readonly usage: () => Promise<UsageReading>;
  /** The value of the `fast` row of `$.config.list()`: fast mode is on. `undefined` with no row. */
  readonly fastMode: () => Promise<boolean | undefined>;
  /** `$.settings.read({ key: "modelSettings" })`, for the saved effort level of the model. */
  readonly savedSettings: () => Promise<unknown>;
  /** `$.env.get("CLAUDE_CODE_EFFORT_LEVEL")`: the effort level that the variable sets (R2.3). */
  readonly effortVariable: () => Promise<string | undefined>;
  /** `modelLabel` of `$.session.usage({ breakdown: "summary" })`. */
  readonly modelLabel: () => Promise<string | undefined>;
};

/** The mods API calls of the gate read, each as `api.ts` spells it. */
export type GateReadCalls = {
  /**
   * `$.settings.read({ source: "policy", key: "statusLine" })`: the `statusLine` command of the
   * managed settings, and no value with none (R1.2, agent's choice 187). A command of the person
   * is no gate: the mod draws over it (DEC-216).
   */
  readonly statusLineSetting: () => Promise<unknown>;
  /** `isScreenReader` of `$.session.info()`; absent reads as false. */
  readonly isScreenReader: () => Promise<boolean>;
  /**
   * `$.settings.read({ key: "prefersReducedMotion" })`: `true` while the person has "Reduce
   * motion" on in `/config`; no value while the setting is not set (R15.5, agent's choice 126).
   */
  readonly reducedMotionSetting: () => Promise<unknown>;
  /** The version of Claude Code from `$.session.version()`. */
  readonly version: () => Promise<string | undefined>;
  /** `platform` of `$.session.info()`: `macos`, `linux`, `wsl`, `windows` or `unknown`. */
  readonly platform: () => Promise<string | undefined>;
  /**
   * `$.env.get("BRAIN_STATUSLINE_TEST_DIALOG")`: `1` turns on the test dialog of the multi
   * select (R15.8, agent's choice 44).
   */
  readonly testDialogVariable: () => Promise<string | undefined>;
};

/** The state values that the reads of this file write: the session read, and the gate read. */
type ReadKey = "statuslineSession" | "statuslineHost";

/** The reads of the two state values, each as `api.ts` spells it. */
export type StateGetCalls = {
  /**
   * `$.state.get` of each of the two state values: absent at version 0 while it is not written.
   * In a draw the call subscribes the site of the draw.
   */
  readonly getState: { readonly [Key in ReadKey]: () => Promise<StateRead<Key>> };
};

/** The read of the cut of the key `t`, as `api.ts` spells it. */
export type CutReadCalls = {
  /**
   * `$.state.get` of the value `statuslineSessionDirectoryCut`: the fixed cut of the directory
   * name for this session, which the key `t` sets (R15.6). `undefined` before the first `t`. In a
   * draw the call subscribes the site of the draw.
   */
  readonly sessionDirectoryCut: () => Promise<CutSwitch | undefined>;
};

/** The facts of the host that are fixed for a process (R16.3). */
type ProcessFacts = Pick<HostValue, "version" | "platform" | "testDialog">;

/** What the reads keep between two reads in one copy of the mod. */
export type ReadMemory = {
  /** The read that runs for each state value. One read of a kind at a time. */
  readonly running: Partial<Record<ReadKey, Promise<void>>>;
  /** The state values whose read was started again while it ran: one more read follows it. */
  readonly startedAgain: Set<ReadKey>;
  /**
   * The last gate read found a closed gate of R1.2, so each other read waits (R16.11). The gate
   * read that finds the gates open again starts them.
   */
  readsWait: boolean;
  /** The model name, with the model id that it was read for (R16.1). */
  modelName?: { readonly id: string | undefined; readonly name: string };
  /** The facts of the process, read one time for each copy of the mod (R16.3). */
  processFacts?: Promise<ProcessFacts>;
  /**
   * The variable `CLAUDE_CODE_EFFORT_LEVEL`, read one time for each copy of the mod (R2.3,
   * agent's choice 84): it is fixed for a process. `undefined` inside with no variable.
   */
  effortVariable?: Promise<string | undefined>;
};

/**
 * What a read uses of the memory of one copy of the mod: the writer of the state values, what the
 * keyboard focus keeps, what the reads keep, what the git read keeps, and what the account read
 * keeps.
 */
export type ValuesMemory = AccountReadMemory & {
  readonly reads: ReadMemory;
  readonly repo: RepoReadMemory;
};

export function newReadMemory(): ReadMemory {
  return { running: {}, startedAgain: new Set(), readsWait: false };
}

const NO_USAGE: UsageReading = { context: { window: 0 }, rateLimits: [] };

/**
 * The model name of a model id. It is read again only at a new model id (R16.1). A read that
 * gives no name is not kept, so the next session read asks again.
 */
async function modelNameOf(
  reads: ReadMemory,
  calls: SessionReadCalls,
  id: string | undefined,
): Promise<string | undefined> {
  const kept = reads.modelName;
  if (kept !== undefined && kept.id === id) {
    return kept.name;
  }
  const name = await settled(calls.modelLabel, undefined);
  reads.modelName = name === undefined ? undefined : { id, name };
  return name;
}

/**
 * The fields of the session value that the figures of `$.session.usage()` give: the context and
 * the usage limits, the last two fields of the value. `session.measure` carries the same figures.
 */
export function usageFields(usage: UsageReading): Pick<SessionValue, "context" | "usageLimits"> {
  const { tokens, window } = usage.context;
  return {
    context: { ...(tokens === undefined ? {} : { tokens }), window },
    usageLimits: usage.rateLimits.map(({ kind, percentUsed, resetsAt }) => ({
      kind,
      percentUsed,
      ...(resetsAt === undefined ? {} : { resetsAt }),
    })),
  };
}

/**
 * The two notes of the effort level in the session value (R16.9): the last `turn.step` of the
 * main conversation, the last text of the live `Welcome` site, and which one is the newer. Their
 * hooks own these fields, and the session read keeps them.
 */
type EffortNotes = Pick<SessionValue, "effortStep" | "effortWelcome" | "effortNewer">;

/**
 * What one session read gives: each field of the session value but the notes of the effort
 * level. A fact that the read could not get is `undefined`.
 */
type SessionReading = Pick<SessionValue, "directory" | "context" | "usageLimits"> & {
  readonly [Key in "modelId" | "modelName" | "effortVariable" | "effortSaved" | "fast"]?:
    | SessionValue[Key]
    | undefined;
};

/**
 * The session value from what a session read gave and from the notes of the effort level, with
 * one order of the fields: the writer compares a value as JSON text. A field with no value has
 * no key.
 */
export function sessionValueOf(reading: SessionReading, notes: EffortNotes): SessionValue {
  const { modelId, modelName, effortVariable, effortSaved, fast } = reading;
  const { effortStep, effortWelcome, effortNewer } = notes;
  return {
    directory: reading.directory,
    ...(modelId === undefined ? {} : { modelId }),
    ...(modelName === undefined ? {} : { modelName }),
    ...(effortStep === undefined ? {} : { effortStep }),
    ...(effortWelcome === undefined ? {} : { effortWelcome }),
    ...(effortNewer === undefined ? {} : { effortNewer }),
    ...(effortVariable === undefined ? {} : { effortVariable }),
    ...(effortSaved === undefined ? {} : { effortSaved }),
    ...(fast === undefined ? {} : { fast }),
    context: reading.context,
    usageLimits: reading.usageLimits,
  };
}

/**
 * One session read (R16.1, agent's choice 67): the directory, the model id, the usage and the
 * `fast` row in one read, with the saved effort setting of the model, and the model name at a new
 * model id. A failed read of the directory fails the session read. Each other fact that cannot be
 * read is left out, and the pills still draw. The variable `CLAUDE_CODE_EFFORT_LEVEL` is read
 * one time, with the first session read of this copy of the mod (R2.3, agent's choice 84).
 */
async function sessionReading(reads: ReadMemory, calls: SessionReadCalls): Promise<SessionReading> {
  reads.effortVariable ??= settled(calls.effortVariable, undefined);
  const [directory, modelId, usage, fast, savedSettings, effortVariable] = await Promise.all([
    calls.cwd(),
    settled(calls.model, undefined),
    settled(calls.usage, NO_USAGE),
    settled(calls.fastMode, undefined),
    settled(calls.savedSettings, undefined),
    reads.effortVariable,
  ]);
  const modelName = await modelNameOf(reads, calls, modelId);
  return {
    directory,
    modelId,
    modelName,
    effortVariable,
    effortSaved: savedEffort(savedSettings, modelId),
    fast,
    ...usageFields(usage),
  };
}

/** The version of Claude Code, the platform and the switch of the test dialog. */
async function processFacts(calls: GateReadCalls): Promise<ProcessFacts> {
  const [version, platform, testFlag] = await Promise.all([
    settled(calls.version, undefined),
    settled(calls.platform, undefined),
    settled(calls.testDialogVariable, undefined),
  ]);
  return {
    ...(version === undefined ? {} : { version }),
    ...(platform === undefined ? {} : { platform }),
    testDialog: testFlag === "1",
  };
}

/**
 * One gate read (R16.3): the two gates of R1.2 that the mod reads and the setting of reduced
 * motion, which can change, and the facts of the process, which this copy of the mod reads one
 * time. The gate of the command is a `statusLine` command of the managed settings: the prop
 * `isManaged` comes only with a draw, and each read needs this gate with no draw (R16.11).
 */
async function hostValue(reads: ReadMemory, calls: GateReadCalls): Promise<HostValue> {
  reads.processFacts ??= processFacts(calls);
  const [setting, isScreenReader, reducedMotion, facts] = await Promise.all([
    // A failed read counts as a managed command: the managed settings win.
    settled(calls.statusLineSetting, "unknown"),
    settled(calls.isScreenReader, false),
    // A failed read counts as no setting: the body of a dialog then moves row by row (R15.5).
    settled(calls.reducedMotionSetting, undefined),
    reads.processFacts,
  ]);
  return {
    commandSet: setting !== undefined && setting !== null,
    isScreenReader,
    ...facts,
    reducedMotion: reducedMotion === true,
  };
}

/**
 * The facts of the keyboard focus that come from the two state values (R16.8). The effort level
 * is the one that the model pill shows (R16.9).
 */
function valueFactsOf(session: SessionValue, host: HostValue, options: OptionValues): ValueFacts {
  const effort = effortLevel(session);
  return {
    directory: session.directory,
    directoryNameIsLong: isDirectoryNameLong(session.directory, options),
    directoryCutOptionOn: fixedCutOf(options, "statuslineDirectoryCut").on,
    ...(host.platform === undefined ? {} : { platform: host.platform }),
    ...(session.fast === undefined ? {} : { fastRow: session.fast }),
    ...(session.modelId === undefined ? {} : { modelId: session.modelId }),
    ...(effort === undefined ? {} : { effort }),
    testDialog: host.testDialog,
    reducedMotion: host.reducedMotion,
  };
}

/**
 * Writes the facts of the focus value that come from the two state values, as the writer's copy
 * has them now (R16.8, `writeFocusFacts`). The facts wait until the writer has the two values.
 */
export async function writeValueFacts(
  memory: ValuesMemory,
  calls: FocusCalls,
  options: OptionValues,
): Promise<void> {
  const { statuslineSession: session, statuslineHost: host } = memory.writer.copy;
  if (session !== undefined && host !== undefined) {
    await writeFocusFacts(memory, calls, valueFactsOf(session, host, options));
  }
}

/**
 * One read of a state value with the write of what it gave (`readAndWrite`): the function makes
 * the value at the time of its write, so that it can keep a field that a hook wrote while the
 * read ran.
 */
type ReadAndWrite = () => Promise<void>;

/**
 * One read with the write of its value, and the write of the facts of the focus value that come
 * from the two values (`writeValueFacts`). It never rejects: an error goes to the debug log, and
 * the value stays.
 */
async function readAndWriteFacts(
  memory: ValuesMemory,
  calls: FocusCalls,
  options: OptionValues,
  key: ReadKey,
  readAndWrite: ReadAndWrite,
): Promise<void> {
  try {
    await readAndWrite();
    if (key === "statuslineSession") {
      // The account value has the weekly limit of the model of the session alone (R6.4, R16.7):
      // a new model id gives the limit of that model at once, from the facts of the last account
      // read.
      await writeAccountValue(memory, calls, options);
    }
    await writeValueFacts(memory, calls, options);
  } catch (error) {
    calls.log(`statusline read of ${key}: ${String(error)}`);
  }
}

/**
 * The reads of a state value, one at a time, until no start came while the last one ran. A read
 * that ran when an event came can hold a value from before the event, so one more read follows
 * it: one read for all the starts of that time, not one for each start (R16.1).
 */
async function runReads(
  memory: ValuesMemory,
  calls: FocusCalls,
  options: OptionValues,
  key: ReadKey,
  readAndWrite: ReadAndWrite,
): Promise<void> {
  const { running, startedAgain } = memory.reads;
  try {
    do {
      startedAgain.delete(key);
      await readAndWriteFacts(memory, calls, options, key, readAndWrite);
    } while (startedAgain.has(key));
  } finally {
    running[key] = undefined;
  }
}

/**
 * Starts a read of a state value: one read, and one write when the value changed (R16.4). The
 * write draws each site that read the value. A start while a read of the same value runs starts
 * no second read beside it: one more read follows the read that runs (`runReads`), and the
 * promise ends after that one. It never rejects.
 */
function startRead(
  memory: ValuesMemory,
  calls: FocusCalls,
  options: OptionValues,
  key: ReadKey,
  readAndWrite: ReadAndWrite,
): Promise<void> {
  const { running, startedAgain } = memory.reads;
  const reading = running[key];
  if (reading !== undefined) {
    startedAgain.add(key);
    return reading;
  }
  const started = runReads(memory, calls, options, key, readAndWrite);
  running[key] = started;
  return started;
}

/**
 * What one session read gives. A directory that differs from the directory of the session value
 * starts the git read (R16.3), and the session read does not wait for it. The first directory of
 * a copy of the mod starts none: `session.start` starts the git read itself.
 */
async function sessionValueAtDirectory(
  memory: ValuesMemory,
  calls: SessionReadCalls,
  options: OptionValues,
): Promise<SessionReading> {
  const reading = await sessionReading(memory.reads, calls);
  const before = memory.writer.copy.statuslineSession;
  if (before !== undefined && before.directory !== reading.directory) {
    // The git read never rejects.
    void readGit(memory, calls, options);
  }
  return reading;
}

/**
 * The session read, which writes the state value `statuslineSession` (R16.1). A hook starts it
 * and does not wait for it (`startRead`). The read owns each field but the notes of the effort
 * level: it keeps those as the writer's copy has them at the time of the write, so a note that a
 * hook wrote while the read ran stays (R16.9). While a gate of R1.2 is closed, no read starts
 * (R16.11).
 */
export function readSession(
  memory: ValuesMemory,
  calls: SessionReadCalls & FocusCalls,
  options: OptionValues,
): Promise<void> {
  const { writer } = memory;
  if (isGateClosed(writer.copy.statuslineHost)) {
    return Promise.resolve();
  }
  return startRead(memory, calls, options, "statuslineSession", async () => {
    const reading = await sessionValueAtDirectory(memory, calls, options);
    const notes = writer.copy.statuslineSession ?? {};
    await writeState(writer, calls, "statuslineSession", sessionValueOf(reading, notes));
  });
}

/**
 * The mods API calls of the gate read with those of each read that waits for it (R16.11): the
 * session read, the git read with the pull request read, and the account read, each with the
 * read of its state value.
 */
export type GateCalls = GateReadCalls &
  SessionReadCalls &
  RepoGetCalls &
  AccountReadCalls &
  AccountGetCalls;

/**
 * Starts each read but the gate read: the session read, the git read and then the pull request
 * read (`startRepo`), and the account read (`startAccount`). No read rejects.
 */
async function startReads(
  memory: ValuesMemory,
  calls: GateCalls,
  options: OptionValues,
): Promise<void> {
  await Promise.all([
    readSession(memory, calls, options),
    startRepo(memory, calls, options),
    startAccount(memory, calls, options),
  ]);
}

/**
 * The gate read, which writes the state value `statuslineHost` (R16.3, `startRead`). While a gate
 * of R1.2 is closed, only this read runs (R16.11, agent's choice 94): each other read asks
 * `isGateClosed` at its start, so it runs for no statusline that does not draw. When this read
 * finds the gates open after a closed gate, each of those reads starts at once, and the gate
 * read does not wait for them.
 */
export async function readGates(
  memory: ValuesMemory,
  calls: GateCalls,
  options: OptionValues,
): Promise<void> {
  const { writer, reads } = memory;
  await startRead(memory, calls, options, "statuslineHost", async () => {
    await writeState(writer, calls, "statuslineHost", await hostValue(reads, calls));
  });
  const waited = reads.readsWait;
  reads.readsWait = isGateClosed(writer.copy.statuslineHost);
  if (waited && !reads.readsWait) {
    void startReads(memory, calls, options);
  }
}

/**
 * The mods API calls of the start of the two values: each read, the writer, and the read of the
 * cut of the key `t`, which the start takes into the writer's copy.
 */
export type ValueCalls = SessionReadCalls &
  GateReadCalls &
  StateGetCalls &
  CutReadCalls &
  FocusCalls;

/**
 * Reads a state value into the writer's copy, as Claude Code holds it now (`takeIntoCopy`). After
 * a reload of the mod the value is there, and in a new session it is absent. A failed read leaves
 * the copy as it is, and one line goes to the debug log.
 */
async function readIntoCopy<Key extends ReadKey>(
  memory: ValuesMemory,
  calls: StateGetCalls & FocusCalls,
  key: Key,
): Promise<void> {
  try {
    const { value } = await calls.getState[key]();
    takeIntoCopy(memory.writer, key, value);
  } catch (error) {
    calls.log(`statusline state ${key}: not read, ${String(error)}`);
  }
}

/**
 * Reads the cut of the key `t` into the writer's copy, as Claude Code holds it now
 * (`takeIntoCopy`): after a reload of the mod the new copy can then write a cut that the key
 * turned on again after `/clear` (R16.5, agent's choice 83). A cut that the key turned off comes
 * back by itself, and the new copy has no moment of that key: it puts the cut back at once
 * (DEC-206, `putCutBack`). A failed read leaves the copy as it is, and one line goes to the debug
 * log.
 */
async function readCutIntoCopy(
  memory: ValuesMemory,
  calls: CutReadCalls & WriterCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const cut = await calls.sessionDirectoryCut();
    takeIntoCopy(memory.writer, "statuslineSessionDirectoryCut", cut);
    await putCutBack(memory, calls, options);
  } catch (error) {
    calls.log(`statusline state statuslineSessionDirectoryCut: not read, ${String(error)}`);
  }
}

/**
 * The start of the values in a copy of the mod (`session.start`, R16.5). A reload of the mod
 * keeps each state value: the new copy first reads each one into its writer's copy, so each read
 * then writes only what differs. It reads the cut of the key `t` into the copy too, and puts a
 * cut back that the key turned off (`readCutIntoCopy`). A value that a hook wrote before the
 * answer of its read stays in the copy (`takeIntoCopy` of `atoms.ts`). In a new session each value
 * is absent, and each read writes its value.
 * The gate read runs first. Each other read starts when it found the gates of R1.2 open; with a
 * closed gate each one waits for the gate read that finds them open (R16.11, `readGates`). It
 * never rejects.
 */
export async function startValues(
  memory: ValuesMemory,
  calls: ValueCalls & GateCalls,
  options: OptionValues,
): Promise<void> {
  await Promise.all([
    readIntoCopy(memory, calls, "statuslineSession"),
    readIntoCopy(memory, calls, "statuslineHost"),
    readCutIntoCopy(memory, calls, options),
  ]);
  await readGates(memory, calls, options);
  if (!memory.reads.readsWait) {
    await startReads(memory, calls, options);
  }
}
