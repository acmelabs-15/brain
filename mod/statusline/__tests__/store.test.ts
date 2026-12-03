import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { writePullRequestEntry } from "../store";
import type { PullRequestEntry } from "../store";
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
});
