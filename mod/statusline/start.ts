// The start function of the statusline feature (SPEC-010 R1.4, R9.6): one 1-second timer, which
// repaints the `StatusLine` site, starts the session read each second, the gate read each 5
// seconds and the account read each minute (R16.3), and runs the round of the account data (R6)
// each minute. A change of an option reloads the mod and runs the start again, so a start that
// runs again stops the timer of the start before it. `api.ts` gives the mods API calls; a test
// gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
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
  /** Starts the account read, which writes the state value `statuslineAccount` at a change. */
  readonly readAccount: () => void;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** One round of the account data, or `undefined` when the account data does not run. */
export type AccountRound = (() => Promise<void>) | undefined;

// The account read and the account round start each minute (R16.3). A round looks in the shared
// account file; the rates of R6.3 decide when a request goes out.
const TICKS_PER_ACCOUNT = 60;

// The two gates of R1.2 that the mod reads are read each 5 seconds (R16.3).
const TICKS_PER_GATE_READ = 5;

/** The start function: the calls, the options, and the preparation of the account round. */
type Start = (
  calls: StartCalls,
  options: OptionValues,
  prepareAccount?: () => Promise<AccountRound>,
) => Promise<void>;

/**
 * The start function of one copy of the mod. It keeps one timer: each start stops the timer of the
 * start before it. With the option `statusline` off it starts no timer. Each tick starts the
 * session read, each 5th tick the gate read, and each 60th tick the account read. The account
 * round runs at the start and each 60 ticks, never twice at one time; with no `prepareAccount`
 * there is none. It never rejects: an error of the account data goes to the debug log, and the
 * repaint goes on.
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
    async function runRound(): Promise<void> {
      if (round === undefined || running) {
        return;
      }
      running = true;
      try {
        await round();
      } catch (error) {
        calls.log(`statusline account data: ${String(error)}`);
      } finally {
        running = false;
      }
    }
    let ticks = 0;
    timer = calls.everySecond(() => {
      calls.repaint();
      ticks += 1;
      calls.readSession();
      if (ticks % TICKS_PER_GATE_READ === 0) {
        calls.readGates();
      }
      if (ticks % TICKS_PER_ACCOUNT === 0) {
        calls.readAccount();
        void runRound();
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
    // A later start stopped this timer; its own round runs from its own timer.
    if (thisStart === starts) {
      await runRound();
    }
  };

  return { start };
}
