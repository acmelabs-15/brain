import { describe, expect, test } from "bun:test";

import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import type { AccountFileData } from "../account-file";
import type { CutSwitch } from "../actions";
import { writeState } from "../atoms";
import { newDrawState } from "../draw";
import { runFocusCommand, takeKey } from "../focus-hooks";
import { readGit } from "../git";
import { readRepoPullRequest } from "../pull-request";
import { readGates, readSession } from "../session-read";
import { checkClock, statuslineStarter } from "../start";
import type { StartCalls } from "../start";
import {
  draw,
  ENGINE,
  NOW,
  ON,
  PROPS,
  readValues,
  standIn,
  textOf,
  typicalFacts,
} from "./draw-stand-in";
import type { SessionFacts, StandInCalls } from "./draw-stand-in";
import { focusNow, REFERENCE_OPTIONS, startedMod, take } from "./focus-reference";

// SPEC-010 R1.4, R16.11 and R9.6: the start function of the feature starts one timer of 5
// seconds, which starts the reads of R16.3 that are due and checks the texts that follow the
// clock. It repaints nothing by itself. A change of an option reloads the mod and runs the start
// again, so a start that runs again keeps one timer only. The round of the account data of R6 is
// a part of the account read: `account-facts.test.ts` and `session-read.test.ts` have its tests.

type Timer = { readonly fn: () => void; cancelled: boolean };

/** What a tick of the timer started. */
type Started = "clock" | "session" | "gates" | "git" | "pullRequest" | "account";

type Clock = StartCalls & {
  readonly timers: Timer[];
  /** What the timer started, in its order. */
  readonly started: Started[];
  /** Runs `count` ticks of each live timer. */
  tick: (count?: number) => void;
  live: () => Timer[];
  /** How many times the timer started this. */
  count: (what: Started) => number;
};

function standInClock(): Clock {
  const timers: Timer[] = [];
  const started: Started[] = [];
  const live = (): Timer[] => timers.filter((timer) => !timer.cancelled);
  const start = (what: Started) => (): void => {
    started.push(what);
  };
  return {
    timers,
    started,
    live,
    count: (what) => started.filter((one) => one === what).length,
    checkClock: start("clock"),
    readSession: start("session"),
    readGates: start("gates"),
    readGit: start("git"),
    readPullRequest: start("pullRequest"),
    readAccount: start("account"),
    everyFiveSeconds: (fn) => {
      const timer: Timer = { fn, cancelled: false };
      timers.push(timer);
      return {
        cancel: () => {
          timer.cancelled = true;
        },
      };
    },
    tick: (count = 1) => {
      for (let index = 0; index < count; index += 1) {
        for (const timer of live()) {
          timer.fn();
        }
      }
    },
  };
}

describe("the start function of the statusline (R1.4, R9.6)", () => {
  test("with the option off (the default) it starts no timer", () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    starter.start(clock, {});
    starter.start(clock, { statusline: "off" });
    expect(clock.timers).toEqual([]);
  });

  test("with the option on it starts the one timer of 5 seconds, and each tick checks the clock", () => {
    const clock = standInClock();
    statuslineStarter().start(clock, ON);
    expect(clock.live()).toHaveLength(1);
    clock.tick(3);
    expect(clock.count("clock")).toBe(3);
  });

  test("each tick starts the session read, the gate read and the git read: each 5 seconds (R16.11)", () => {
    const clock = standInClock();
    statuslineStarter().start(clock, ON);
    clock.tick();
    expect(clock.started).toEqual(["clock", "session", "gates", "git"]);
    clock.tick(9);
    expect([clock.count("session"), clock.count("gates"), clock.count("git")]).toEqual([
      10, 10, 10,
    ]);
  });

  test("each 60th tick starts the pull request read: each 5 minutes (R7.3)", () => {
    const clock = standInClock();
    statuslineStarter().start(clock, ON);
    clock.tick(59);
    expect(clock.count("pullRequest")).toBe(0);
    clock.tick();
    expect(clock.count("pullRequest")).toBe(1);
    clock.tick(60);
    expect(clock.count("pullRequest")).toBe(2);
  });

  test("each 12th tick starts the account read, which runs the round of the account data: each minute (R16.3)", () => {
    const clock = standInClock();
    statuslineStarter().start(clock, ON);
    clock.tick(11);
    expect(clock.count("account")).toBe(0);
    clock.tick();
    clock.tick(12);
    expect(clock.count("account")).toBe(2);
  });

  test("a start that runs again stops the timer of the start before: one timer only", () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    starter.start(clock, ON);
    starter.start(clock, ON);
    starter.start(clock, ON);
    expect(clock.timers).toHaveLength(3);
    expect(clock.live()).toHaveLength(1);
    clock.tick();
    expect(clock.count("session")).toBe(1);
  });

  test("a start with the option off after a start with it on stops the timer", () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    starter.start(clock, ON);
    starter.start(clock, { statusline: "off" });
    expect(clock.live()).toEqual([]);
  });
});

// SPEC-010 R16.11: the clock is no state value. At each tick the timer works out the texts that
// follow the clock from the writer's copy, and it asks for a draw only when one differs from the
// last draw. These tests are at seam 2: the timer, its reads and the draw run on the stand-in for
// the mods API, with the calls as `api.ts` gives them to the start function.

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * A session with a login and the shared account file: the usage answer is 2 minutes old, and the
 * credits answer passes its age limit of 2 hours (R6.6) 15 seconds after `NOW`.
 */
const withOldCredits: SessionFacts = {
  ...typicalFacts,
  hasLogin: true,
  data: {
    usage: {
      answeredAt: NOW - 2 * MINUTE,
      figures: {
        models: [],
        extraUsage: { enabled: true, usedUsd: 30, monthlyLimitUsd: 100 },
        creditsLeftUsd: 170,
      },
    },
    credits: { answeredAt: NOW + 15_000 - 2 * HOUR, figures: { leftUsd: 170 } },
  } satisfies AccountFileData,
};

/**
 * A session after its start: each read wrote its state value, the statusline drew 10 seconds
 * after `NOW`, and the timer runs. Each reset time of the stand-in is a count of full minutes
 * after `NOW`, so the time to a reset shows another minute at each full minute after `NOW`.
 */
async function drawnSession(
  facts: SessionFacts = typicalFacts,
  session: {
    readonly options?: Record<string, unknown>;
    readonly calls?: Partial<StandInCalls>;
  } = {},
) {
  const { options = ON } = session;
  const host = standInHost({ memory: newDrawState });
  const calls = standIn(session.calls, facts, host);
  calls.time = NOW + 10_000;
  const site = host.site(() => draw(calls, options, PROPS, host.memory));
  await readValues(calls, host.memory, options);
  await site.draw();
  await host.settle();
  let repaints = 0;
  const clockCalls = {
    ...calls,
    repaint: () => {
      repaints += 1;
    },
  };
  /** What a tick started and has not ended. */
  let running: Promise<void>[] = [];
  const start = (run: () => Promise<void>) => (): void => {
    running.push(run());
  };
  let runTick: (() => void) | undefined;
  statuslineStarter().start(
    {
      everyFiveSeconds: (fn) => {
        runTick = fn;
        return { cancel: () => {} };
      },
      checkClock: start(() => checkClock(host.memory, clockCalls, options)),
      readSession: start(() => readSession(host.memory, calls, options)),
      readGates: start(() => readGates(host.memory, calls, options)),
      readGit: start(() => readGit(host.memory, calls, options)),
      readPullRequest: start(() => readRepoPullRequest(host.memory, calls, options)),
      readAccount: start(() => readAccount(host.memory, calls, options)),
    },
    options,
  );
  /**
   * One tick of the timer, `later` milliseconds after the tick before: how many draws it asked
   * for, and each state value that it wrote. A draw that the tick asked for runs, as
   * `$.ui.invalidate` runs it in a session.
   */
  async function tick(later: number): Promise<{ repaints: number; stateWrites: string[] }> {
    calls.time += later;
    const before = { repaints, asked: calls.asked.length };
    running = [];
    runTick?.();
    await Promise.all(running);
    if (repaints > before.repaints) {
      await site.draw();
    }
    await host.settle();
    const stateWrites = calls.asked
      .slice(before.asked)
      .filter((name) => name.startsWith("state.set"));
    return { repaints: repaints - before.repaints, stateWrites };
  }
  /** The text of the last draw of the site. */
  const shown = (): string => textOf(site.trees.at(-1) ?? ENGINE);
  return { host, calls, shown, tick };
}

describe("the texts that follow the clock, at a tick of the timer (R16.11)", () => {
  test("a tick with no changed value and no changed clock text asks for no draw and writes no state value", async () => {
    const { tick } = await drawnSession();

    expect(await tick(5000)).toEqual({ repaints: 0, stateWrites: [] });
  });

  test("a tick at which the time to a reset shows another minute asks for one draw", async () => {
    const { shown, tick } = await drawnSession();
    expect(shown()).toContain("2h 29m");

    // 65 seconds after `NOW`: one full minute passed.
    expect(await tick(55_000)).toEqual({ repaints: 1, stateWrites: [] });
    expect(shown()).toContain("2h 28m");
    // The draw took the new text, so the next tick asks for none.
    expect(await tick(5000)).toEqual({ repaints: 0, stateWrites: [] });
  });

  test("a tick after an age limit of R6.6 passed asks for one draw", async () => {
    const { shown, tick } = await drawnSession(withOldCredits);
    expect(shown()).toContain("total $170");

    // 20 seconds after `NOW`: the credits answer is 2 hours old, and no full minute passed.
    expect(await tick(10_000)).toEqual({ repaints: 1, stateWrites: [] });
    expect(shown()).not.toContain("total $170");
    expect(await tick(5000)).toEqual({ repaints: 0, stateWrites: [] });
  });

  test("while the focus is on, a tick after an age limit writes the rule for fast mode again (R16.8)", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    // No usage credits are left, by an answer of this minute: the account cannot run fast mode.
    const credits = { answeredAt: mod.calls.time, figures: { leftUsd: 0 } };
    mod.calls.facts = { ...mod.calls.facts, hasLogin: true, data: { usage: {}, credits } };
    await readAccount(mod.host.memory, mod.calls, REFERENCE_OPTIONS);
    const { facts: atTheAnswer } = await focusNow(mod);

    // No account read runs: the check of the clock finds that the answer counts no more (R6.6).
    mod.calls.time += 2 * HOUR;
    await checkClock(mod.host.memory, { ...mod.calls, repaint: () => {} }, REFERENCE_OPTIONS);

    const { facts: twoHoursLater } = await focusNow(mod);
    expect([atTheAnswer?.accountCanRunFastMode, twoHoursLater?.accountCanRunFastMode]).toEqual([
      false,
      true,
    ]);
  });
});

// SPEC-010 R15.6 and DEC-206: the key `t` turns the fixed cut of the directory name off for a
// short time only. The timer puts the cut back at its first tick that is 15 seconds or more after
// the key.

/** Each state value that the four ticks of the next 20 seconds wrote. */
async function writesOfFourTicks(
  tick: (later: number) => Promise<{ stateWrites: string[] }>,
): Promise<string[]> {
  const ticks = [await tick(5000), await tick(5000), await tick(5000), await tick(5000)];
  return ticks.flatMap((one) => one.stateWrites);
}

describe("a cut that the key t turned off, at a tick of the timer (R15.6, DEC-206)", () => {
  // The name takes 28 cells, and the default length of the fixed cut is 20 cells.
  const LONG_NAME = "a-directory-with-a-long-name";
  const FULL = ` ${LONG_NAME} `;
  const CUT = " a-directory-with-a-… ";

  /**
   * A drawn session in a directory with a long name, with the focus on the directory pill. `key`
   * is a key at the prompt: its action runs, and then the draw that follows the write of the
   * action, with the write after that draw.
   */
  async function focusedSession(options: Record<string, unknown> = ON) {
    const directory = `/work/${LONG_NAME}`;
    const session = await drawnSession(typicalFacts, {
      options,
      calls: { cwd: () => Promise.resolve(directory) },
    });
    const { host, calls } = session;
    const hooks = {
      ...calls,
      ...focusStandIn({ model: "opus", fastRow: true, directory }, host),
      // As `api.ts` gives it: the write goes through the writer of the state values.
      setSessionDirectoryCut: (value: CutSwitch) =>
        writeState(host.memory.writer, calls, "statuslineSessionDirectoryCut", value),
    };
    async function key(name: string): Promise<void> {
      const { done } = await takeKey(host.memory, hooks, { readSession: () => {} }, name);
      await done;
      await host.settle();
    }
    await runFocusCommand(host.memory, hooks);
    await host.settle();
    return { ...session, key };
  }

  test("comes back at the first tick that is 15 seconds or more after the key, also after the focus ended", async () => {
    const { shown, tick, key } = await focusedSession();
    expect(shown()).toContain(CUT);

    await key("t");
    expect(shown()).toContain(FULL);
    // A key that is no key of the pill ends the focus.
    await key("x");
    // The ticks at 4, 9 and 14 seconds after the key `t` change nothing.
    const early = [await tick(4000), await tick(5000), await tick(5000)];
    expect(early.flatMap((one) => one.stateWrites)).toEqual([]);
    expect(shown()).toContain(FULL);

    // The tick at 19 seconds after the key.
    expect(await tick(5000)).toEqual({
      repaints: 0,
      stateWrites: ["state.set statuslineSessionDirectoryCut"],
    });
    expect(shown()).toContain(CUT);
  });

  test("a second t before that tick puts the cut back at once, and no later tick changes it again", async () => {
    const { shown, tick, key } = await focusedSession();
    await key("t");
    await tick(4000);

    await key("t");
    expect(shown()).toContain(CUT);
    expect(await writesOfFourTicks(tick)).toEqual([]);
    expect(shown()).toContain(CUT);
  });

  test("with the option for the fixed cut off, t turns the cut on and it stays; a second t shows the full name, and that stays too", async () => {
    const { shown, tick, key } = await focusedSession({ ...ON, statuslineDirectoryCut: "off" });
    expect(shown()).toContain(FULL);

    await key("t");
    expect(shown()).toContain(CUT);
    expect(await writesOfFourTicks(tick)).toEqual([]);
    expect(shown()).toContain(CUT);

    // The value `off` of the session is what the option says: no tick puts a cut back.
    await key("t");
    expect(shown()).toContain(FULL);
    expect(await writesOfFourTicks(tick)).toEqual([]);
    expect(shown()).toContain(FULL);
  });
});
