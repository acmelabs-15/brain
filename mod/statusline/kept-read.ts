// Two forms of a read beside the draws. A read that the draw keeps (SPEC-010 R6): the draw takes
// the last answer, and a new read runs beside the draws after a period, one read at a time. The
// account facts of `account-facts.ts` use it, so no draw after the first one waits for a file.
// A read that no draw starts (R16.1, `startOneRead`): one read at a time, with one more read
// after a start that came while it ran. The git read of `git.ts` and the pull request read of
// `pull-request.ts` use it.
// Mod code: no `node:`, no `Bun`, no mods API, no import (RES-288).

/** What a kept read holds between two draws: the last answer and a read that runs. */
export type KeptRead<Answer extends object> = {
  /** The time the last read started. */
  readAt: number;
  /** The source changed after the last read started: the next draw starts a read at once. */
  stale: boolean;
  /** The answer of the last read that ended; absent before the first one ends. */
  latest?: Answer;
  /** The read that runs. One read at a time. */
  reading?: Promise<Answer>;
};

/** One read. It gets the answer of the read before, or `undefined` at the first read. */
export type Read<Answer extends object> = (previous: Answer | undefined) => Promise<Answer>;

export function newKeptRead<Answer extends object>(): KeptRead<Answer> {
  return { readAt: 0, stale: false };
}

/** One read; its answer is the last answer from then on. */
async function readInto<Answer extends object>(
  kept: KeptRead<Answer>,
  read: Read<Answer>,
): Promise<Answer> {
  const answer = await read(kept.latest);
  kept.latest = answer;
  return answer;
}

/**
 * Clears `reading` when the read ends, also when it rejects: a read that fails does not stop the
 * next read. The draw that waits for the read gets its error. A read beside the draws has no
 * draw that waits: its error ends here, and the last answer stays.
 */
async function clearWhenOver<Answer extends object>(
  kept: KeptRead<Answer>,
  reading: Promise<Answer>,
): Promise<void> {
  try {
    await reading;
  } catch {
    // The comment above says where the error goes.
  } finally {
    kept.reading = undefined;
  }
}

/**
 * Starts a read. It clears `stale` first: a change of the source while the read runs sets it
 * again, so the draw after the read starts one more. `clearWhenOver` starts after `reading` is
 * set, so it clears `reading` for a read that throws at once too.
 */
function startRead<Answer extends object>(
  kept: KeptRead<Answer>,
  read: Read<Answer>,
  now: number,
): Promise<Answer> {
  kept.readAt = now;
  kept.stale = false;
  const reading = readInto(kept, read);
  kept.reading = reading;
  void clearWhenOver(kept, reading);
  return reading;
}

/**
 * The answer for a draw. The first draw waits for the first read, and draws at that time share
 * it. After that each draw takes the last answer at once. A read runs beside the draws when the
 * last one started `everyMs` ago or more, when `stale` is set, and when the clock was set back.
 */
export async function keptRead<Answer extends object>(
  kept: KeptRead<Answer>,
  read: Read<Answer>,
  time: { readonly now: number; readonly everyMs: number },
): Promise<Answer> {
  if (kept.latest === undefined) {
    return await (kept.reading ?? startRead(kept, read, time.now));
  }
  const age = time.now - kept.readAt;
  // An age below 0 is a clock that was set back: the read runs again.
  const due = kept.stale || age >= time.everyMs || age < 0;
  if (due && kept.reading === undefined) {
    void startRead(kept, read, time.now);
  }
  return kept.latest;
}

/**
 * A read that runs beside the draws, one at a time (SPEC-010 R16.1): the read that runs, and a
 * start that came while it ran. The git read and the pull request read each have one.
 */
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
