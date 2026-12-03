// The start function of the statusline feature and its timer (SPEC-010 R1.4, R9.6, R16.11): one
// timer of 5 seconds. Each tick starts the session read, the gate read and the git read (R16.3,
// R16.10), each minute it runs the round of the account data (R6) and then starts the account
// read, and each 5 minutes it starts the pull request read (R7.3). The timer repaints nothing by
// itself: a write of a state value draws the site, and each tick checks the texts that follow the
// clock (`checkClock`). A change of an option reloads the mod and runs the start again, so a
// start that runs again stops the timer of the start before it. `api.ts` gives the mods API
// calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { writeAccountRule } from "./account-facts";
import { clockTexts } from "./account-pills";
import type { DrawState } from "./draw";
import type { FocusCalls } from "./focus-hooks";
import { settled } from "./settled";
import { isStatuslineOn } from "./values";
import type { OptionValues } from "./values";

/** The mods API calls of the start function. */
export type StartCalls = {
  /** `$.clock.every(5000, fn)`: the timer of 5 seconds, which stops at a reload of the mod. */
  readonly everyFiveSeconds: (fn: () => void) => { readonly cancel: () => void };
  /**
   * Starts the check of the clock (`checkClock`), which asks for a draw when a text that follows
   * the clock changed (R16.11). The timer does not wait for the check.
   */
  readonly checkClock: () => void;
  /**
   * Starts the session read, which writes the state value `statuslineSession` at a change
   * (R16.1). The timer does not wait for the read.
   */
  readonly readSession: () => void;
  /** Starts the gate read, which writes the state value `statuslineHost` at a change (R16.3). */
  readonly readGates: () => void;
  /** Starts the git read, which writes the state value `statuslineRepo` at a change (R16.10). */
  readonly readGit: () => void;
  /** Starts the pull request read, which writes the number of `statuslineRepo` (R7.3). */
  readonly readPullRequest: () => void;
  /**
   * Starts the account read, which writes the state value `statuslineAccount` at a change
   * (R16.3). The timer does not wait for the read.
   */
  readonly readAccount: () => void;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** One round of the account data, or `undefined` when the account data does not run. */
export type AccountRound = (() => Promise<void>) | undefined;

// The period of the one timer is 5 seconds (R16.11, agent's choice 68). It is the period of the
// session read, of the gate read (R16.3) and of the git read (R2.1, agent's choice 3), which is
// the only source of the git state where the built-in guard loads, and after a move to another
// repo (R16.10). A text that follows the clock is then at most 5 seconds late.

// The account round and the account read run each minute, 12 ticks (R16.3). A round looks in the
// shared account file; the rates of R6.3 decide when a request goes out.
const TICKS_PER_ACCOUNT = 12;

// The pull request number is read each 5 minutes, 60 ticks (R7.3, agent's choice 11). One read
// takes about 1 second, almost all of it network (RES-276).
const TICKS_PER_PULL_REQUEST_READ = 60;

/** The start function: the calls, the options, and the preparation of the account round. */
type Start = (
  calls: StartCalls,
  options: OptionValues,
  prepareAccount?: () => Promise<AccountRound>,
) => Promise<void>;

/**
 * The start function of one copy of the mod. It keeps one timer: each start stops the timer of the
 * start before it. With the option `statusline` off it starts no timer. Each tick of 5 seconds
 * starts the check of the clock, the session read, the gate read and the git read, and each 5
 * minutes a tick starts the pull request read: no draw starts a read. The account round runs at
 * the start and each minute, never twice at one time, and its end starts the account read. With
 * no round, when `prepareAccount` is absent or gives none, the tick of each minute starts the
 * account read. So the account read runs one time each minute. It never rejects: an error of the
 * account data goes to the debug log, and the timer goes on.
 */
export function statuslineStarter(): { readonly start: Start } {
  let timer: { readonly cancel: () => void } | undefined;
  let starts = 0;

  const start: Start = async (calls, options, prepareAccount) => {
    starts += 1;
    const thisStart = starts;
    timer?.cancel();
    timer = undefined;
    if (!isStatuslineOn(options)) {
      return;
    }
    let round: AccountRound;
    let running = false;
    /**
     * One account round, then the account read: the round can save a new answer in the shared
     * account file (R16.3). With no round, the account read alone. A round that still runs is not
     * started again, and its end starts the read.
     */
    async function runAccount(): Promise<void> {
      if (running) {
        return;
      }
      running = true;
      try {
        await round?.();
      } catch (error) {
        calls.log(`statusline account data: ${String(error)}`);
      } finally {
        running = false;
      }
      calls.readAccount();
    }
    let ticks = 0;
    timer = calls.everyFiveSeconds(() => {
      ticks += 1;
      calls.checkClock();
      calls.readSession();
      calls.readGates();
      calls.readGit();
      if (ticks % TICKS_PER_PULL_REQUEST_READ === 0) {
        calls.readPullRequest();
      }
      if (ticks % TICKS_PER_ACCOUNT === 0) {
        void runAccount();
      }
    });
    if (prepareAccount === undefined) {
      return;
    }
    try {
      round = await prepareAccount();
    } catch (error) {
      calls.log(`statusline account data: ${String(error)}`);
      return;
    }
    // A later start stopped this timer; its own round runs from its own timer. With no round,
    // `session.start` starts the account read itself (`api.ts`).
    if (thisStart === starts && round !== undefined) {
      await runAccount();
    }
  };

  return { start };
}

/** The mods API calls of the check of the clock, each as `api.ts` spells it. */
export type ClockCalls = FocusCalls & {
  /** `$.clock.now()`. */
  readonly now: () => Promise<number>;
  /** `$.ui.invalidate("ui.render")`: the hook does not run on a clock (RES-285). */
  readonly repaint: () => void;
};

/**
 * The check of the clock at a tick of the timer (R16.11). The clock is no state value: no pill
 * shows a second. The check works out what the pills show that follows the clock (`clockTexts`),
 * from the session value and the account value of the writer's copy and its own clock time, and
 * it asks for a draw only when that differs from the last draw: the time to a reset shows
 * another minute, or an age limit of R6.6 passed. Its one mods API call is the clock. While the
 * mod draws no rows, it asks for no draw.
 * The rule for fast mode follows the age limits too: at a change of its answer, the facts of the
 * focus value are written again while the focus is on (R16.8, `writeAccountRule`).
 * It never rejects: an error goes to the debug log.
 */
export async function checkClock(
  state: DrawState,
  calls: ClockCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const now = await settled(calls.now, Date.now());
    await writeAccountRule(state, calls, now);
    const { statuslineSession: session, statuslineAccount: account } = state.writer.copy;
    if (state.clockTexts === undefined || session === undefined || account === undefined) {
      return;
    }
    const texts = clockTexts({ account, rateLimits: session.usageLimits, now }, options);
    if (texts !== state.clockTexts) {
      calls.repaint();
    }
  } catch (error) {
    calls.log(`statusline clock: ${String(error)}`);
  }
}
