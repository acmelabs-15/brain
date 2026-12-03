import { describe, expect, test } from "bun:test";

import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { sessionAtom } from "../atoms";
import type { SessionValue } from "../atoms";
import { newDrawState } from "../draw";
import { runActions } from "../focus-hooks";
import {
  afterConfigSet,
  afterSessionCompact,
  atSessionMeasure,
  atSessionState,
  atTurnStep,
  readSession,
} from "../session-read";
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
  typicalFacts,
} from "./draw-stand-in";
import type { SessionFacts, StandInCalls } from "./draw-stand-in";

// SPEC-010 R16.3 and R16.5: the events that change the session value, at seam 2 (Testing
// Strategy). The stand-in for the mods API has the state values with the rules of Claude Code
// (R16.13). A test raises an event as Claude Code does: it calls the function of
// `session-read.ts` that the hook of `api.ts` calls in a session, with what the event holds.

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
    const draws = site.trees.length;
    const readsAtTheStart = reads;
    // The read of the next step waits for its answer, as a slow call of Claude Code.
    const answer = Promise.withResolvers<UsageReading>();
    usage = answer.promise;

    atTurnStep(host.memory, calls, ON, { agentId: "agent-1" });
    await host.settle();
    // The step of a sub-agent does not change the main conversation: no read.
    expect(reads).toBe(readsAtTheStart);

    atTurnStep(host.memory, calls, ON, {});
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
        repaint: () => {},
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
