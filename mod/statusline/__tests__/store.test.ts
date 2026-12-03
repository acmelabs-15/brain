import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readPullRequestEntry, writePullRequestEntry } from "../store";
import type { PullRequestEntry, StoreCalls } from "../store";
import { NOW, ROOT, standIn, typicalFacts } from "./draw-stand-in";

// SPEC-010 R16.6 (DEC-196), at seam 2: the store value `statuslinePullRequests`, on the store of
// the stand-in for the mods API. No store file of a person is read or written here.

const KEY = "statuslinePullRequests";
const HOUR_MS = 60 * 60_000;

/** The entry of a read that ended at `readAt`. */
function entryAt(readAt: number): PullRequestEntry {
  return {
    branch: "feat/statusline-mod",
    remote: "git@github.com:example/brain.git",
    number: 31,
    readAt,
  };
}

describe("the store value statuslinePullRequests (R16.6)", () => {
  test("the write of an entry removes each entry that is older than 24 hours", async () => {
    const host = standInHost();
    const calls = standIn({}, typicalFacts, host);
    const kept = entryAt(NOW - 24 * HOUR_MS);
    await host.store.set(KEY, { "/old": entryAt(NOW - 24 * HOUR_MS - 1), "/kept": kept });

    await writePullRequestEntry(calls, ROOT, entryAt(NOW));

    expect(await host.store.get(KEY)).toEqual({
      value: { "/kept": kept, [ROOT]: entryAt(NOW) },
      version: 2,
    });
  });

  test("two sessions that write at one time: the write with the older version reads the value again and writes again", async () => {
    const first = standInHost();
    const second = standInHost({ store: first.store });
    const { get, set } = standIn({}, typicalFacts, first).store.statuslinePullRequests;
    const other = standIn({}, typicalFacts, second);
    let reads = 0;
    // The second session writes after the first read of the first session, before its write.
    const calls: StoreCalls = {
      store: {
        statuslinePullRequests: {
          set,
          get: async () => {
            const read = await get();
            reads += 1;
            if (reads === 1) {
              await writePullRequestEntry(other, "/Users/peter/Dev/other", entryAt(NOW - 1000));
            }
            return read;
          },
        },
      },
    };

    await writePullRequestEntry(calls, ROOT, entryAt(NOW));

    expect(await first.store.get(KEY)).toEqual({
      value: { "/Users/peter/Dev/other": entryAt(NOW - 1000), [ROOT]: entryAt(NOW) },
      version: 2,
    });
    expect(reads).toBe(2);
  });

  test("a stored entry of another shape counts as no entry, and the next write drops it", async () => {
    const host = standInHost();
    const calls = standIn({}, typicalFacts, host);
    const good = entryAt(NOW);
    await host.store.set(KEY, {
      "/null": null,
      "/text": "31",
      "/number": { ...good, number: "31" },
      "/time": { ...good, readAt: "now" },
      "/good": good,
    });

    expect(await readPullRequestEntry(calls, { ...good, root: "/number" })).toBeUndefined();
    await writePullRequestEntry(calls, ROOT, good);
    expect(await host.store.get(KEY)).toEqual({
      value: { "/good": good, [ROOT]: good },
      version: 2,
    });
  });
});
