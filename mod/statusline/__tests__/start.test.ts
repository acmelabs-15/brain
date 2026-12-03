import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import type { AccountFileData } from "../account-file";
import { newDrawState } from "../draw";
import { readGit } from "../git";
import { readRepoPullRequest } from "../pull-request";
import { readGates, readSession } from "../session-read";
import { checkClock, statuslineStarter } from "../start";
import type { AccountRound, StartCalls } from "../start";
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
import type { SessionFacts } from "./draw-stand-in";
import { focusNow, REFERENCE_OPTIONS, startedMod, take } from "./focus-reference";

// SPEC-010 R1.4, R16.11 and R9.6: the start function of the feature starts one timer of 5
// seconds, which starts the reads of R16.3 that are due, runs the account round of R6 each minute
// and checks the texts that follow the clock. It repaints nothing by itself. A change of an option
// reloads the mod and runs the start again, so a start that runs again keeps one timer only.

type Timer = { readonly fn: () => void; cancelled: boolean };

/** What a tick of the timer started. */
type Started = "clock" | "session" | "gates" | "git" | "pullRequest" | "account";

type Clock = StartCalls & {
  readonly timers: Timer[];
  /** What the timer started, in its order. */
  readonly started: Started[];
  readonly logs: string[];
  /** Runs `count` ticks of each live timer. */
  tick: (count?: number) => void;
  live: () => Timer[];
  /** How many times the timer started this. */
  count: (what: Started) => number;
};

function standInClock(): Clock {
  const timers: Timer[] = [];
  const started: Started[] = [];
  const logs: string[] = [];
  const live = (): Timer[] => timers.filter((timer) => !timer.cancelled);
  const start = (what: Started) => (): void => {
    started.push(what);
  };
  return {
    timers,
    started,
    logs,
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
    log: (text) => {
      logs.push(text);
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

/** A made-up account round that counts its runs. */
function countedRound(): { readonly round: () => Promise<void>; readonly runs: () => number } {
  let runs = 0;
  return {
    round: () => {
      runs += 1;
      return Promise.resolve();
    },
    runs: () => runs,
  };
}

/** A made-up account round that the shared account file refuses. */
function refusedRound(): Promise<void> {
  return Promise.reject(new Error("refused"));
}

/** Lets the promises that wait now run to their end. */
async function settle(): Promise<void> {
  for (let index = 0; index < 5; index += 1) {
    await Promise.resolve();
  }
}

describe("the start function of the statusline (R1.4, R9.6)", () => {
  test("with the option off (the default) it starts no timer", async () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    await starter.start(clock, {});
    await starter.start(clock, { statusline: "off" });
    expect(clock.timers).toEqual([]);
  });

  test("with the option on it starts the one timer of 5 seconds, and each tick checks the clock", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    expect(clock.live()).toHaveLength(1);
    clock.tick(3);
    expect(clock.count("clock")).toBe(3);
  });

  test("each tick starts the session read, the gate read and the git read: each 5 seconds (R16.11)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick();
    expect(clock.started).toEqual(["clock", "session", "gates", "git"]);
    clock.tick(9);
    expect([clock.count("session"), clock.count("gates"), clock.count("git")]).toEqual([
      10, 10, 10,
    ]);
  });

  test("each 60th tick starts the pull request read: each 5 minutes (R7.3)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick(59);
    expect(clock.count("pullRequest")).toBe(0);
    clock.tick();
    expect(clock.count("pullRequest")).toBe(1);
    clock.tick(60);
    expect(clock.count("pullRequest")).toBe(2);
  });

  test("with no account round, each 12th tick starts the account read: each minute (R16.3)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick(11);
    await settle();
    expect(clock.count("account")).toBe(0);
    clock.tick();
    await settle();
    clock.tick(12);
    await settle();
    expect(clock.count("account")).toBe(2);
  });

  test("the end of each account round starts the account read, one read for each minute (R16.3)", async () => {
    const clock = standInClock();
    const pending = Promise.withResolvers<boolean>();
    let rounds = 0;
    const round = async (): Promise<void> => {
      rounds += 1;
      if (rounds > 1) {
        await pending.promise;
      }
    };

    // The round of the start can save a new answer: the account read follows it.
    await statuslineStarter().start(clock, ON, () => Promise.resolve(round));
    expect(clock.count("account")).toBe(1);

    // The round of the minute still runs: the read waits for its end.
    clock.tick(12);
    await settle();
    expect(clock.count("account")).toBe(1);
    pending.resolve(true);
    await settle();
    expect(clock.count("account")).toBe(2);
  });

  test("a start that runs again stops the timer of the start before: one timer only", async () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    await starter.start(clock, ON);
    await starter.start(clock, ON);
    await starter.start(clock, ON);
    expect(clock.timers).toHaveLength(3);
    expect(clock.live()).toHaveLength(1);
    clock.tick();
    expect(clock.count("session")).toBe(1);
  });

  test("a start with the option off after a start with it on stops the timer", async () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    await starter.start(clock, ON);
    await starter.start(clock, { statusline: "off" });
    expect(clock.live()).toEqual([]);
  });

  test("the account round runs at the start and each 12 ticks of the one timer: each minute", async () => {
    const clock = standInClock();
    const account = countedRound();
    await statuslineStarter().start(clock, ON, () => Promise.resolve(account.round));
    expect(account.runs()).toBe(1);
    clock.tick(11);
    await settle();
    expect(account.runs()).toBe(1);
    clock.tick();
    await settle();
    expect(account.runs()).toBe(2);
    clock.tick(12);
    await settle();
    expect(account.runs()).toBe(3);
    expect(clock.timers).toHaveLength(1);
  });

  test("a round that still runs is not started again", async () => {
    const clock = standInClock();
    const pending = Promise.withResolvers<boolean>();
    let runs = 0;
    const round = async (): Promise<void> => {
      runs += 1;
      await pending.promise;
    };
    const started = statuslineStarter().start(clock, ON, () => Promise.resolve(round));
    await settle();
    clock.tick(12);
    await settle();
    expect(runs).toBe(1);
    pending.resolve(true);
    await started;
    clock.tick(12);
    await settle();
    expect(runs).toBe(2);
  });

  test("a start that runs again before the account is ready leaves the round to the new start", async () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    const first = countedRound();
    const second = countedRound();
    const ready = Promise.withResolvers<AccountRound>();
    const firstStart = starter.start(clock, ON, () => ready.promise);
    await starter.start(clock, ON, () => Promise.resolve(second.round));
    ready.resolve(first.round);
    await firstStart;
    clock.tick(12);
    await settle();
    expect(first.runs()).toBe(0);
    expect(second.runs()).toBe(2);
    expect(clock.live()).toHaveLength(1);
  });

  test("an error of the account goes to the debug log, and the timer goes on", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON, () => Promise.reject(new Error("no file")));
    clock.tick();
    expect(clock.count("session")).toBe(1);
    expect(clock.logs).toEqual(["statusline account data: Error: no file"]);
  });

  test("an error of a round goes to the debug log", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON, () => Promise.resolve(refusedRound));
    expect(clock.logs).toEqual(["statusline account data: Error: refused"]);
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
async function drawnSession(facts: SessionFacts = typicalFacts) {
  const host = standInHost({ memory: newDrawState });
  const calls = standIn({}, facts, host);
  calls.time = NOW + 10_000;
  const site = host.site(() => draw(calls, ON, PROPS, host.memory));
  await readValues(calls, host.memory);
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
  await statuslineStarter().start(
    {
      everyFiveSeconds: (fn) => {
        runTick = fn;
        return { cancel: () => {} };
      },
      checkClock: start(() => checkClock(host.memory, clockCalls, ON)),
      readSession: start(() => readSession(host.memory, calls, ON)),
      readGates: start(() => readGates(host.memory, calls, ON)),
      readGit: start(() => readGit(host.memory, calls, ON)),
      readPullRequest: start(() => readRepoPullRequest(host.memory, calls, ON)),
      readAccount: start(() => readAccount(host.memory, calls, ON)),
      log: calls.log,
    },
    ON,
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
  return { shown, tick };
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
