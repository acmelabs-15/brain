// The events of the session (SPEC-010 R16.3, R16.5): what each hook of `api.ts` does with the
// session value at its event. A function notes what the event carries, or starts the session read
// of `session-read.ts`, and does not wait for the read, so the hook passes its event on at once
// (R16.1). Two events carry a note of the effort level (R16.9): `turn.step`, and a draw of the
// `Welcome` site. `api.ts` gives the mods API calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { takeIntoCopy, writeState, writeStateAgain } from "./atoms";
import type { SessionValue, WriterCalls } from "./atoms";
import { isCutHeldOff } from "./focus-hooks";
import type { FocusCalls } from "./focus-hooks";
import { readSession, sessionValueOf, usageFields, writeValueFacts } from "./session-read";
import type { SessionReadCalls, StateGetCalls, UsageReading, ValuesMemory } from "./session-read";
import { settled } from "./settled";
import type { OptionValues } from "./values";
import { isGateClosed } from "./version-gate";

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
    takeIntoCopy(writer, "statuslineSession", held?.value);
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
 * - A cut of the directory name that the key `t` holds off is on in the copy (DEC-206,
 *   `isCutHeldOff`): the key turns the cut off for a short time only, so that cut does not stay
 *   through the swap. A tick of the timer that comes later finds no cut to put back.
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
    if (isCutHeldOff(writer, options)) {
      writer.copy.statuslineSessionDirectoryCut = "on";
    }
    void writeStateAgain(writer, calls);
    void readSession(memory, calls, options);
  });
}
