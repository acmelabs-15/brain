// The start function of the statusline feature (SPEC-010 R1.4, R9.6): one 1-second timer, which
// repaints the `StatusLine` site, starts the session read each second, the gate read and the git
// read each 5 seconds and the pull request read each 5 minutes (R16.3, R16.10, R7.3), and each
// minute runs the round of the account data (R6) and then starts the account read. A change of an
// option reloads the mod and runs the start again, so a start that runs again stops the timer of
// the start before it. `api.ts` gives the mods API calls; a test gives a stand-in.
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
  /** `$.clock.every(1000, fn)`: the 1-second timer, which stops at a reload of the mod. */
  readonly everySecond: (fn: () => void) => { readonly cancel: () => void };
  /** `$.ui.invalidate("ui.render")`: the hook does not run on a clock (RES-285). */
  readonly repaint: () => void;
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

// The account round and the account read run each minute (R16.3). A round looks in the shared
// account file; the rates of R6.3 decide when a request goes out.
const TICKS_PER_ACCOUNT = 60;

// The two gates of R1.2 that the mod reads are read each 5 seconds (R16.3).
const TICKS_PER_GATE_READ = 5;

// The git state is read each 5 seconds (R2.1, agent's choice 3): the only source where the
// built-in guard loads, and after a move to another repo (R16.10).
const TICKS_PER_GIT_READ = 5;

// The pull request number is read each 5 minutes (R7.3, agent's choice 11). One read takes about
// 1 second, almost all of it network (RES-276).
const TICKS_PER_PULL_REQUEST_READ = 300;

/** The start function: the calls, the options, and the preparation of the account round. */
type Start = (
  calls: StartCalls,
  options: OptionValues,
  prepareAccount?: () => Promise<AccountRound>,
) => Promise<void>;

/**
 * The start function of one copy of the mod. It keeps one timer: each start stops the timer of the
 * start before it. With the option `statusline` off it starts no timer. Each tick starts the
 * session read, each 5th tick the gate read and the git read, and each 300th tick the pull
 * request read: no draw starts a read. The account round runs at the start and each 60
 * ticks, never twice at one time, and its end starts the account read. With no round, when
 * `prepareAccount` is absent or gives none, each 60th tick starts the account read. So the
 * account read runs one time each minute. It never rejects: an error of the account data goes to
 * the debug log, and the repaint goes on.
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
    timer = calls.everySecond(() => {
      calls.repaint();
      ticks += 1;
      calls.readSession();
      if (ticks % TICKS_PER_GATE_READ === 0) {
        calls.readGates();
      }
      if (ticks % TICKS_PER_GIT_READ === 0) {
        calls.readGit();
      }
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
