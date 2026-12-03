// The store values of the statusline (SPEC-010 R16.6, DEC-196): what must stay over sessions.
// The store is one file of the plugin for all projects and all working trees (RES-307, run s1),
// and a second session can write at the same time. So each write is a read of the value, a
// change, and a write with `ifVersion`. This file has the two store values. The pull request
// entries are the answer of the last pull request read of each working tree (R7.3). The shared
// account data is what the rounds of the account data of all sessions keep (R6.5); its fields,
// its rates and its age limits are in `account-file.ts`. A stored value is no state value: no
// draw reads it. The pull request read writes a stored number into `statuslineRepo`, and the
// account read writes the stored figures into `statuslineAccount`.
// `api.ts` gives `$.store.get` and `$.store.set`; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountDataOf, isAskDue, withAsked, withOutcome } from "./account-file";
import type { AccountAddress, AccountFileData, AskOutcome } from "./account-file";
import { settled } from "./settled";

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
  readonly store: {
    readonly statuslinePullRequests: StoredCalls<PullRequestEntries>;
    readonly statuslineAccount: StoredCalls<AccountFileData>;
  };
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

/** The most writes of one claim: the first one, and one more after each write that missed. */
const CLAIM_WRITES_AT_MOST = 3;

/**
 * Takes the turn to ask the address now, for all sessions of the config folder (R6.3, R6.5). It
 * reads the shared account data, and while the address is due it writes the time of the ask with
 * the version of its read. `isSet: false` means that another session wrote first: it reads the
 * value again and decides again. True: this session asks now, and gives the outcome to
 * `recordOutcome` after. A store call that rejects is no claim. It never rejects.
 *
 * The claim is not `changeStored`: a session whose write missed must not write the time of an ask
 * that another session took.
 */
export async function claimAsk(
  calls: StoreCalls,
  address: AccountAddress,
  now: number,
): Promise<boolean> {
  const stored = calls.store.statuslineAccount;
  try {
    for (let writes = 0; writes < CLAIM_WRITES_AT_MOST; writes += 1) {
      const { value, version } = await stored.get();
      const data = accountDataOf(value);
      if (!isAskDue(data, address, now)) {
        return false;
      }
      const { isSet } = await stored.set(withAsked(data, address, now), { ifVersion: version });
      if (isSet) {
        return true;
      }
    }
  } catch {
    // The store did not answer: no claim, so no ask.
  }
  return false;
}

/**
 * Saves the outcome of one ask in the shared account data: the figures of an answer, or the wait
 * after a status 429 (R6.3). The change reads the value again first, so it keeps what other
 * sessions wrote meanwhile. True when the store holds the outcome; a failed request has nothing
 * to save. It never rejects.
 */
export function recordOutcome<Address extends AccountAddress>(
  calls: StoreCalls,
  address: Address,
  outcome: AskOutcome<Address>,
  now: number,
): Promise<boolean> {
  if (outcome.kind === "failed") {
    return Promise.resolve(true);
  }
  const change = (held: unknown): AccountFileData =>
    withOutcome(accountDataOf(held), address, outcome, now);
  return settled(() => changeStored(calls.store.statuslineAccount, change), false);
}

/**
 * The shared account data, as the store holds it now; an absent value is empty (R6.5).
 * `undefined` when the store did not answer. One read is one store call. The account read puts
 * the figures into the account value with the time of each answer, and each draw applies the age
 * limits to that value (`isAnswerFresh`).
 */
export function readAccountData(calls: StoreCalls): Promise<AccountFileData | undefined> {
  return settled(async () => {
    const { value } = await calls.store.statuslineAccount.get();
    return accountDataOf(value);
  }, undefined);
}
