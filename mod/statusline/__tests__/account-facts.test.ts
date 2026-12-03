import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import {
  ACCOUNT_READ_MS,
  accountFacts,
  extraUsageDisabledReasonOf,
  markStale,
  newAccountFactsState,
  newAccountMemory,
  readAccount,
  startAccount,
} from "../account-facts";
import type { AccountFactCalls } from "../account-facts";
import type { AccountFileData } from "../account-file";
import { accountAtom } from "../atoms";
import type { AccountValue } from "../atoms";
import { newDrawState } from "../draw";
import { readSession } from "../session-read";
import { RESET_5H, RESET_7D, standIn as sharedStandIn } from "./draw-stand-in";
import type { SessionFacts, StandIn as SharedStandIn } from "./draw-stand-in";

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

// ---------------------------------------------------------------------------------------------
// The account read writes the state value `statuslineAccount` (R16.3, R16.7), with the stand-in of
// `draw-stand-in.ts` for the mods API: its host has the state values, with the rules of Claude
// Code (R16.13).

const MINUTE = 60_000;
/** A made-up organization id, as the config file of Claude Code has one. */
const ORGANIZATION = "11111111-2222-3333-4444-555555555555";

/** The shared account file with an answer of each address, and each figure that a pill draws. */
const fullFile: AccountFileData = {
  usage: {
    askedAt: NOW - 2 * MINUTE,
    answeredAt: NOW - 2 * MINUTE,
    figures: {
      fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
      sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
      allModels: { percentUsed: 54, resetsAt: RESET_7D },
      models: [{ percentUsed: 63, resetsAt: RESET_7D, modelName: "Fable" }],
      extraUsage: { enabled: true, usedUsd: 30, monthlyLimitUsd: 100 },
      creditsLeftUsd: 170,
    },
  },
  credits: {
    askedAt: NOW - MINUTE,
    waitUntil: NOW + MINUTE,
    answeredAt: NOW - MINUTE,
    figures: { leftUsd: 170, autoReloadUsd: 50 },
  },
};

/** A session with a login and no token variable, whose shared account file has each figure. */
const fullSession: SessionFacts = {
  hasLogin: true,
  tokenVariableSet: false,
  fast: false,
  rateLimits: [],
  config: JSON.stringify({ oauthAccount: { organizationUuid: ORGANIZATION } }),
  data: fullFile,
};

/** The fields of the list of R16.7, each as the path of its keys. */
const FIELDS_OF_R16_7 = [
  "creditsOff",
  "creditsPillShows",
  "credits.answeredAt",
  "credits.autoReloadUsd",
  "credits.leftUsd",
  "credits.monthlyLimitUsd",
  "credits.usedUsd",
  "usage.allModelsWeeklyPercent",
  "usage.answeredAt",
  "usage.fiveHour.percentUsed",
  "usage.fiveHour.resetsAt",
  "usage.modelWeeklyPercent",
  "usage.sevenDay.percentUsed",
  "usage.sevenDay.resetsAt",
];

/** Each field of a value, as the path of its keys. */
function fieldsOf(value: unknown, path: readonly string[] = []): string[] {
  return typeof value === "object" && value !== null
    ? Object.entries(value).flatMap(([key, field]) => fieldsOf(field, [...path, key]))
    : [path.join(".")];
}

/** What one copy of the mod keeps for the account read and the session read. */
function newMemory() {
  return { ...newDrawState(), account: newAccountMemory() };
}

/** The state value `statuslineAccount`, as the host holds it now. */
function accountNow(calls: SharedStandIn) {
  return calls.host.state.get<AccountValue>(accountAtom.ref);
}

describe("the account read and the state value statuslineAccount (R16.3, R16.7)", () => {
  test("the value has only the fields of the list of R16.7, and no id of the config file", async () => {
    const calls = sharedStandIn({}, fullSession);
    const memory = newMemory();
    // The session value gives the model of the session, for the weekly limit of that model.
    await readSession(memory, calls, ON);

    await readAccount(memory, calls, ON);

    const { value } = await accountNow(calls);
    expect(fieldsOf(value).toSorted()).toEqual(FIELDS_OF_R16_7.toSorted());
    expect(JSON.stringify(value)).not.toContain(ORGANIZATION);
  });

  test("a read writes the value one time, and a read that changes nothing writes nothing", async () => {
    const calls = sharedStandIn({}, fullSession);
    const memory = newMemory();

    await readAccount(memory, calls, ON);
    await readAccount(memory, calls, ON);
    expect(await accountNow(calls)).toMatchObject({ version: 1 });

    // A round of the account data saved a new answer of the credits address.
    const credits = { answeredAt: NOW, figures: { leftUsd: 160 } };
    calls.facts = { ...fullSession, data: { ...fullFile, credits } };
    await readAccount(memory, calls, ON);
    expect(await accountNow(calls)).toMatchObject({
      value: { credits: { answeredAt: NOW, leftUsd: 160, usedUsd: 40 } },
      version: 2,
    });
  });

  test("a start while a read runs gives one more read after it", async () => {
    const memory = newMemory();
    let fileReads = 0;
    let second: Promise<void> | undefined;
    const calls: SharedStandIn = sharedStandIn(
      {
        accountData: () => {
          fileReads += 1;
          // A round of the account data ends while the first read has the file of before.
          second ??= readAccount(memory, calls, ON);
          return Promise.resolve(fullFile);
        },
      },
      fullSession,
    );

    await readAccount(memory, calls, ON);
    await second;

    expect(fileReads).toBe(2);
    expect(memory.account.running).toBeUndefined();
  });

  test("a reload of the mod: the new copy takes the value into its writer's copy, then writes only what differs", async () => {
    const host = standInHost({ memory: newMemory });
    const calls = sharedStandIn({}, fullSession, host);
    await startAccount(host.memory, calls, ON);
    const { value } = await accountNow(calls);

    host.reload();
    await startAccount(host.memory, calls, ON);

    expect(await accountNow(calls)).toEqual({ value, version: 1 });
    expect(host.memory.writer.copy.statuslineAccount).toEqual(value);
  });
});
