// A read that runs beside the draws, and that no draw starts (SPEC-010 R16.1): one read at a time,
// with one more read after a start that came while it ran. The git read of `git.ts` and the pull
// request read of `pull-request.ts` use it.
// Mod code: no `node:`, no `Bun`, no mods API, no import (RES-288).

/** The read that runs, and a start that came while it ran. Each read of a kind has one. */
export type OneRead = {
  /** The read that runs. */
  running?: Promise<void>;
  /** A start came while the read ran: one more read follows it. */
  startedAgain: boolean;
};

export function newOneRead(): OneRead {
  return { startedAgain: false };
}

/**
 * The reads, one at a time, until no start came while the last one ran. A read that ran when an
 * event came can hold facts from before the event, so one more read follows it: one read for all
 * the starts of that time, not one for each start.
 */
async function runReads(one: OneRead, read: () => Promise<void>): Promise<void> {
  try {
    do {
      one.startedAgain = false;
      await read();
    } while (one.startedAgain);
  } finally {
    one.running = undefined;
  }
}

/**
 * Starts a read. A start while a read runs starts no second read beside it: one more read
 * follows the read that runs, and the promise ends after that one. `read` must not reject.
 */
export function startOneRead(one: OneRead, read: () => Promise<void>): Promise<void> {
  if (one.running !== undefined) {
    one.startedAgain = true;
    return one.running;
  }
  const started = runReads(one, read);
  one.running = started;
  return started;
}
