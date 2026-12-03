import { describe, expect, test } from "bun:test";

import { standInHost, standInStore } from "../../../scripts/statusline/golden/state-stand-in";
import type { AccountAddress, AskOutcome } from "../account-file";
import { claimAsk, readPullRequestEntry, recordOutcome, writePullRequestEntry } from "../store";
import type { PullRequestEntry, StoreCalls } from "../store";
import { NOW, ROOT, standIn, typicalFacts } from "./draw-stand-in";

// SPEC-010 R16.6 (DEC-196), at seam 2: the two store values, `statuslinePullRequests` and
// `statuslineAccount`, on the store of the stand-in for the mods API. No store file of a person
// is read or written here.

const KEY = "statuslinePullRequests";
const ACCOUNT_KEY = "statuslineAccount";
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
    const { store } = standIn({}, typicalFacts, first);
    const { get, set } = store.statuslinePullRequests;
    const other = standIn({}, typicalFacts, second);
    let reads = 0;
    // The second session writes after the first read of the first session, before its write.
    const calls: StoreCalls = {
      store: {
        ...store,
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

/**
 * The store calls of one session, with the name of each call of the account value in `log`: a
 * read at its start, a write with its answer.
 */
function loggedAccountCalls(calls: StoreCalls, log: string[]): StoreCalls {
  const { get, set } = calls.store.statuslineAccount;
  return {
    store: {
      ...calls.store,
      statuslineAccount: {
        get: () => {
          log.push("get");
          return get();
        },
        set: async (value, options) => {
          const answer = await set(value, options);
          log.push(`set, isSet: ${String(answer.isSet)}`);
          return answer;
        },
      },
    },
  };
}

describe("the store value statuslineAccount: the claim of a round (R6.5, R16.6)", () => {
  test("two sessions that claim one address at one time: one gets isSet: true and asks, the other reads again and does not ask", async () => {
    const first = standInHost();
    const second = standInHost({ store: first.store });
    const logs: [string[], string[]] = [[], []];
    const sessions = [
      loggedAccountCalls(standIn({}, typicalFacts, first), logs[0]),
      loggedAccountCalls(standIn({}, typicalFacts, second), logs[1]),
    ];

    const asks = await Promise.all(sessions.map((calls) => claimAsk(calls, "usage", NOW)));

    expect(asks).toEqual([true, false]);
    // Each session read the value before a write landed. The write of the second one named the
    // older version: it read the value again, and the address was not due any more.
    expect(logs).toEqual([
      ["get", "set, isSet: true"],
      ["get", "set, isSet: false", "get"],
    ]);
    expect(await first.store.get(ACCOUNT_KEY)).toEqual({
      value: { usage: { askedAt: NOW }, credits: {} },
      version: 1,
    });
  });
});

// Made-up figures in the form of the stored value.
const usageFigures = { sevenDay: { percentUsed: 12 }, models: [] };
const creditsFigures = { leftUsd: 7 };
const MINUTE_MS = 60_000;

type Server = (address: AccountAddress, now: number) => AskOutcome;

const answers: Server = (address) =>
  address === "usage"
    ? { kind: "answered", figures: usageFigures }
    : { kind: "answered", figures: creditsFigures };

/**
 * Runs `count` sessions of one config folder for `minutes` on a stand-in clock, each trying each
 * address once a minute, all at one time. It gives the times of the requests that went out, in
 * minutes.
 */
async function runSessions(
  count: number,
  minutes: number,
  server: Server,
): Promise<Record<AccountAddress, number[]>> {
  const store = standInStore();
  const sessions = Array.from({ length: count }, () =>
    standIn({}, typicalFacts, standInHost({ store })),
  );
  const requests: Record<AccountAddress, number[]> = { usage: [], credits: [] };
  for (let minute = 0; minute < minutes; minute += 1) {
    const now = NOW + minute * MINUTE_MS;
    const tries = sessions.flatMap((calls) =>
      (["usage", "credits"] as const).map(async (address) => {
        if (await claimAsk(calls, address, now)) {
          requests[address].push(minute);
          await recordOutcome(calls, address, server(address, now), now);
        }
      }),
    );
    await Promise.all(tries);
  }
  return requests;
}

function every(step: number, until: number): number[] {
  return Array.from({ length: Math.ceil(until / step) }, (_, index) => index * step);
}

const noLock = (): Promise<never> => Promise.reject(new Error("the store lock timed out"));

describe("the store value statuslineAccount: a store that does not answer (R16.6)", () => {
  test("a store that rejects each call gives no claim, so no request, and no error", async () => {
    const { store } = standIn();
    const calls = { store: { ...store, statuslineAccount: { get: noLock, set: noLock } } };

    expect(await claimAsk(calls, "usage", NOW)).toBe(false);
  });
});

describe("4 sessions of one config folder share the rates on the store (R6.3, success criterion 7)", () => {
  test("the usage address gets one request each 30 minutes and the credits address one each 5", async () => {
    const requests = await runSessions(4, 180, answers);
    expect(requests.usage).toEqual(every(30, 180));
    expect(requests.credits).toEqual(every(5, 180));
  });

  test("after a status 429 the usage address waits 1 hour, then the rate holds again", async () => {
    const refuseFirst: Server = (address, now) =>
      address === "usage" && now === NOW ? { kind: "refused" } : answers(address, now);
    const requests = await runSessions(4, 180, refuseFirst);
    expect(requests.usage).toEqual([0, 60, 90, 120, 150]);
    expect(requests.credits).toEqual(every(5, 180));
  });

  test("a failed request keeps the rate: the next request comes at the next interval", async () => {
    const requests = await runSessions(4, 60, () => ({ kind: "failed" }));
    expect(requests.usage).toEqual([0, 30]);
  });

  test("an outcome keeps what another session wrote after the claim", async () => {
    const store = standInStore();
    const first = standIn({}, typicalFacts, standInHost({ store }));
    const second = standIn({}, typicalFacts, standInHost({ store }));
    expect(await claimAsk(first, "usage", NOW)).toBe(true);
    expect(await claimAsk(second, "credits", NOW + 1)).toBe(true);

    await recordOutcome(first, "usage", { kind: "answered", figures: usageFigures }, NOW + 2);

    expect(await store.get(ACCOUNT_KEY)).toMatchObject({
      value: {
        usage: { askedAt: NOW, answeredAt: NOW + 2, figures: usageFigures },
        credits: { askedAt: NOW + 1 },
      },
    });
  });
});
