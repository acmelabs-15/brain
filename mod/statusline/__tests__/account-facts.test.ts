import { describe, expect, test } from "bun:test";

import {
  ACCOUNT_READ_MS,
  accountFacts,
  extraUsageDisabledReasonOf,
  markStale,
  newAccountFactsState,
} from "../account-facts";
import type { AccountFactCalls } from "../account-facts";
import type { AccountFileData } from "../account-file";

// SPEC-010 R2.6 and R6 (DEC-157, DEC-188): the read of the account facts, with a stand-in for the
// four mods API calls. `account-pills.test.ts` has the look of the pills for these facts.

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const ON = { statusline: "on" } as const;
const OFF_REASON = "org_level_disabled";
const CONFIG_OFF = JSON.stringify({ cachedExtraUsageDisabledReason: OFF_REASON });

/** A shared account file with one made-up answer of the credits address. */
const data: AccountFileData = {
  usage: {},
  credits: { answeredAt: NOW, figures: { leftUsd: 170 } },
};

type StandIn = AccountFactCalls & {
  readonly asked: string[];
  token: boolean;
  login: boolean;
  config: string;
  file: AccountFileData | undefined;
};

/**
 * A stand-in for the four calls: no token variable, a person with a login, a config file with no
 * key, a file.
 */
function standIn(change: Partial<AccountFactCalls> = {}): StandIn {
  const asked: string[] = [];
  const calls: StandIn = {
    asked,
    token: false,
    login: true,
    config: "{}",
    file: data,
    tokenVariableSet: () => {
      asked.push("env.get token variables");
      return Promise.resolve(calls.token);
    },
    hasLogin: () => {
      asked.push("session.authorize");
      return Promise.resolve(calls.login);
    },
    configText: () => {
      asked.push("fs.read .claude.json");
      return Promise.resolve(calls.config);
    },
    accountData: () => {
      asked.push("account file");
      return Promise.resolve(calls.file);
    },
    ...change,
  };
  return calls;
}

/** The end of a read that runs beside a draw. */
const readEnds = (): Promise<void> => Bun.sleep(1);

describe("cachedExtraUsageDisabledReason of the config file of Claude Code (R2.6)", () => {
  test("a text says why extra usage is off", () => {
    expect(extraUsageDisabledReasonOf(CONFIG_OFF)).toBe(OFF_REASON);
  });

  test("null says that extra usage is not off", () => {
    expect(extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":null}')).toBeNull();
  });

  test("the key is absent in a config file without it", () => {
    expect(extraUsageDisabledReasonOf('{"oauthAccount":{}}')).toBeUndefined();
    expect(extraUsageDisabledReasonOf("[]")).toBeUndefined();
  });

  test("a value that is not a text counts as an absent key", () => {
    expect(extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":7}')).toBeUndefined();
  });

  test("a key of that name deeper in the file does not count", () => {
    const config = JSON.stringify({ projects: { cachedExtraUsageDisabledReason: "x" } });
    expect(extraUsageDisabledReasonOf(config)).toBeUndefined();
  });

  test("a part-written file is no answer: it throws", () => {
    expect(() => extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":')).toThrow();
  });
});

describe("what one read gives", () => {
  test("a person with a login: the key of the config file and the shared file", async () => {
    const calls = standIn();
    calls.config = CONFIG_OFF;
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
      extraUsageDisabledReason: OFF_REASON,
      data,
    });
  });

  test("a person with no login: the mod reads no file", async () => {
    const calls = standIn();
    calls.login = false;
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: false,
      tokenVariableSet: false,
    });
    expect(calls.asked).toEqual(["env.get token variables", "session.authorize"]);
  });

  test("a failed authorize counts as no login", async () => {
    const calls = standIn({ hasLogin: () => Promise.reject(new Error("no host")) });
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: false,
      tokenVariableSet: false,
    });
  });

  test("with statuslineAccountData off the mod reads no shared file and no token variable", async () => {
    const calls = standIn();
    calls.token = true;
    const options = { ...ON, statuslineAccountData: "off" };
    // No pill needs the token variables then, so the mod does not read them: the fact is false.
    expect(await accountFacts(newAccountFactsState(), calls, options, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
    });
    expect(calls.asked).toEqual(["session.authorize", "fs.read .claude.json"]);
  });

  test("with the usage credits pill and the account data off the mod asks for no handle", async () => {
    const calls = standIn();
    const options = { ...ON, statuslineUsageCredits: "off", statuslineAccountData: "off" };
    // No pill needs the login then: the fact is false, and the mod makes no call.
    expect(await accountFacts(newAccountFactsState(), calls, options, NOW)).toEqual({
      hasLogin: false,
      tokenVariableSet: false,
    });
    expect(calls.asked).toEqual([]);
  });

  test("with a token variable and the usage credits pill off the mod asks for no handle", async () => {
    const calls = standIn();
    calls.token = true;
    const options = { ...ON, statuslineUsageCredits: "off" };
    expect(await accountFacts(newAccountFactsState(), calls, options, NOW)).toEqual({
      hasLogin: false,
      tokenVariableSet: true,
    });
    expect(calls.asked).toEqual(["env.get token variables"]);
  });

  test("with the usage credits pill off the mod does not read the config file", async () => {
    const calls = standIn();
    const options = { ...ON, statuslineUsageCredits: "off" };
    expect(await accountFacts(newAccountFactsState(), calls, options, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
      data,
    });
    expect(calls.asked).toEqual(["env.get token variables", "session.authorize", "account file"]);
  });

  test("a session with a token variable: the mod reads no shared file (DEC-188)", async () => {
    const calls = standIn();
    calls.token = true;
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: true,
    });
    expect(calls.asked).toEqual([
      "env.get token variables",
      "session.authorize",
      "fs.read .claude.json",
    ]);
  });

  test("variables that cannot be read count as a token variable: no shared file", async () => {
    const calls = standIn({ tokenVariableSet: () => Promise.reject(new Error("no env")) });
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: true,
    });
    expect(calls.asked).not.toContain("account file");
  });

  test("a shared file that cannot be read gives no account data", async () => {
    const calls = standIn({ accountData: () => Promise.reject(new Error("no file")) });
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
    });
  });

  test("a config file that cannot be read at the first read counts as an absent key", async () => {
    const calls = standIn({ configText: () => Promise.reject(new Error("no file")) });
    expect(await accountFacts(newAccountFactsState(), calls, ON, NOW)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
      data,
    });
  });
});

describe("when the mod reads the account facts", () => {
  test("the first draw waits for the first read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    expect(calls.asked).toEqual([
      "env.get token variables",
      "session.authorize",
      "fs.read .claude.json",
      "account file",
    ]);
  });

  test("two draws at the start share one read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await Promise.all([accountFacts(state, calls, ON, NOW), accountFacts(state, calls, ON, NOW)]);
    expect(calls.asked.filter((name) => name === "session.authorize")).toHaveLength(1);
  });

  test("a draw less than one minute later makes no read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS - 1);
    expect(calls.asked.filter((name) => name === "session.authorize")).toHaveLength(1);
  });

  test("the draws of one minute read the token variables one time", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    for (let second = 0; second < 60; second += 1) {
      await accountFacts(state, calls, ON, NOW + second * 1000);
    }
    expect(calls.asked.filter((name) => name === "env.get token variables")).toHaveLength(1);
  });

  test("the read after one minute runs beside the draw, which takes the last answer", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    calls.file = undefined;
    expect(await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
      data,
    });
    await readEnds();
    expect(await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS + 1000)).toEqual({
      hasLogin: true,
      tokenVariableSet: false,
    });
  });

  test("after a round of the account data the next draw starts a read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    markStale(state);
    await accountFacts(state, calls, ON, NOW + 1000);
    await readEnds();
    await accountFacts(state, calls, ON, NOW + 2000);
    expect(calls.asked.filter((name) => name === "account file")).toHaveLength(2);
  });

  test("a round that ends while a read runs gives one more read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    markStale(state);
    // This draw starts the second read; the round ends before that read does.
    await accountFacts(state, calls, ON, NOW + 1000);
    expect(state.reading).toBeDefined();
    markStale(state);
    await readEnds();
    await accountFacts(state, calls, ON, NOW + 2000);
    await readEnds();
    await accountFacts(state, calls, ON, NOW + 3000);
    expect(calls.asked.filter((name) => name === "account file")).toHaveLength(3);
  });

  test("a clock that was set back starts a read", async () => {
    const calls = standIn();
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    await accountFacts(state, calls, ON, NOW - 1000);
    await readEnds();
    expect(calls.asked.filter((name) => name === "session.authorize")).toHaveLength(2);
  });

  test("a config file that cannot be read keeps the key of the read before", async () => {
    const calls = standIn();
    calls.config = CONFIG_OFF;
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    // Claude Code writes the file at this moment: the text is no JSON.
    calls.config = '{"cachedExtraUsageDisabledReason":';
    await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS);
    await readEnds();
    const facts = await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS + 1000);
    expect(facts.extraUsageDisabledReason).toBe(OFF_REASON);
  });

  test("a readable config file with no key replaces the key of the read before", async () => {
    const calls = standIn();
    calls.config = CONFIG_OFF;
    const state = newAccountFactsState();
    await accountFacts(state, calls, ON, NOW);
    calls.config = "{}";
    await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS);
    await readEnds();
    const facts = await accountFacts(state, calls, ON, NOW + ACCOUNT_READ_MS + 1000);
    expect(facts.extraUsageDisabledReason).toBeUndefined();
  });
});
