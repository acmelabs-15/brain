// The session read and the gate read (SPEC-010 R16.1, R16.3): the reads that give the state values
// `statuslineSession`, the values that Claude Code owns, and `statuslineHost`, the gates of R1.2
// and the facts of the process. They run beside the draws: a draw of the statusline reads the two
// state values and makes no call for them. Each read also makes the facts that the keys and the
// dialogs of the keyboard focus read from the two values (R16.8). The file also has what each
// event of the session does with the session value (R16.3, R16.5): it starts the session read,
// or it writes what the event carries. Two events carry a note of the effort level (R16.9):
// `turn.step`, and a draw of the `Welcome` site. `api.ts` gives the mods API calls; a test gives
// a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { startAccount, writeAccountValue } from "./account-facts";
import type { AccountGetCalls, AccountReadCalls, AccountReadMemory } from "./account-facts";
import type { CutSwitch } from "./actions";
import { takeIntoCopy, writeState, writeStateAgain } from "./atoms";
import type { HostValue, SessionValue, StateRead, WriterCalls } from "./atoms";
import { effortLevel, savedEffort } from "./effort";
import type { ValueFacts } from "./focus";
import { writeFocusFacts } from "./focus-hooks";
import type { FocusCalls } from "./focus-hooks";
import { readGit, startRepo } from "./git";
import type { GitReadCalls, RepoGetCalls, RepoReadMemory } from "./git";
import { isDirectoryNameLong } from "./pills-left";
import type { RateLimit } from "./pills-right";
import { settled } from "./settled";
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
  /** `$.settings.read({ key: "statusLine" })`: no value with no command (RES-295). */
  readonly statusLineSetting: () => Promise<unknown>;
  /** `isScreenReader` of `$.session.info()`; absent reads as false. */
  readonly isScreenReader: () => Promise<boolean>;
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
function usageFields(usage: UsageReading): Pick<SessionValue, "context" | "usageLimits"> {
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
function sessionValueOf(reading: SessionReading, notes: EffortNotes): SessionValue {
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
 * One gate read (R16.3): the two gates of R1.2 that the mod reads, which can change, and the
 * facts of the process, which this copy of the mod reads one time.
 */
async function hostValue(reads: ReadMemory, calls: GateReadCalls): Promise<HostValue> {
  reads.processFacts ??= processFacts(calls);
  const [setting, isScreenReader, facts] = await Promise.all([
    // A failed read counts as a command: the person's command wins (DEC-128).
    settled(calls.statusLineSetting, "unknown"),
    settled(calls.isScreenReader, false),
    reads.processFacts,
  ]);
  return { commandSet: setting !== undefined && setting !== null, isScreenReader, ...facts };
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
    ...(host.platform === undefined ? {} : { platform: host.platform }),
    ...(session.fast === undefined ? {} : { fastRow: session.fast }),
    ...(session.modelId === undefined ? {} : { modelId: session.modelId }),
    ...(effort === undefined ? {} : { effort }),
    testDialog: host.testDialog,
  };
}

/**
 * Writes the facts of the focus value that come from the two state values, as the writer's copy
 * has them now (R16.8, `writeFocusFacts`). The facts wait until the writer has the two values.
 */
async function writeValueFacts(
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
 * (`takeIntoCopy`): after a reload of the mod the new copy can then write it again after `/clear`
 * (R16.5, agent's choice 83). A failed read leaves the copy as it is, and one line goes to the
 * debug log.
 */
async function readCutIntoCopy(
  memory: ValuesMemory,
  calls: CutReadCalls & WriterCalls,
): Promise<void> {
  try {
    const cut = await calls.sessionDirectoryCut();
    takeIntoCopy(memory.writer, "statuslineSessionDirectoryCut", cut);
  } catch (error) {
    calls.log(`statusline state statuslineSessionDirectoryCut: not read, ${String(error)}`);
  }
}

/**
 * The start of the values in a copy of the mod (`session.start`, R16.5). A reload of the mod
 * keeps each state value: the new copy first reads each one into its writer's copy, so each read
 * then writes only what differs. It reads the cut of the key `t` into the copy too. A value that
 * a hook wrote before the answer of its read stays in the copy (`takeIntoCopy` of `atoms.ts`). In
 * a new session each value is absent, and each read writes its value.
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
    readCutIntoCopy(memory, calls),
  ]);
  await readGates(memory, calls, options);
  if (!memory.reads.readsWait) {
    await startReads(memory, calls, options);
  }
}

// The events of the session (R16.3, R16.5). Each function is what a hook of `api.ts` does with
// its event: it notes what the event carries, or starts the session read, and does not wait for
// the read, so the hook passes its event on at once (R16.1).

/**
 * Writes a change of the session value that an event carries, with no read: `change` gets the
 * value as the writer's copy has it, so each field that the event does not own stays. Before the
 * first session read wrote the value, nothing is written: that read gives the value in full. The
 * hook does not wait for the write, which never rejects.
 */
function writeSession(
  memory: ValuesMemory,
  calls: WriterCalls,
  change: (session: SessionValue) => SessionValue,
): void {
  const session = memory.writer.copy.statuslineSession;
  if (session !== undefined) {
    void writeState(memory.writer, calls, "statuslineSession", change(session));
  }
}

/** A note of the effort level, as its hook gives it: the fields of the session value that it sets. */
type EffortNote =
  | { readonly effortStep: { readonly level?: string }; readonly effortNewer: "step" }
  | { readonly effortWelcome: string; readonly effortNewer: "welcome" };

/** The mods API calls of a note of the effort level: it can need the first session value. */
type NoteCalls = SessionReadCalls & StateGetCalls & FocusCalls;

/**
 * The session value of the writer's copy, for a note of a hook. A note can come before
 * `session.start` filled the copy: after a reload the `Welcome` site draws 5 to 8 ms before that
 * event (RES-308). The copy then takes the value that Claude Code holds, which a reload keeps. A
 * new session has no value: the note waits for the session read that runs, or starts one. It
 * gives `undefined` when that read failed.
 */
async function sessionForNote(
  memory: ValuesMemory,
  calls: NoteCalls,
  options: OptionValues,
): Promise<SessionValue | undefined> {
  const { writer, reads } = memory;
  if (writer.copy.statuslineSession === undefined) {
    const held = await settled(calls.getState.statuslineSession, undefined);
    writer.copy.statuslineSession ??= held?.value;
  }
  if (writer.copy.statuslineSession === undefined) {
    await (reads.running.statuslineSession ?? readSession(memory, calls, options));
  }
  return writer.copy.statuslineSession;
}

/**
 * Writes a note of the effort level into the session value (R16.9), with no read. Each other
 * field stays as the writer's copy has it at the time of the write, so a write of the session
 * read that came first is not lost. The facts of the focus value follow, for the Model dialog
 * (`writeValueFacts`). A `Welcome` text that is the text of the note before is no new note
 * (agent's choice 69): nothing is written then, and it gives false. A note that comes while a
 * gate of R1.2 is closed is not written either, and no read runs for it (R16.11, agent's choice
 * 97). It never rejects.
 */
async function noteEffort(
  memory: ValuesMemory,
  calls: NoteCalls,
  options: OptionValues,
  note: EffortNote,
): Promise<boolean> {
  if (isGateClosed(memory.writer.copy.statuslineHost)) {
    return false;
  }
  try {
    const session = await sessionForNote(memory, calls, options);
    const isTextOfBefore = "effortWelcome" in note && note.effortWelcome === session?.effortWelcome;
    if (session === undefined || isTextOfBefore) {
      return false;
    }
    const next = sessionValueOf(session, { ...session, ...note });
    await writeState(memory.writer, calls, "statuslineSession", next);
    await writeValueFacts(memory, calls, options);
    return true;
  } catch (error) {
    calls.log(`statusline effort note: ${String(error)}`);
    return false;
  }
}

/** The fields of a `turn.step` event that the mod reads. */
export type TurnStep = {
  /** `e.effort`: the effort level of the request; absent on a model with no effort (RES-272). */
  readonly effort?: unknown;
  /** The sub-agent of the step; absent for the main conversation. */
  readonly agentId?: string;
};

/**
 * `turn.step` (R16.3, R16.9): a step of the main conversation writes its effort level into the
 * session value as the newer note, and starts the session read. The event comes before each
 * model request, and it carries no other value of the session: a read then gives the directory
 * after a `cd` of a tool, and the token count of the request before (RES-308, run b1). The step
 * of a sub-agent does not change the main conversation. The hook waits for neither.
 */
export function atTurnStep(
  memory: ValuesMemory,
  calls: NoteCalls,
  options: OptionValues,
  step: TurnStep,
): void {
  if (step.agentId !== undefined) {
    return;
  }
  const effortStep = typeof step.effort === "string" ? { level: step.effort } : {};
  void noteEffort(memory, calls, options, { effortStep, effortNewer: "step" });
  void readSession(memory, calls, options);
}

/** The props of the `Welcome` site that the mod reads. */
export type WelcomeProps = {
  /** The text of the site, such as `Haiku 5.5 with low effort` (RES-272). */
  readonly model: string;
  /** False for a copy of the header in the transcript: it is not the session's. */
  readonly isLive: boolean;
};

/**
 * The note of a text of the live `Welcome` site, after the draw. A new text can also name a new
 * model, so the session read starts then (R16.3). It never rejects.
 */
async function noteWelcomeText(
  memory: ValuesMemory,
  calls: NoteCalls,
  options: OptionValues,
  text: string,
): Promise<void> {
  if (await noteEffort(memory, calls, options, { effortWelcome: text, effortNewer: "welcome" })) {
    await readSession(memory, calls, options);
  }
}

/**
 * A draw of the `Welcome` site (R16.3, R16.9): a new text of the live site is the newer note of
 * the effort level. Claude Code draws the site again at each change of the effort level that it
 * holds, and for other causes with the same text (RES-307). A render hook cannot write a state
 * value, so the write starts through `$.clock.after(0)`, after the draw (R16.4). The write makes
 * its value then, from the writer's copy of that time (`noteEffort`).
 */
export function atWelcomeDraw(
  memory: ValuesMemory,
  calls: NoteCalls,
  options: OptionValues,
  welcome: WelcomeProps,
): void {
  if (welcome.isLive) {
    calls.after(() => {
      void noteWelcomeText(memory, calls, options, welcome.model);
    });
  }
}

/**
 * `session.measure` (R16.3): the event carries the context and the usage limits, the figures of
 * `$.session.usage()` after a turn of the main conversation. They go into the session value with
 * no read (`writeSession`).
 */
export function atSessionMeasure(
  memory: ValuesMemory,
  calls: WriterCalls,
  measure: UsageReading,
): void {
  writeSession(memory, calls, (session) => ({ ...session, ...usageFields(measure) }));
}

/**
 * `session.state` (R16.3): at `idle` the session read starts. A turn, a command and a `!` command
 * each end with `idle`, and no other event tells a new directory (RES-308, run b2).
 */
export function atSessionState(
  memory: ValuesMemory,
  calls: SessionReadCalls & FocusCalls,
  options: OptionValues,
  state: { readonly status: string },
): void {
  if (state.status === "idle") {
    void readSession(memory, calls, options);
  }
}

/**
 * The answer of `pass` (`next(e)`), unchanged, and then what the mod does with it (`note`). An
 * error of the mod goes to the debug log, and the hook still gives the answer: one error of a
 * hook stops the full mod (DEC-164). A rejection of `pass` is the answer of Claude Code, and it
 * goes on to the caller.
 */
async function afterPass<Result>(
  calls: Pick<WriterCalls, "log">,
  event: string,
  pass: () => Promise<Result>,
  note: (result: Result) => void,
): Promise<Result> {
  const result = await pass();
  try {
    note(result);
  } catch (error) {
    calls.log(`statusline ${event}: ${String(error)}`);
  }
  return result;
}

/** The rows of `/config` whose value the session value holds: fast mode, and the model. */
const SESSION_ROWS: ReadonlySet<string> = new Set(["fast", "model"]);

/**
 * `config.set` (R16.3): the answer of `pass` (`next(e)`), unchanged. After a change of the `fast`
 * row or of the `model` row resolved, the session read starts: the row then has its new value
 * (RES-308, run a1). The event comes for a change by the person, not for the mod's own
 * `$.config.set`, which `runActions` follows with its own read.
 */
export function afterConfigSet<Result>(
  memory: ValuesMemory,
  calls: SessionReadCalls & FocusCalls,
  options: OptionValues,
  row: { readonly key: string },
  pass: () => Promise<Result>,
): Promise<Result> {
  return afterPass(calls, "config.set", pass, () => {
    if (SESSION_ROWS.has(row.key)) {
      void readSession(memory, calls, options);
    }
  });
}

/** The session value with no token count, as Claude Code has none until its next response. */
function withNoTokens(session: SessionValue): SessionValue {
  return { ...session, context: { window: session.context.window } };
}

/**
 * `session.compact` (R16.5, agent's choice 70): the answer of `pass` (`next(e)`), unchanged.
 * After a compaction of the main conversation resolved with no `skip`, the token count is absent
 * in the session value. The mod makes no read for it: no event tells the new count, and a read at
 * that time gives the count of before the compaction (RES-308, runs b1 and b2). `precompute`
 * installs nothing, a skip leaves the conversation as it is, and the compaction of a sub-agent
 * does not change the main conversation.
 */
export function afterSessionCompact<Result extends { readonly skip?: string }>(
  memory: ValuesMemory,
  calls: WriterCalls,
  compaction: { readonly trigger: string; readonly agentId?: string },
  pass: () => Promise<Result>,
): Promise<Result> {
  return afterPass(calls, "session.compact", pass, (result) => {
    if (
      compaction.agentId === undefined &&
      compaction.trigger !== "precompute" &&
      result.skip === undefined
    ) {
      writeSession(memory, calls, withNoTokens);
    }
  });
}

/**
 * `session.load` (R16.5): the answer of `pass` (`next(e)`), unchanged. The event is the one for
 * each swap of the conversation: `/clear`, a resume, a branch and a rewind (RES-307). After the
 * swap resolved with no `skip`:
 * - At a clear, `{ messages: [] }` with no `id`, the copy of the session value first loses its
 *   token count: the new conversation has none.
 * - The mod writes each state value again from the writer's copy, the cut of the key `t` too:
 *   Claude Code removes each state value at `/clear`, and the session keeps its directory, its
 *   model, its effort level and fast mode. The hook reads no state value for that: a read after
 *   `next(e)` gives the value of before the `/clear` (RES-308, run s1). The flag of the
 *   session-end message is no value of the writer, and it is not written again.
 * - The session read starts, and corrects the context.
 * Until the writes land, a draw gives the rows of its last draw (`drawAtSite`).
 */
export function afterSessionLoad<Result extends { readonly skip?: string }>(
  memory: ValuesMemory,
  calls: SessionReadCalls & FocusCalls,
  options: OptionValues,
  load: { readonly id?: string; readonly messages?: readonly unknown[] },
  pass: () => Promise<Result>,
): Promise<Result> {
  return afterPass(calls, "session.load", pass, (result) => {
    if (result.skip !== undefined) {
      return;
    }
    const { writer } = memory;
    const session = writer.copy.statuslineSession;
    if (session !== undefined && load.id === undefined && load.messages?.length === 0) {
      writer.copy.statuslineSession = withNoTokens(session);
    }
    void writeStateAgain(writer, calls);
    void readSession(memory, calls, options);
  });
}
