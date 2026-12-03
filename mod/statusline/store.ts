// The store values of the statusline (SPEC-010 R16.6, DEC-196): what must stay over sessions.
// The store is one file of the plugin for all projects and all working trees (RES-307, run s1),
// and a second session can write at the same time. So each write is a read of the value, a
// change, and a write with `ifVersion`. This file has the pull request entries: the answer of
// the last pull request read of each working tree (R7.3). A stored value is no state value: no
// draw reads it, and the pull request read writes a stored number into `statuslineRepo`.
// `api.ts` gives `$.store.get` and `$.store.set`; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API, no import (RES-288).

/** The answer of the last pull request read of a working tree (agent's choice 66). */
export type PullRequestEntry = {
  readonly branch: string;
  /** The URL of `origin`. */
  readonly remote: string;
  /** The number of the open pull request, or `null`: the read found none (R7.4). */
  readonly number: number | null;
  /** The time of the end of the read, in milliseconds since 1970. */
  readonly readAt: number;
};

/** The store value `statuslinePullRequests`: the entry of each working tree, by its root. */
export type PullRequestEntries = Readonly<Record<string, PullRequestEntry>>;

/** The mods API calls of one store value, each as `api.ts` spells it. */
export type StoredCalls<Value> = {
  /** `$.store.get(key, { isVersioned: true })`: absent at version 0 while the key is not set. */
  readonly get: () => Promise<{ readonly value: unknown; readonly version: number }>;
  /**
   * `$.store.set(key, value, { ifVersion })`: the write lands only while the key stands at that
   * version. `isSet` is false when another write came first, and nothing changed then.
   */
  readonly set: (
    value: Value,
    options: { readonly ifVersion: number },
  ) => Promise<{ readonly isSet: boolean }>;
};

/** The mods API calls of the store values, each under its store key. */
export type StoreCalls = {
  readonly store: { readonly statuslinePullRequests: StoredCalls<PullRequestEntries> };
};

function isEntry(value: unknown): value is PullRequestEntry {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const { branch, remote, number, readAt } = value as Record<string, unknown>;
  const isNumber = number === null || (Number.isInteger(number) && Number(number) > 0);
  return (
    typeof branch === "string" &&
    typeof remote === "string" &&
    isNumber &&
    typeof readAt === "number"
  );
}

/**
 * The entries of a stored value. The store is a file that each session and each version of the
 * plugin writes, so a value or an entry of another shape counts as absent, and the next write
 * drops it.
 */
function pullRequestEntries(held: unknown): PullRequestEntries {
  const entries = typeof held === "object" && held !== null ? Object.entries(held) : [];
  return Object.fromEntries(entries.filter(([, value]) => isEntry(value)));
}

/** The most writes of one change: the first one, and one more after each write that missed. */
const WRITES_AT_MOST = 5;

/**
 * One change of a store value: a read, the change, and a write with `ifVersion`. A write of
 * another session in that time makes the write miss. The value is then read again, changed again
 * and written again, `WRITES_AT_MOST` times in all. It gives false when no write landed.
 */
export async function changeStored<Value>(
  calls: StoredCalls<Value>,
  change: (held: unknown) => Value,
): Promise<boolean> {
  for (let writes = 0; writes < WRITES_AT_MOST; writes += 1) {
    const { value, version } = await calls.get();
    const { isSet } = await calls.set(change(value), { ifVersion: version });
    if (isSet) {
      return true;
    }
  }
  return false;
}

/**
 * The entry of a working tree, when it is of this branch and this remote. `undefined` with no
 * entry, and for an entry of another branch or remote: its number belongs to another pull
 * request (R16.6).
 */
export async function readPullRequestEntry(
  calls: StoreCalls,
  target: { readonly root: string; readonly branch: string; readonly remote: string },
): Promise<PullRequestEntry | undefined> {
  const { value } = await calls.store.statuslinePullRequests.get();
  const entry = pullRequestEntries(value)[target.root];
  return entry?.branch === target.branch && entry.remote === target.remote ? entry : undefined;
}

/** An entry that is older goes at the next write (R16.6). */
const ENTRY_KEPT_MS = 24 * 60 * 60_000;

/**
 * Writes the entry of a working tree at the end of a pull request read (R16.6). Each entry that
 * is more than 24 hours older than this one goes. It gives false when no write landed.
 */
export function writePullRequestEntry(
  calls: StoreCalls,
  root: string,
  entry: PullRequestEntry,
): Promise<boolean> {
  return changeStored(calls.store.statuslinePullRequests, (held) => {
    const kept = Object.entries(pullRequestEntries(held)).filter(
      ([, old]) => entry.readAt - old.readAt <= ENTRY_KEPT_MS,
    );
    return { ...Object.fromEntries(kept), [root]: entry };
  });
}
