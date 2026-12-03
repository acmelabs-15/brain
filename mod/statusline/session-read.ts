// The session read and the gate read (SPEC-010 R16.1, R16.3): the reads that give the state values
// `statuslineSession`, the values that Claude Code owns, and `statuslineHost`, the gates of R1.2
// and the facts of the process. They run beside the draws: a draw of the statusline reads the two
// state values and makes no call for them. `api.ts` gives the mods API calls; a test gives a
// stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { writeState } from "./atoms";
import type { HostValue, SessionValue, StateValues, StateWriter, WriterCalls } from "./atoms";
import { savedEffort } from "./effort";
import type { RateLimit } from "./pills-right";
import { settled } from "./settled";

/** The figures of `$.session.usage()` that the pills use. */
export type UsageReading = {
  readonly context: { readonly tokens?: number; readonly window: number };
  readonly rateLimits: readonly RateLimit[];
};

/** The mods API calls of the session read, each as `api.ts` spells it. */
export type SessionReadCalls = {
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

/** The facts of the host that are fixed for a process (R16.3). */
type ProcessFacts = Pick<HostValue, "version" | "platform" | "testDialog">;

/** What the reads keep between two reads in one copy of the mod. */
export type ReadMemory = {
  /** The read that runs for each state value. One read of a kind at a time. */
  readonly running: Partial<Record<ReadKey, Promise<void>>>;
  /** The model name, with the model id that it was read for (R16.1). */
  modelName?: { readonly id: string | undefined; readonly name: string };
  /** The facts of the process, read one time for each copy of the mod (R16.3). */
  processFacts?: Promise<ProcessFacts>;
};

/** What a read uses of the memory of one copy of the mod. */
export type ValuesMemory = {
  /** The writer of the state values of this copy of the mod (R16.4). */
  readonly writer: StateWriter;
  readonly reads: ReadMemory;
};

export function newReadMemory(): ReadMemory {
  return { running: {} };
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
 * One session read (R16.1, agent's choice 67): the directory, the model id, the usage and the
 * `fast` row in one read, with the saved effort setting of the model, and the model name at a new
 * model id. A failed read of the directory fails the session read. Each other fact that cannot be
 * read is left out, and the pills still draw.
 */
async function sessionValue(reads: ReadMemory, calls: SessionReadCalls): Promise<SessionValue> {
  const [directory, modelId, usage, fast, savedSettings] = await Promise.all([
    calls.cwd(),
    settled(calls.model, undefined),
    settled(calls.usage, NO_USAGE),
    settled(calls.fastMode, undefined),
    settled(calls.savedSettings, undefined),
  ]);
  const modelName = await modelNameOf(reads, calls, modelId);
  const effortSaved = savedEffort(savedSettings, modelId);
  const { tokens, window } = usage.context;
  return {
    directory,
    ...(modelId === undefined ? {} : { modelId }),
    ...(modelName === undefined ? {} : { modelName }),
    ...(effortSaved === undefined ? {} : { effortSaved }),
    ...(fast === undefined ? {} : { fast }),
    context: { ...(tokens === undefined ? {} : { tokens }), window },
    usageLimits: usage.rateLimits.map(({ kind, percentUsed, resetsAt }) => ({
      kind,
      percentUsed,
      ...(resetsAt === undefined ? {} : { resetsAt }),
    })),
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

/** One read and the write of its value. It never rejects. */
async function runRead<Key extends ReadKey>(
  memory: ValuesMemory,
  calls: WriterCalls,
  key: Key,
  read: () => Promise<StateValues[Key]>,
): Promise<void> {
  try {
    await writeState(memory.writer, calls, key, await read());
  } catch (error) {
    calls.log(`statusline read of ${key}: ${String(error)}`);
  } finally {
    memory.reads.running[key] = undefined;
  }
}

/**
 * Starts a read of a state value: one read, and one write when the value changed (R16.4). The
 * write draws each site that read the value. A start while a read of the same value runs joins
 * that read. It never rejects: an error goes to the debug log, and the value stays.
 */
function startRead<Key extends ReadKey>(
  memory: ValuesMemory,
  calls: WriterCalls,
  key: Key,
  read: () => Promise<StateValues[Key]>,
): Promise<void> {
  const reading = memory.reads.running[key] ?? runRead(memory, calls, key, read);
  memory.reads.running[key] = reading;
  return reading;
}

/**
 * The session read, which writes the state value `statuslineSession` (R16.1). A hook starts it
 * and does not wait for it (`startRead`).
 */
export function readSession(
  memory: ValuesMemory,
  calls: SessionReadCalls & WriterCalls,
): Promise<void> {
  return startRead(memory, calls, "statuslineSession", () => sessionValue(memory.reads, calls));
}

/** The gate read, which writes the state value `statuslineHost` (R16.3, `startRead`). */
export function readGates(memory: ValuesMemory, calls: GateReadCalls & WriterCalls): Promise<void> {
  return startRead(memory, calls, "statuslineHost", () => hostValue(memory.reads, calls));
}
