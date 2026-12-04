import { describe, expect, test } from "bun:test";

import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import type { StandInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { directoryCutAtom, focusAtom, hostAtom, sessionAtom, writeState } from "../atoms";
import type { SessionValue } from "../atoms";
import { newDrawState } from "../draw";
import type { DrawState } from "../draw";
import { runActions } from "../focus-hooks";
import {
  afterConfigSet,
  afterSessionCompact,
  afterSessionLoad,
  atSessionMeasure,
  atSessionState,
  atTurnStep,
  atWelcomeDraw,
} from "../session-events";
import { readGates, readSession, startValues } from "../session-read";
import type { UsageReading } from "../session-read";
import {
  ON,
  PROPS,
  RESET_5H,
  ROOT,
  VALUE_CALLS,
  draw,
  readValues,
  standIn,
  textOf,
  typicalFacts,
} from "./draw-stand-in";
import type { Node, SessionFacts, StandIn, StandInCalls } from "./draw-stand-in";

// SPEC-010 R16.3 and R16.5: the events that change the session value, at seam 2 (Testing
// Strategy). The stand-in for the mods API has the state values with the rules of Claude Code
// (R16.13). A test raises an event as Claude Code does: it calls the function of
// `session-events.ts` that the hook of `api.ts` calls in a session, with what the event holds.

/**
 * A session after its start: the session read and the gate read wrote their state values, and
 * the statusline drew one time, with the write that follows that draw.
 */
async function startedSession(
  change: Partial<StandInCalls> = {},
  facts: SessionFacts = typicalFacts,
) {
  const host = standInHost({ memory: newDrawState });
  const calls = standIn(change, facts, host);
  const site = host.site(() => draw(calls, ON, PROPS, host.memory));
  await readValues(calls, host.memory);
  await site.draw();
  await host.settle();
  /** The session value that the host holds now. */
  async function sessionNow(): Promise<SessionValue | undefined> {
    const { value } = await host.state.get<SessionValue>(sessionAtom.ref);
    return value;
  }
  return { host, calls, site, sessionNow };
}

/** The figures of `$.session.usage()` of the typical session, with this token count. */
function usageWith(tokens: number): UsageReading {
  return { context: { tokens, window: 1_000_000 }, rateLimits: typicalFacts.rateLimits };
}

describe("turn.step (R16.3)", () => {
  test("a step of the main conversation starts the session read, and the hook does not wait for it", async () => {
    let usage: Promise<UsageReading> = Promise.resolve(usageWith(286_000));
    let reads = 0;
    const { host, calls, site, sessionNow } = await startedSession({
      usage: () => {
        reads += 1;
        return usage;
      },
    });
    // The turn before had the effort level of this one: the note of the step changes nothing.
    atTurnStep(host.memory, calls, ON, { effort: "high" });
    await host.settle();
    const draws = site.trees.length;
    const readsAtTheStart = reads;
    // The read of the next step waits for its answer, as a slow call of Claude Code.
    const answer = Promise.withResolvers<UsageReading>();
    usage = answer.promise;

    atTurnStep(host.memory, calls, ON, { effort: "high", agentId: "agent-1" });
    await host.settle();
    // The step of a sub-agent does not change the main conversation: no read.
    expect(reads).toBe(readsAtTheStart);

    atTurnStep(host.memory, calls, ON, { effort: "high" });
    // The function gave no promise: the hook passes the step on here, and the read still runs.
    await host.settle();
    expect(reads).toBe(readsAtTheStart + 1);
    expect(await sessionNow()).toMatchObject({ context: { tokens: 286_000 } });

    answer.resolve(usageWith(290_000));
    await host.settle();

    expect(await sessionNow()).toMatchObject({ context: { tokens: 290_000 } });
    expect(site.trees).toHaveLength(draws + 1);
  });
});

describe("the note of turn.step for the effort level (R16.9)", () => {
  test("a step of the main conversation writes its effort level as the newer note, also while a session read runs", async () => {
    let usage: Promise<UsageReading> = Promise.resolve(usageWith(286_000));
    const { host, calls, site, sessionNow } = await startedSession({ usage: () => usage });
    // A session read of the timer runs: its answer waits, as a slow call of Claude Code.
    const answer = Promise.withResolvers<UsageReading>();
    usage = answer.promise;
    void readSession(host.memory, calls, ON);

    // The step of a sub-agent is no note of the main conversation.
    atTurnStep(host.memory, calls, ON, { effort: "low", agentId: "agent-1" });
    atTurnStep(host.memory, calls, ON, { effort: "high" });
    await host.settle();
    const whileTheReadRuns = await sessionNow();
    answer.resolve(usageWith(290_000));
    await host.settle();

    expect(whileTheReadRuns).toMatchObject({
      effortStep: { level: "high" },
      effortNewer: "step",
      context: { tokens: 286_000 },
    });
    // The read that ran when the step came wrote its value, and it kept the note.
    expect(await sessionNow()).toMatchObject({
      effortStep: { level: "high" },
      effortNewer: "step",
      context: { tokens: 290_000 },
    });
    // The saved effort level of the stand-in is `max`: the note wins.
    expect(textOf(site.trees.at(-1) as Node)).toContain("high");
  });

  test("a step with no effort level, or with a number, is a model with no effort level: no effort segment", async () => {
    const { host, calls, site, sessionNow } = await startedSession();
    expect(textOf(site.trees.at(-1) as Node)).toContain("max");

    atTurnStep(host.memory, calls, ON, { effort: 12 });
    await host.settle();

    expect(await sessionNow()).toMatchObject({ effortStep: {}, effortNewer: "step" });
    expect(textOf(site.trees.at(-1) as Node)).not.toContain("max");
  });

  test("a note that comes while a gate of R1.2 is closed is not written (agent's choice 97)", async () => {
    let setting: unknown = null;
    const { host, calls, sessionNow } = await startedSession({
      statusLineSetting: () => Promise.resolve(setting),
    });
    const before = await sessionNow();
    // The person sets a `statusLine` command of their own, and the gate read finds it.
    setting = { type: "command", command: "echo mine" };
    await readGates(host.memory, calls, ON);

    atTurnStep(host.memory, calls, ON, { effort: "low" });
    await host.settle();

    expect(before).toMatchObject({ directory: ROOT });
    expect(await sessionNow()).toEqual(before);
  });
});

/**
 * The `Welcome` site of a session. A draw runs the hook of the mod with the props of the site,
 * as Claude Code does; the write of the hook comes after the draw, with the timers of `settle`.
 */
function welcomeSite(host: StandInHost<DrawState>, calls: StandIn) {
  let props = { model: "", isLive: true };
  const site = host.site(() => {
    atWelcomeDraw(host.memory, calls, ON, props);
    return Promise.resolve();
  });
  return async (model: string, isLive = true): Promise<void> => {
    props = { model, isLive };
    await site.draw();
  };
}

describe("the note of the Welcome site for the effort level (R16.9)", () => {
  test("a draw of the live site with a new text writes the text after the draw as the newer note, and the session read runs", async () => {
    let model = "claude-fable-5-2";
    const { host, calls, site, sessionNow } = await startedSession({
      model: () => Promise.resolve(model),
    });
    const drawWelcome = welcomeSite(host, calls);
    atTurnStep(host.memory, calls, ON, { effort: "high" });
    await host.settle();

    // A copy of the header in the transcript is not the live site: no note.
    await drawWelcome("Fable 5.2 with xhigh effort", false);
    await host.settle();
    const afterTheCopy = await sessionNow();
    // The person changed the model in the `/model` picker: the live site draws with a new text.
    model = "claude-haiku-5-5";
    await drawWelcome("Haiku 5.5 with low effort");
    await host.settle();

    expect(afterTheCopy).not.toHaveProperty("effortWelcome");
    expect(await sessionNow()).toMatchObject({
      modelId: "claude-haiku-5-5",
      effortStep: { level: "high" },
      effortWelcome: "Haiku 5.5 with low effort",
      effortNewer: "welcome",
    });
    expect(textOf(site.trees.at(-1) as Node)).toContain("low");
  });

  test("a draw with the text of the note before is no new note: it writes nothing, and a newer turn.step stays the newer note (agent's choice 69)", async () => {
    const { host, calls, sessionNow } = await startedSession();
    const drawWelcome = welcomeSite(host, calls);
    const writes = (): number =>
      calls.asked.filter((name) => name === "state.set statuslineSession").length;
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();
    atTurnStep(host.memory, calls, ON, { effort: "high" });
    await host.settle();
    const writesBefore = writes();

    // Claude Code draws the site again for another cause, such as `/cd`.
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();

    expect(writes()).toBe(writesBefore);
    expect(await sessionNow()).toMatchObject({ effortNewer: "step" });
  });

  test("after a turn with ultrathink the effort level of that turn stays until the next note (agent's choice 85)", async () => {
    const { host, calls, site } = await startedSession();
    const drawWelcome = welcomeSite(host, calls);
    const pills = (): string => textOf(site.trees.at(-1) as Node);
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();

    // The turn with `ultrathink`: its step carries `xhigh` for that one turn (RES-307, run x1).
    atTurnStep(host.memory, calls, ON, { effort: "xhigh" });
    await host.settle();
    const inTheTurn = pills();
    // The turn ends. The `Welcome` text is still the one of the effort level of the session.
    atSessionMeasure(host.memory, calls, usageWith(300_000));
    atSessionState(host.memory, calls, ON, { status: "idle" });
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();
    const afterTheTurn = pills();
    // The next turn has the effort level of the session again.
    atTurnStep(host.memory, calls, ON, { effort: "low" });
    await host.settle();

    expect(inTheTurn).toContain("xhigh");
    expect(afterTheTurn).toContain("xhigh");
    expect(pills()).toContain("low");
    expect(pills()).not.toContain("xhigh");
  });

  test("with the variable CLAUDE_CODE_EFFORT_LEVEL the Welcome text names no effort level: the model pill shows the effort level of the variable, which the mod reads one time (agent's choice 84)", async () => {
    const { host, calls, site } = await startedSession(
      {},
      { ...typicalFacts, effortVariable: "low" },
    );
    const variableReads = (): number =>
      calls.asked.filter((name) => name === "env.get CLAUDE_CODE_EFFORT_LEVEL").length;

    // The text at the start of a session with the variable (RES-307, run e1). The new text
    // starts one more session read.
    await welcomeSite(host, calls)("Fable 5.2");
    await host.settle();

    const pills = textOf(site.trees.at(-1) as Node);
    expect(pills).toContain("low");
    // The saved effort level of the stand-in is `max`: the variable comes before it.
    expect(pills).not.toContain("max");
    expect(variableReads()).toBe(1);
  });

  test("a session read that lands between the draw and its write stays, with the note", async () => {
    let directory = ROOT;
    const { host, calls, sessionNow } = await startedSession({
      cwd: () => Promise.resolve(directory),
    });
    const drawWelcome = welcomeSite(host, calls);

    // The hook ran in the draw, and its write waits for the timer.
    await drawWelcome("Fable 5.2 with low effort");
    directory = `${ROOT}/mod`;
    await readSession(host.memory, calls, ON);
    await host.settle();

    expect(await sessionNow()).toMatchObject({
      directory: `${ROOT}/mod`,
      effortWelcome: "Fable 5.2 with low effort",
      effortNewer: "welcome",
    });
  });

  test("in a new session the site draws before session.start: the note waits for the first session value", async () => {
    const host = standInHost({ memory: newDrawState });
    const calls = standIn({}, typicalFacts, host);
    const drawWelcome = welcomeSite(host, calls);

    await drawWelcome("Fable 5.2 with high effort");
    await host.settle();
    await startValues(host.memory, calls, ON);
    await host.settle();

    expect(await host.state.get<SessionValue>(sessionAtom.ref)).toMatchObject({
      value: {
        directory: ROOT,
        effortWelcome: "Fable 5.2 with high effort",
        effortNewer: "welcome",
      },
    });
  });

  test("a reload of the mod: both notes stay, and the text that comes again before session.start is no new note", async () => {
    const { host, calls, sessionNow } = await startedSession();
    const drawWelcome = welcomeSite(host, calls);
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();
    atTurnStep(host.memory, calls, ON, { effort: "xhigh" });
    await host.settle();
    const before = await sessionNow();

    host.reload();
    // The site draws 5 to 8 ms before `session.start` of the new copy (RES-308).
    await drawWelcome("Fable 5.2 with low effort");
    await host.settle();
    await startValues(host.memory, calls, ON);
    await host.settle();

    expect(before).toMatchObject({ effortStep: { level: "xhigh" }, effortNewer: "step" });
    expect(await sessionNow()).toEqual(before);
  });

  test("a reload of the mod: a note of a new text that is written before session.start took the session value stays", async () => {
    const { host, calls, sessionNow } = await startedSession();
    await welcomeSite(host, calls)("Fable 5.2 with low effort");
    await host.settle();
    // Each read of the session value has the value of its call, and answers when the test lets it.
    const answers: (() => void)[] = [];
    const held: StandIn = {
      ...calls,
      getState: {
        ...calls.getState,
        statuslineSession: async () => {
          const read = await calls.getState.statuslineSession();
          const answer = Promise.withResolvers<typeof read>();
          answers.push(() => {
            answer.resolve(read);
          });
          return answer.promise;
        },
      },
    };

    host.reload();
    // The effort level changed in the reload: the site draws with a new text before
    // `session.start` (RES-308), and the note reads the session value.
    await welcomeSite(host, held)("Fable 5.2 with high effort");
    await host.runTimers();
    // `session.start` of the new copy reads the session value too, before the note wrote.
    const started = startValues(host.memory, held, ON);
    // The read of the note answers first, and the note writes. Then the read of the start
    // answers, with the value of before the note.
    answers[0]?.();
    await host.runTimers();
    answers[1]?.();
    await started;
    await host.settle();
    // The next write from the writer's copy.
    atSessionMeasure(host.memory, calls, usageWith(300_000));
    await host.settle();

    expect(answers).toHaveLength(2);
    expect(await sessionNow()).toMatchObject({
      effortWelcome: "Fable 5.2 with high effort",
      effortNewer: "welcome",
      context: { tokens: 300_000 },
    });
  });
});

describe("session.measure (R16.3)", () => {
  test("writes the context and the usage limits that the event carries, with no read, and the site draws one time", async () => {
    const { host, calls, site, sessionNow } = await startedSession();
    const draws = site.trees.length;
    const before = await sessionNow();
    const callsAtTheStart = calls.asked.length;
    // What `e` of the event holds: the figures of `$.session.usage()` after a turn.
    const measure = {
      context: { tokens: 300_000, window: 1_000_000, percent: 30 },
      rateLimits: [{ kind: "five_hour", percentUsed: 43, resetsAt: RESET_5H }],
      changed: ["context", "rateLimits"],
    };

    atSessionMeasure(host.memory, calls, measure);
    await host.settle();

    expect(await sessionNow()).toEqual({
      ...before,
      context: { tokens: 300_000, window: 1_000_000 },
      usageLimits: [{ kind: "five_hour", percentUsed: 43, resetsAt: RESET_5H }],
    } as SessionValue);
    const askedForTheEvent = calls.asked.slice(callsAtTheStart);
    expect(askedForTheEvent.filter((name) => VALUE_CALLS.includes(name))).toEqual([]);
    expect(site.trees).toHaveLength(draws + 1);
  });
});

describe("config.set (R16.3)", () => {
  test("after a change of the fast row resolved, the session read runs: the session value has fast mode, and the site draws one time", async () => {
    const { host, calls, site, sessionNow } = await startedSession();
    const draws = site.trees.length;
    const fastRowReads = (): number => calls.asked.filter((name) => name === "config.list").length;
    const readsAtTheStart = fastRowReads();

    // A row that the session value does not hold starts no read.
    const theme = await afterConfigSet(host.memory, calls, ON, { key: "theme" }, () =>
      Promise.resolve({ value: "dark" }),
    );
    await host.settle();
    expect(theme).toEqual({ value: "dark" });
    expect(fastRowReads()).toBe(readsAtTheStart);

    // The person typed `/fast on`: Claude Code writes the row in `next(e)`.
    const fast = await afterConfigSet(host.memory, calls, ON, { key: "fast" }, () => {
      calls.facts = { ...typicalFacts, fast: true };
      return Promise.resolve({ value: true });
    });
    await host.settle();

    expect(fast).toEqual({ value: true });
    expect(fastRowReads()).toBe(readsAtTheStart + 1);
    expect(await sessionNow()).toMatchObject({ fast: true });
    expect(site.trees).toHaveLength(draws + 1);
  });
});

describe("a config.set call of the mod itself (R16.1)", () => {
  test.each([
    { call: "config.set", key: "fast", value: true },
    { call: "config.set", key: "model", value: "sonnet" },
  ] as const)(
    "the $key call is followed by one session read, when the call resolved",
    async (action) => {
      const { host, calls } = await startedSession();
      const callsAtTheStart = calls.asked.length;
      const hooks = {
        ...calls,
        ...focusStandIn({ model: "opus", fastRow: true, directory: ROOT }, host),
        // Claude Code raises no `config.set` event for the mod's own call (RES-308, run a1).
        setConfig: async () => {
          await Promise.resolve();
          calls.asked.push("config.set resolved");
          return {};
        },
      };
      const after = {
        readSession: () => {
          void readSession(host.memory, calls, ON);
        },
      };

      await runActions(host.memory, hooks, after, [action]);
      await host.settle();

      const asked = calls.asked.slice(callsAtTheStart);
      expect(
        asked.filter((name) => name.startsWith("config.set") || name === "session.cwd"),
      ).toEqual(["config.set resolved", "session.cwd"]);
    },
  );
});

describe("session.state (R16.3)", () => {
  test("at idle the session read runs: the session value has the new directory, and the site draws one time", async () => {
    let directory = ROOT;
    const { host, calls, site, sessionNow } = await startedSession({
      cwd: () => Promise.resolve(directory),
    });
    const draws = site.trees.length;
    // The person typed `!cd mod`: no other event tells the new directory (RES-308).
    directory = `${ROOT}/mod`;

    atSessionState(host.memory, calls, ON, { status: "busy" });
    await host.settle();
    expect(await sessionNow()).toMatchObject({ directory: ROOT });

    atSessionState(host.memory, calls, ON, { status: "idle" });
    await host.settle();

    expect(await sessionNow()).toMatchObject({ directory: `${ROOT}/mod` });
    expect(site.trees).toHaveLength(draws + 1);
  });
});

/** What `next(e)` of `session.compact` resolves to: the compaction, or a skip. */
type Compacted =
  | { messages: unknown[]; tokensBefore?: number; tokensAfter?: number; skip?: undefined }
  | { skip: string };

describe("session.compact (R16.5, agent's choice 70)", () => {
  test("after a compaction of the main conversation resolved with no skip, the token count is absent, with no read", async () => {
    const { host, calls, site, sessionNow } = await startedSession();
    const draws = site.trees.length;
    const before = await sessionNow();
    const callsAtTheStart = calls.asked.length;
    const compacted: Compacted = { messages: [], tokensBefore: 286_000, tokensAfter: 2855 };

    const result = await afterSessionCompact(host.memory, calls, { trigger: "manual" }, () =>
      Promise.resolve(compacted),
    );
    await host.settle();

    expect(result).toBe(compacted);
    expect(before).toMatchObject({ context: { tokens: 286_000, window: 1_000_000 } });
    expect(await sessionNow()).toEqual({
      ...before,
      context: { window: 1_000_000 },
    } as SessionValue);
    const askedForTheEvent = calls.asked.slice(callsAtTheStart);
    expect(askedForTheEvent.filter((name) => VALUE_CALLS.includes(name))).toEqual([]);
    expect(site.trees).toHaveLength(draws + 1);
  });

  const others: [string, { trigger: string; agentId?: string }, Compacted][] = [
    ["trigger: precompute", { trigger: "precompute" }, { messages: [] }],
    ["a sub-agent", { trigger: "auto", agentId: "agent-1" }, { messages: [] }],
    ["a skip", { trigger: "manual" }, { skip: "a hook stopped the compaction" }],
  ];

  test.each(others)("the token count stays as it is for %s", async (_case, compaction, answer) => {
    const { host, calls, sessionNow } = await startedSession();
    const before = await sessionNow();

    const result = await afterSessionCompact(host.memory, calls, compaction, () =>
      Promise.resolve(answer),
    );
    await host.settle();

    expect(result).toBe(answer);
    expect(await sessionNow()).toEqual(before);
  });
});

/** The flag of the session-end message (R8.4): a state value that the writer does not have. */
const FLAG = { plugin: "brain", key: "statuslineSessionEnd" };

/** `$.session.usage()` of a conversation with no response yet: no token count. */
const NO_TOKENS: UsageReading = {
  context: { window: 1_000_000 },
  rateLimits: typicalFacts.rateLimits,
};

/** What `next(e)` of `session.load` resolves to for a swap that ran: the id of the session. */
const loaded = (): Promise<{ id: string; skip?: undefined }> =>
  Promise.resolve({ id: "session-2" });

describe("session.load (R16.5)", () => {
  test("after a stand-in /clear each state value is there again, with the cut of the key t and with no token count", async () => {
    let usage = usageWith(286_000);
    const { host, calls, site } = await startedSession(
      { usage: () => Promise.resolve(usage) },
      { ...typicalFacts, fast: true },
    );
    /** Each state value of the writer, as the host holds it now. */
    async function valuesNow() {
      const [session, gates, focus, cut] = await Promise.all([
        host.state.get<SessionValue>(sessionAtom.ref),
        host.state.get(hostAtom.ref),
        host.state.get(focusAtom.ref),
        host.state.get(directoryCutAtom.ref),
      ]);
      return { session: session.value, host: gates.value, focus: focus.value, cut: cut.value };
    }
    // The session before the `/clear`: a note of the effort level, the cut of the key `t`, which
    // goes through the writer, and the flag of the session-end message.
    atTurnStep(host.memory, calls, ON, { effort: "high" });
    await writeState(host.memory.writer, calls, "statuslineSessionDirectoryCut", "on");
    await host.state.set(FLAG, "sent", { lasts: "transcript" });
    await host.settle();
    const before = await valuesNow();
    const lastTree = site.trees.at(-1);

    // `/clear`: Claude Code removes each state value, and the new conversation has no token count.
    host.clear();
    usage = NO_TOKENS;
    const untilTheWrites = await site.draw();
    const result = await afterSessionLoad(host.memory, calls, ON, { messages: [] }, loaded);
    await host.settle();

    expect(untilTheWrites).toEqual(lastTree as Node);
    expect(result).toEqual({ id: "session-2" });
    expect(before).toMatchObject({
      session: {
        directory: ROOT,
        modelId: "claude-fable-5-2",
        // The session keeps its effort level: the note is written again (R16.9).
        effortStep: { level: "high" },
        effortNewer: "step",
        fast: true,
        context: { tokens: 286_000 },
      },
      host: { commandSet: false },
      focus: { draws: true },
      cut: "on",
    });
    expect(await valuesNow()).toEqual({
      ...before,
      session: { ...before.session, context: { window: 1_000_000 } } as SessionValue,
    });
    // The copy lost its token count before the write, and the read after it changed nothing.
    expect(await host.state.get(sessionAtom.ref)).toMatchObject({ version: 1 });
    // The flag is not written again: `/clear` starts with no flag.
    expect(await host.state.get(FLAG)).toEqual({ value: undefined, version: 0 });
  });

  test("a reload of the mod before the /clear: the new copy took the cut into its writer's copy and writes it again", async () => {
    const { host, calls } = await startedSession();
    await writeState(host.memory.writer, calls, "statuslineSessionDirectoryCut", "on");
    host.reload();
    await startValues(host.memory, calls, ON);

    host.clear();
    await afterSessionLoad(host.memory, calls, ON, { messages: [] }, loaded);
    await host.settle();

    expect(await host.state.get(directoryCutAtom.ref)).toEqual({ value: "on", version: 1 });
  });

  test("after a stand-in /clear a cut that the key t turned off is on (DEC-206)", async () => {
    const { host, calls } = await startedSession();
    // The key `t` turned the fixed cut off: its action writes the value through the writer.
    await writeState(host.memory.writer, calls, "statuslineSessionDirectoryCut", "off");

    host.clear();
    await afterSessionLoad(host.memory, calls, ON, { messages: [] }, loaded);
    await host.settle();

    expect(await host.state.get(directoryCutAtom.ref)).toEqual({ value: "on", version: 1 });
  });

  test("a resume keeps the token count of the copy until the session read corrects it", async () => {
    let usage: Promise<UsageReading> = Promise.resolve(usageWith(286_000));
    const { host, calls, sessionNow } = await startedSession({ usage: () => usage });
    const before = await sessionNow();
    // The read after the swap waits, so the test sees the write from the copy alone.
    const answer = Promise.withResolvers<UsageReading>();
    usage = answer.promise;

    host.clear();
    await afterSessionLoad(host.memory, calls, ON, { id: "session-1" }, loaded);
    await host.settle();
    expect(await sessionNow()).toEqual(before);

    answer.resolve(usageWith(120_000));
    await host.settle();
    expect(await sessionNow()).toMatchObject({ context: { tokens: 120_000 } });
  });

  test("a swap that was skipped writes nothing", async () => {
    const { host, calls } = await startedSession();
    const writes = (): number => calls.asked.filter((name) => name.startsWith("state.set")).length;
    const writesAtTheStart = writes();

    const result = await afterSessionLoad(host.memory, calls, ON, { messages: [] }, () =>
      Promise.resolve({ skip: "on hold" }),
    );
    await host.settle();

    expect(result).toEqual({ skip: "on hold" });
    expect(writes()).toBe(writesAtTheStart);
  });
});
