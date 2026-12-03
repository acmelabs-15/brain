import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import type { AccountFileData } from "../account-file";
import { newDrawState } from "../draw";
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

// SPEC-010 R1.4 and R9.6: the start function of the feature starts one 1-second timer, which
// repaints the site, starts the reads of R16.3 and runs the account round of R6 each minute. A
// change of an option reloads the mod and runs the start again, so a start that runs again keeps
// one timer only.

type Timer = { readonly fn: () => void; cancelled: boolean };

type Clock = StartCalls & {
  readonly timers: Timer[];
  readonly repaints: number[];
  /** The reads that the timer started, in their order. */
  readonly reads: ("session" | "gates" | "account")[];
  /** The reads of the repo value that the timer started, in their order. */
  readonly repoReads: ("git" | "pullRequest")[];
  readonly logs: string[];
  /** Runs `count` ticks of each live timer. */
  tick: (count?: number) => void;
  live: () => Timer[];
};

function standInClock(): Clock {
  const timers: Timer[] = [];
  const repaints: number[] = [];
  const reads: ("session" | "gates" | "account")[] = [];
  const repoReads: ("git" | "pullRequest")[] = [];
  const logs: string[] = [];
  const live = (): Timer[] => timers.filter((timer) => !timer.cancelled);
  return {
    timers,
    repaints,
    reads,
    repoReads,
    logs,
    live,
    readSession: () => {
      reads.push("session");
    },
    readGates: () => {
      reads.push("gates");
    },
    readGit: () => {
      repoReads.push("git");
    },
    readPullRequest: () => {
      repoReads.push("pullRequest");
    },
    readAccount: () => {
      reads.push("account");
    },
    everySecond: (fn) => {
      const timer: Timer = { fn, cancelled: false };
      timers.push(timer);
      return {
        cancel: () => {
          timer.cancelled = true;
        },
      };
    },
    repaint: () => {
      repaints.push(repaints.length + 1);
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

  test("with the option on it starts the one 1-second timer, and each tick repaints the site", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    expect(clock.live()).toHaveLength(1);
    clock.tick(3);
    expect(clock.repaints).toHaveLength(3);
  });

  test("each tick starts the session read, and each 5th tick the gate read (R16.3)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick(4);
    expect(clock.reads).toEqual(["session", "session", "session", "session"]);
    clock.tick();
    expect(clock.reads.slice(4)).toEqual(["session", "gates"]);
    clock.tick(5);
    expect(clock.reads.filter((read) => read === "gates")).toHaveLength(2);
    expect(clock.reads.filter((read) => read === "session")).toHaveLength(10);
  });

  test("each 5th tick starts the git read, and each 300th tick the pull request read (R2.1, R7.3)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick(4);
    expect(clock.repoReads).toEqual([]);
    clock.tick();
    expect(clock.repoReads).toEqual(["git"]);
    clock.tick(294);
    expect(clock.repoReads.filter((read) => read === "git")).toHaveLength(59);
    expect(clock.repoReads).not.toContain("pullRequest");
    clock.tick();
    expect(clock.repoReads.slice(-2)).toEqual(["git", "pullRequest"]);
  });

  test("with no account round, each 60th tick starts the account read (R16.3)", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON);
    clock.tick(59);
    await settle();
    expect(clock.reads).not.toContain("account");
    clock.tick();
    await settle();
    clock.tick(60);
    await settle();
    expect(clock.reads.filter((read) => read === "account")).toHaveLength(2);
  });

  test("the end of each account round starts the account read, one read for each minute (R16.3)", async () => {
    const clock = standInClock();
    const accountReads = (): number => clock.reads.filter((read) => read === "account").length;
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
    expect(accountReads()).toBe(1);

    // The round of the minute still runs: the read waits for its end.
    clock.tick(60);
    await settle();
    expect(accountReads()).toBe(1);
    pending.resolve(true);
    await settle();
    expect(accountReads()).toBe(2);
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
    expect(clock.repaints).toHaveLength(1);
  });

  test("a start with the option off after a start with it on stops the timer", async () => {
    const clock = standInClock();
    const starter = statuslineStarter();
    await starter.start(clock, ON);
    await starter.start(clock, { statusline: "off" });
    expect(clock.live()).toEqual([]);
  });

  test("the account round runs at the start and each 60 ticks of the one timer", async () => {
    const clock = standInClock();
    const account = countedRound();
    await statuslineStarter().start(clock, ON, () => Promise.resolve(account.round));
    expect(account.runs()).toBe(1);
    clock.tick(59);
    await settle();
    expect(account.runs()).toBe(1);
    clock.tick();
    await settle();
    expect(account.runs()).toBe(2);
    clock.tick(60);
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
    clock.tick(60);
    await settle();
    expect(runs).toBe(1);
    pending.resolve(true);
    await started;
    clock.tick(60);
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
    clock.tick(60);
    await settle();
    expect(first.runs()).toBe(0);
    expect(second.runs()).toBe(2);
    expect(clock.live()).toHaveLength(1);
  });

  test("an error of the account goes to the debug log, and the repaint goes on", async () => {
    const clock = standInClock();
    await statuslineStarter().start(clock, ON, () => Promise.reject(new Error("no file")));
    clock.tick();
    expect(clock.repaints).toHaveLength(1);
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
// last draw. These tests are at seam 2: the reads and the draw run on the stand-in for the mods
// API.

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
 * A session after its start: each read wrote its state value, and the statusline drew one time,
 * 10 seconds after `NOW`. Each reset time of the stand-in is a count of full minutes after `NOW`,
 * so the time to a reset shows another minute at each full minute after `NOW`.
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
  /**
   * The check of the clock at a tick, `later` milliseconds after the check before. A draw that
   * the check asked for runs, as `$.ui.invalidate` runs it in a session.
   */
  async function tick(later: number): Promise<{ repaints: number; stateWrites: string[] }> {
    calls.time += later;
    const before = { repaints, asked: calls.asked.length };
    await checkClock(host.memory, clockCalls, ON);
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
  test("a tick with no changed clock text asks for no draw and writes no state value", async () => {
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
});
