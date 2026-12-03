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

/** An entry that is older goes at the next write (R16.6). */
const ENTRY_KEPT_MS = 24 * 60 * 60_000;

/**
 * Writes the entry of a working tree at the end of a pull request read (R16.6). Each entry that
 * is more than 24 hours older than this one goes.
 */
export async function writePullRequestEntry(
  calls: StoreCalls,
  root: string,
  entry: PullRequestEntry,
): Promise<void> {
  const stored = calls.store.statuslinePullRequests;
  const { value, version } = await stored.get();
  const kept = Object.entries((value ?? {}) as PullRequestEntries).filter(
    ([, old]) => entry.readAt - old.readAt <= ENTRY_KEPT_MS,
  );
  await stored.set({ ...Object.fromEntries(kept), [root]: entry }, { ifVersion: version });
}
