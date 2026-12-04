import { describe, expect, test } from "bun:test";

import { standInStore } from "../../../scripts/statusline/golden/state-stand-in";
import type { StandInStore } from "../../../scripts/statusline/golden/state-stand-in";
import type { AccountCalls, AccountFetchInit, FetchAnswer } from "../account";
import {
  USAGE_URL,
  accountCredits,
  allModelsLimitOf,
  answerOutcome,
  askAccountData,
  configFilePath,
  creditsAnswerFigures,
  creditsUrl,
  isAccountDataOn,
  isLogin,
  isVariableSet,
  modelLimitOf,
  organizationIdOf,
  takesPartInAccountData,
  usageAnswerFigures,
} from "../account";
import type { AccountFileData, UsageFigures } from "../account-file";
import type { StoreCalls } from "../store";
import creditsAnswer from "./fixtures/credits-answer.json";
import usageAnswer from "./fixtures/usage-answer.json";

// The rules come from SPEC-010 R6.1, R6.2 and R6.4, RES-275, RES-284 and RES-294, and from the
// computation of `~/.claude/statusline-credits.mjs`. The two answers are made up with the
// structure of RES-294 and RES-275 (DEC-171): no figure is Peter's.

const RESET_5H = "2026-12-01T17:00:00.000Z";
const RESET_7D = "2026-12-05T10:00:00.000Z";

describe("the usage answer (RES-294)", () => {
  test("gives the 5-hour and 7-day limits, the weekly limits and the extra usage", () => {
    expect(usageAnswerFigures(usageAnswer)).toEqual({
      fiveHour: { percentUsed: 41, resetsAt: RESET_5H },
      sevenDay: { percentUsed: 12, resetsAt: RESET_7D },
      allModels: { percentUsed: 12, resetsAt: RESET_7D },
      models: [{ modelName: "Fable", percentUsed: 30, resetsAt: RESET_7D }],
      extraUsage: { enabled: true, usedUsd: 12.5, monthlyLimitUsd: 100 },
    });
  });

  test("keeps the credits left at the time of the answer", () => {
    expect(usageAnswerFigures(usageAnswer, 40)?.creditsLeftUsd).toBe(40);
  });

  test("an entry of a kind that the mod does not know is ignored (R6.4.4)", () => {
    const answer = {
      limits: [
        {
          kind: "monthly_scoped",
          group: "weekly",
          percent: 80,
          scope: { model: { id: null, display_name: "Fable" } },
        },
      ],
    };
    expect(usageAnswerFigures(answer)?.models).toEqual([]);
  });

  test("an entry whose scope has no model is ignored (R6.4.4)", () => {
    const answer = {
      limits: [{ kind: "weekly_scoped", group: "weekly", percent: 80, scope: { surface: "chat" } }],
    };
    expect(usageAnswerFigures(answer)).toEqual({ models: [] });
  });

  test("a null five_hour, as in the answer of RES-294, gives no 5-hour limit", () => {
    expect(usageAnswerFigures({ ...usageAnswer, five_hour: null })?.fiveHour).toBeUndefined();
  });

  test("a text scope.model.id is kept beside the name", () => {
    const answer = {
      limits: [
        {
          kind: "weekly_scoped",
          group: "weekly",
          percent: 30,
          scope: { model: { id: "claude-fable-5-2", display_name: "Fable" } },
        },
      ],
    };
    expect(usageAnswerFigures(answer)?.models).toEqual([
      { modelId: "claude-fable-5-2", modelName: "Fable", percentUsed: 30 },
    ]);
  });

  test("extra usage that is off gives no monthly limit when the limit is 0", () => {
    const answer = {
      extra_usage: { is_enabled: false, used_credits: 0, monthly_limit: 0, decimal_places: 2 },
    };
    expect(usageAnswerFigures(answer)?.extraUsage).toEqual({ enabled: false, usedUsd: 0 });
  });

  test("an answer that is not an object gives no figures", () => {
    expect(usageAnswerFigures([1, 2])).toBeUndefined();
    expect(usageAnswerFigures(null)).toBeUndefined();
  });
});

describe("the credits answer (RES-275)", () => {
  test("gives the credits left and the amount of one auto reload, in dollars", () => {
    expect(creditsAnswerFigures(creditsAnswer)).toEqual({ leftUsd: 40, autoReloadUsd: 25 });
  });

  test("auto reload that is off gives no reload amount", () => {
    const answer = { ...creditsAnswer, auto_reload_settings: null };
    expect(creditsAnswerFigures(answer)).toEqual({ leftUsd: 40 });
    const off = { ...creditsAnswer, auto_reload_settings: { enabled: false } };
    expect(creditsAnswerFigures(off)).toEqual({ leftUsd: 40 });
  });

  test("an amount of one reload in the answer wins over the difference", () => {
    const answer = {
      ...creditsAnswer,
      auto_reload_settings: { enabled: true, amount_in_minor_units: 1000 },
    };
    expect(creditsAnswerFigures(answer)).toEqual({ leftUsd: 40, autoReloadUsd: 10 });
  });

  test("an answer with no amount gives no figures", () => {
    expect(creditsAnswerFigures({ currency: "USD" })).toBeUndefined();
  });
});

describe("the outcome of one request", () => {
  test("status 200 with an answer gives its figures", () => {
    const outcome = answerOutcome("credits", { status: 200, text: JSON.stringify(creditsAnswer) });
    expect(outcome).toEqual({ kind: "answered", figures: { leftUsd: 40, autoReloadUsd: 25 } });
  });

  test("status 429 is a refusal", () => {
    expect(answerOutcome("usage", { status: 429, text: "" })).toEqual({ kind: "refused" });
  });

  test("a redirect, another status or a text that is not JSON fails", () => {
    expect(answerOutcome("usage", { status: 302, text: "" })).toEqual({ kind: "failed" });
    expect(answerOutcome("usage", { status: 401, text: "{}" })).toEqual({ kind: "failed" });
    expect(answerOutcome("usage", { status: 200, text: "<html>" })).toEqual({ kind: "failed" });
    expect(answerOutcome("credits", { status: 200, text: "{}" })).toEqual({ kind: "failed" });
  });
});

describe("the credits figures, as the job computes them", () => {
  const usage = usageAnswerFigures(usageAnswer, 40);
  const credits = creditsAnswerFigures(creditsAnswer);

  test("used is the used credits of the usage answer; total adds the credits left", () => {
    expect(accountCredits(usage, credits)).toEqual({
      usedUsd: 12.5,
      totalUsd: 52.5,
      monthlyLimitUsd: 100,
      autoReloadUsd: 25,
    });
  });

  test("what the credits fell by since the usage answer counts as used", () => {
    expect(accountCredits(usage, { leftUsd: 35 })).toEqual({
      usedUsd: 17.5,
      totalUsd: 52.5,
      monthlyLimitUsd: 100,
    });
  });

  test("after a reload the credits are higher, and only the usage answer counts", () => {
    expect(accountCredits(usage, { leftUsd: 60 })).toEqual({
      usedUsd: 12.5,
      totalUsd: 72.5,
      monthlyLimitUsd: 100,
    });
  });

  test("with no credits left of the usage time, the credits now count as that time", () => {
    const noLeft = usageAnswerFigures(usageAnswer);
    expect(accountCredits(noLeft, { leftUsd: 35 })?.usedUsd).toBe(12.5);
  });

  test("with usage credits off, or with one answer missing, there are no amounts", () => {
    const off = usageAnswerFigures({ extra_usage: { is_enabled: false, used_credits: 0 } });
    expect(accountCredits(off, credits)).toBeUndefined();
    expect(accountCredits(undefined, credits)).toBeUndefined();
    expect(accountCredits(usage)).toBeUndefined();
  });
});

describe("the weekly limit of the model (R6.4)", () => {
  const figures = usageAnswerFigures(usageAnswer) as UsageFigures;

  test("finds the entry Fable for claude-fable-5-2", () => {
    expect(modelLimitOf(figures, "claude-fable-5-2")).toEqual({
      percentUsed: 30,
      resetsAt: RESET_7D,
    });
  });

  test("prefers an entry whose text scope.model.id equals the model", () => {
    const both: UsageFigures = {
      models: [
        { modelName: "Fable", percentUsed: 30 },
        { modelId: "claude-fable-5-2", modelName: "Fable", percentUsed: 55 },
      ],
    };
    expect(modelLimitOf(both, "claude-fable-5-2")).toEqual({ percentUsed: 55 });
  });

  test("an id of another model does not match by id; the name still matches", () => {
    const other: UsageFigures = {
      models: [{ modelId: "claude-fable-5-1", modelName: "Fable", percentUsed: 30 }],
    };
    expect(modelLimitOf(other, "claude-fable-5-2")).toEqual({ percentUsed: 30 });
  });

  test("a name matches only a whole word of the model id", () => {
    const part: UsageFigures = { models: [{ modelName: "Fab", percentUsed: 30 }] };
    expect(modelLimitOf(part, "claude-fable-5-2")).toBeUndefined();
  });

  test("a model with no entry of its own has no limit of its own", () => {
    expect(modelLimitOf(figures, "claude-haiku-5-5")).toBeUndefined();
  });

  test("with no model known, there is no limit of the model", () => {
    expect(modelLimitOf(figures)).toBeUndefined();
  });
});

// A model with no entry of its own falls back to this limit; `account-pills.test.ts` has the
// order of the sources.
describe("the weekly limit for all models (R6.4.3)", () => {
  test("is the entry of kind weekly_all of the answer", () => {
    const figures = usageAnswerFigures(usageAnswer) as UsageFigures;
    expect(allModelsLimitOf(figures)).toEqual({ percentUsed: 12, resetsAt: RESET_7D });
  });

  test("with no such entry, the 7-day limit of the answer", () => {
    const noAll: UsageFigures = { sevenDay: { percentUsed: 14 }, models: [] };
    expect(allModelsLimitOf(noAll)).toEqual({ percentUsed: 14 });
  });

  test("with no weekly limit at all, there is none", () => {
    expect(allModelsLimitOf({ models: [] })).toBeUndefined();
  });
});

// The gates and the requests (R6.1, R6.2), with stand-ins for the mods API.

const ORG = "00000000-0000-4000-8000-000000000003";
const HANDLE = "opaque-handle-1";
const T0 = Date.UTC(2026, 11, 1, 12);
const MINUTE = 60_000;
const ON = { statusline: "on", statuslineAccountData: "on" };
const STORE_KEY = "statuslineAccount";

/** The store calls of one session on `store`. `log` gets the name of each call. */
function storeCalls(store: StandInStore, log: string[]): StoreCalls {
  const callsOf = (key: string) => ({
    get: () => {
      log.push(`store.get ${key}`);
      return store.get(key);
    },
    set: (value: unknown, options: { readonly ifVersion: number }) => {
      log.push(`store.set ${key}`);
      return store.set(key, value, options);
    },
  });
  return {
    store: {
      statuslinePullRequests: callsOf("statuslinePullRequests"),
      statuslineAccount: callsOf(STORE_KEY),
    },
  };
}

type Request = { url: string; init: AccountFetchInit };

/**
 * A stand-in for the calls of one session, which records each call. `store` is the store of the
 * plugin, which all sessions of a config folder share; with none, the store is new.
 */
function standInSession(overrides: Partial<AccountCalls> = {}, store = standInStore()) {
  const log: string[] = [];
  const requests: Request[] = [];
  const answers: Record<string, FetchAnswer> = {
    [USAGE_URL]: { status: 200, text: JSON.stringify(usageAnswer) },
    [creditsUrl(ORG)]: { status: 200, text: JSON.stringify(creditsAnswer) },
  };
  const calls: AccountCalls = {
    environment: () => {
      log.push("environment");
      return Promise.resolve({
        nonessentialTrafficOff: false,
        tokenVariableSet: false,
        configDir: "/config",
        home: "/home/someone",
      });
    },
    authorize: () => {
      log.push("authorize");
      return Promise.resolve({ handle: HANDLE, kind: "bearer" });
    },
    readText: (path) => {
      log.push(`read ${path}`);
      return Promise.resolve(JSON.stringify({ oauthAccount: { organizationUuid: ORG } }));
    },
    fetch: (url, init) => {
      log.push(`fetch ${url}`);
      requests.push({ url, init });
      return Promise.resolve(answers[url] ?? { status: 404, text: "" });
    },
    pluginVersion: () => Promise.resolve("0.13.0"),
    ...overrides,
  };
  /** One round of the account data of this session at the clock time `now`. */
  const round = (now: number, options: Record<string, unknown> = ON): Promise<void> =>
    askAccountData({ calls: { ...calls, ...storeCalls(store, log) }, options, now });
  /** The shared account data, as the store holds it now. */
  const stored = async (): Promise<AccountFileData | undefined> => {
    const { value } = await store.get<AccountFileData>(STORE_KEY);
    return value;
  };
  return { log, requests, round, stored, store };
}

describe("the gates (R6.1): no request goes out when a gate fails", () => {
  const gates: [string, Record<string, unknown>, Partial<AccountCalls>][] = [
    ["the statusline is off", { statuslineAccountData: "on" }, {}],
    ["the account data is off", { statusline: "on", statuslineAccountData: "off" }, {}],
    [
      "CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC is set",
      ON,
      {
        environment: () =>
          Promise.resolve({ nonessentialTrafficOff: true, tokenVariableSet: false }),
      },
    ],
    ["there is no handle", ON, { authorize: () => Promise.resolve(null) }],
    [
      "the handle is an API key",
      ON,
      { authorize: () => Promise.resolve({ handle: HANDLE, kind: "api-key" }) },
    ],
    ["authorize rejects", ON, { authorize: () => Promise.reject(new Error("refused")) }],
    [
      "the environment cannot be read",
      ON,
      { environment: () => Promise.reject(new Error("no env")) },
    ],
  ];
  for (const [name, options, overrides] of gates) {
    test(`${name}: no request`, async () => {
      const session = standInSession(overrides);
      await session.round(T0, options);
      expect(session.requests).toEqual([]);
    });
  }

  test("with a switch off, the mod makes no call at all", async () => {
    const session = standInSession();
    await session.round(T0, { statusline: "off", statuslineAccountData: "on" });
    expect(session.log).toEqual([]);
  });

  test("with the option statuslineAccountData off, the mod reads and writes no store value", async () => {
    const session = standInSession();
    await session.round(T0, { statusline: "on", statuslineAccountData: "off" });
    // No call at all: the store calls of the stand-in log their names too.
    expect(session.log).toEqual([]);
  });

  test("with the variable set, the mod does not ask for a handle", async () => {
    const session = standInSession({
      environment: () => Promise.resolve({ nonessentialTrafficOff: true, tokenVariableSet: false }),
    });
    await session.round(T0);
    expect(session.log).toEqual([]);
  });

  test("a session with no login reads and writes no store value (R6.7)", async () => {
    const session = standInSession({
      authorize: () => {
        session.log.push("authorize");
        return Promise.resolve({ handle: HANDLE, kind: "api-key" });
      },
    });
    await session.round(T0);
    // The variables and the handle are read, and nothing after them.
    expect(session.log).toEqual(["environment", "authorize"]);
    expect(await session.stored()).toBeUndefined();
  });

  test("a switch with a value out of its list takes its default: the statusline stays off", () => {
    expect(isAccountDataOn({ statusline: "yes" })).toBe(false);
    expect(isAccountDataOn({ statusline: "on" })).toBe(true);
    expect(isAccountDataOn({ statusline: "on", statuslineAccountData: "off" })).toBe(false);
  });

  test("a variable is set at any value that is not empty, also 0", () => {
    expect(isVariableSet("1")).toBe(true);
    expect(isVariableSet("0")).toBe(true);
    expect(isVariableSet("")).toBe(false);
    expect(isVariableSet()).toBe(false);
  });

  test("a login is a handle of the kind bearer; no handle and an API key are no login", () => {
    expect(isLogin({ handle: HANDLE, kind: "bearer" })).toBe(true);
    expect(isLogin({ handle: HANDLE, kind: "api-key" })).toBe(false);
    expect(isLogin(null)).toBe(false);
  });
});

describe("a session with a token variable (R6.2, DEC-188)", () => {
  const withToken: Partial<AccountCalls> = {
    environment: () =>
      Promise.resolve({ nonessentialTrafficOff: false, tokenVariableSet: true, home: "/h" }),
  };

  test("asks neither address, asks for no handle, and reads and writes no store value, not the claim either", async () => {
    const session = standInSession(withToken);
    await session.round(T0);
    expect(session.requests).toEqual([]);
    // No call at all: the store calls of the stand-in log their names too.
    expect(session.log).toEqual([]);
    expect(await session.stored()).toBeUndefined();
  });

  test("leaves the figures that another session saved as they are", async () => {
    const other = standInSession();
    await other.round(T0);
    const saved = await other.store.get(STORE_KEY);
    const session = standInSession(withToken, other.store);
    // 31 minutes later each address is due again.
    await session.round(T0 + 31 * MINUTE);
    expect(session.requests).toEqual([]);
    expect(await other.store.get(STORE_KEY)).toEqual(saved);
  });

  test("takes no part in the account data, as a session with no login or with the option off", () => {
    const login = { hasLogin: true, tokenVariableSet: false };
    expect(takesPartInAccountData({}, login)).toBe(true);
    expect(takesPartInAccountData({}, { ...login, tokenVariableSet: true })).toBe(false);
    expect(takesPartInAccountData({}, { ...login, hasLogin: false })).toBe(false);
    expect(takesPartInAccountData({ statuslineAccountData: "off" }, login)).toBe(false);
  });
});

describe("the two requests (R6.2)", () => {
  test("each address gets one request with the handle and no client name of Claude Code", async () => {
    const session = standInSession();
    await session.round(T0);
    expect(session.requests.map(({ url }) => url)).toEqual([
      `https://api.anthropic.com/api/oauth/organizations/${ORG}/prepaid/credits`,
      "https://api.anthropic.com/api/oauth/usage",
    ]);
    for (const { init } of session.requests) {
      expect(init).toEqual({
        auth: HANDLE,
        headers: {
          "anthropic-beta": "oauth-2025-04-20",
          "user-agent": "brain-statusline/0.13.0",
        },
        timeoutMs: 15_000,
        redirect: "manual",
      });
      const sent = JSON.stringify(init.headers).toLowerCase();
      expect(sent).not.toMatch(/claude[-_ ]?code|claude-cli|x-app/u);
    }
  });

  test("the organization id comes from .claude.json of the config folder", async () => {
    const session = standInSession();
    await session.round(T0);
    expect(session.log).toContain("read /config/.claude.json");
  });

  test("the store value then holds the figures of both answers, and no id and no handle", async () => {
    const session = standInSession();
    await session.round(T0);
    const data = await session.stored();
    expect(data?.credits.figures).toEqual({ leftUsd: 40, autoReloadUsd: 25 });
    expect(data?.usage.figures?.models).toEqual([
      { modelName: "Fable", percentUsed: 30, resetsAt: RESET_7D },
    ]);
    // The credits answer came first, so the usage figures keep the credits left of that time.
    expect(data?.usage.figures?.creditsLeftUsd).toBe(40);
    const text = JSON.stringify(data);
    expect(text).not.toContain(ORG);
    expect(text).not.toContain(HANDLE);
  });

  test("a second round a minute later sends no request: the rates hold", async () => {
    const session = standInSession();
    await session.round(T0);
    expect(session.requests).toHaveLength(2);
    await session.round(T0 + MINUTE);
    expect(session.requests).toHaveLength(2);
  });

  test("with no organization id, only the usage address gets a request", async () => {
    const session = standInSession({ readText: () => Promise.resolve('{"oauthAccount":{}}') });
    await session.round(T0);
    expect(session.requests.map(({ url }) => url)).toEqual([USAGE_URL]);
  });

  test("with no organization id, the config file is read at most one time in 5 minutes", async () => {
    let reads = 0;
    const session = standInSession({
      readText: () => {
        reads += 1;
        return Promise.resolve('{"oauthAccount":{}}');
      },
    });
    for (let minute = 0; minute < 10; minute += 1) {
      await session.round(T0 + minute * MINUTE);
    }
    expect(reads).toBe(2);
  });

  test("a minute with no address due makes one store read and sends no request", async () => {
    const session = standInSession();
    await session.round(T0);
    session.log.length = 0;
    await session.round(T0 + MINUTE);
    // The variables and the login come before the store: a session that takes no part in the
    // account data reads no store value.
    expect(session.log).toEqual(["environment", "authorize", `store.get ${STORE_KEY}`]);
  });

  test("with no config file, only the usage address gets a request", async () => {
    const session = standInSession({ readText: () => Promise.reject(new Error("ENOENT")) });
    await session.round(T0);
    expect(session.requests.map(({ url }) => url)).toEqual([USAGE_URL]);
  });

  test("a request that rejects fails, a 429 waits, and the round goes on", async () => {
    const session = standInSession({
      fetch: (url) =>
        url === USAGE_URL
          ? Promise.resolve({ status: 429, text: "" })
          : Promise.reject(new Error("refused: the session's credential is withheld")),
    });
    await session.round(T0);
    expect(await session.stored()).toEqual({
      credits: { askedAt: T0 },
      usage: { askedAt: T0, waitUntil: T0 + 60 * MINUTE },
    });
  });

  test("with no plugin version, the client name is still Brain's", async () => {
    const session = standInSession({
      pluginVersion: () => Promise.reject(new Error("no plugin.json")),
    });
    await session.round(T0);
    expect(session.requests[0]?.init.headers["user-agent"]).toBe("brain-statusline");
  });

  test("a version that is not a plain version text is left out of the client name", async () => {
    const session = standInSession({ pluginVersion: () => Promise.resolve("1\r\nx: y") });
    await session.round(T0);
    expect(session.requests[0]?.init.headers["user-agent"]).toBe("brain-statusline");
  });
});

describe("the organization id (R6.2, RES-284)", () => {
  test("the config file is .claude.json in CLAUDE_CONFIG_DIR, else in HOME", () => {
    expect(configFilePath({ configDir: "/c/", home: "/h" })).toBe("/c/.claude.json");
    expect(configFilePath({ home: "/h" })).toBe("/h/.claude.json");
    expect(configFilePath({ configDir: "", home: "/h" })).toBe("/h/.claude.json");
    expect(configFilePath({})).toBeUndefined();
  });

  test("the folder loses each `/` at its end, and no other `/`", () => {
    expect(configFilePath({ configDir: "/c///" })).toBe("/c/.claude.json");
    expect(configFilePath({ configDir: "/a//b" })).toBe("/a//b/.claude.json");
    expect(configFilePath({ configDir: "/" })).toBe("/.claude.json");
  });

  test("a folder with a long run of `/` that is not at its end takes linear time", () => {
    // The pattern of before started again at each `/` of the run: 50 000 took about 1 second.
    const folder = `${"/".repeat(50_000)}x`;
    const start = performance.now();
    expect(configFilePath({ configDir: folder })).toBe(`${folder}/.claude.json`);
    expect(configFilePath({ configDir: `/c${"/".repeat(50_000)}` })).toBe("/c/.claude.json");
    expect(performance.now() - start).toBeLessThan(50);
  });

  test("the id is oauthAccount.organizationUuid", () => {
    const text = JSON.stringify({ oauthAccount: { organizationUuid: ORG } });
    expect(organizationIdOf(text)).toBe(ORG);
  });

  test("an id that is not a UUID is no id, so no other path goes into the address", () => {
    const text = JSON.stringify({ oauthAccount: { organizationUuid: "../../usage?x=1" } });
    expect(organizationIdOf(text)).toBeUndefined();
  });

  test("an absent, unreadable or other file gives no id", () => {
    expect(organizationIdOf()).toBeUndefined();
    expect(organizationIdOf("not json")).toBeUndefined();
    expect(organizationIdOf("{}")).toBeUndefined();
  });
});
