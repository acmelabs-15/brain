import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import type { StandInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import type { AccountFacts } from "../account-facts";
import type { AccountFileData, UsageFigures } from "../account-file";
import { accountPillInputs, accountValueOf } from "../account-pills";
import { newDrawState } from "../draw";
import type { DrawState, SiteProps } from "../draw";
import { statuslineRows } from "../layout";
import { leftPills } from "../pills-left";
import { rightPills } from "../pills-right";
import type { AccountFigures, RateLimit } from "../pills-right";
import { startValues } from "../session-read";
import { statuslineTree } from "../tree";
import {
  ACCOUNT_CALLS,
  CONTEXT,
  NOW,
  ON,
  PROPS,
  RESET_5H,
  RESET_7D,
  readAndDraw as drawAt,
  draw as drawOnly,
  elements,
  names,
  readValues,
  standIn as sharedStandIn,
  textOf,
} from "./draw-stand-in";
import type { Node, SessionFacts, StandIn, StandInCalls } from "./draw-stand-in";

// SPEC-010 R6.4, R6.6 and R6.7 (DEC-157): what the pills get from the account data. The figures
// are made up. The first part tests the plain functions (Testing Strategy, seam 1); the second
// part tests the rows that the draw returns with a stand-in for the mods API (seam 2).

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The `rateLimits` of a session that is not in fast mode. */
const rateLimits = [
  { kind: "five_hour", percentUsed: 42, resetsAt: RESET_5H },
  { kind: "seven_day", percentUsed: 12, resetsAt: RESET_7D },
];

/** The usage figures of the shared account file: the model family Fable has its own weekly limit. */
const usage: UsageFigures = {
  fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
  sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
  allModels: { percentUsed: 54, resetsAt: RESET_7D },
  models: [{ percentUsed: 63, resetsAt: RESET_7D, modelName: "Fable" }],
  extraUsage: { enabled: true, usedUsd: 30, monthlyLimitUsd: 100 },
  creditsLeftUsd: 170,
};

/** The shared account file with answers of the two addresses at the given ages. */
function fileData(usageAge = 2 * MINUTE, creditsAge = 2 * MINUTE): AccountFileData {
  return {
    usage: { answeredAt: NOW - usageAge, figures: usage },
    credits: { answeredAt: NOW - creditsAge, figures: { leftUsd: 170, autoReloadUsd: 50 } },
  };
}

/** The credits amounts that the made-up file gives: $30 used of $200, a limit and a reload. */
const credits = { usedUsd: 30, totalUsd: 200, monthlyLimitUsd: 100, autoReloadUsd: 50 };

/**
 * The account facts of a person with a login and no token variable, with the data of the shared
 * file when given.
 */
function login(data?: AccountFileData): AccountFacts {
  return { hasLogin: true, tokenVariableSet: false, ...(data === undefined ? {} : { data }) };
}

/** The facts of one draw that decide what the pills get from the account data. */
type PillFacts = {
  readonly facts: AccountFacts;
  readonly options: Record<string, unknown>;
  readonly rateLimits: readonly RateLimit[];
  readonly modelId?: string;
  readonly now: number;
};

/**
 * What the pills get for the facts of a session: the account read makes the account value, and
 * the draw reads it with the usage limits of the session and the clock.
 */
function pillInputs(input: PillFacts) {
  const account = accountValueOf(input.facts, input.options, input.modelId);
  return accountPillInputs({ account, rateLimits: input.rateLimits, now: input.now });
}

const fable = { facts: login(), options: {}, rateLimits, modelId: "claude-fable-5-2", now: NOW };
const haiku = { ...fable, modelId: "claude-haiku-5-5" };

describe("the account value of the account facts (R16.7)", () => {
  test("holds the figures that the pills draw, each with the time of its answer", () => {
    expect(accountValueOf(login(fileData()), {}, "claude-fable-5-2")).toEqual({
      creditsPillShows: true,
      creditsOff: false,
      usage: {
        answeredAt: NOW - 2 * MINUTE,
        fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
        sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
        modelWeeklyPercent: 63,
        allModelsWeeklyPercent: 54,
      },
      credits: {
        answeredAt: NOW - 2 * MINUTE,
        leftUsd: 170,
        autoReloadUsd: 50,
        usedUsd: 30,
        monthlyLimitUsd: 100,
      },
    });
  });

  test("a session with a token variable, with no login or with statuslineAccountData off has the value of no account data (R6.7)", () => {
    const facts = login(fileData());

    expect(accountValueOf({ ...facts, tokenVariableSet: true }, {})).toEqual({
      creditsPillShows: true,
      creditsOff: false,
    });
    expect(accountValueOf({ ...facts, hasLogin: false }, {})).toEqual({
      creditsPillShows: false,
      creditsOff: false,
    });
    expect(accountValueOf(facts, { statuslineAccountData: "off" })).toEqual({
      creditsPillShows: true,
      creditsOff: false,
    });
  });
});

describe("the pill inputs with no account data (R6.7, DEC-157)", () => {
  test("the progress icon of the model pill gets the 7-day limit that Claude Code gives", () => {
    expect(pillInputs(fable)).toEqual({ weeklyPercent: 12 });
  });

  test("with no limit at all there is no percent: the robot icon shows", () => {
    expect(pillInputs({ facts: login(), options: {}, rateLimits: [], now: NOW })).toEqual({});
  });
});

describe("the pill inputs from new account data (R6.4)", () => {
  test("the usage figures, the credits amounts and the weekly limit of the model", () => {
    expect(pillInputs({ ...fable, facts: login(fileData()) })).toEqual({
      account: {
        fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
        sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
        credits,
      },
      weeklyPercent: 63,
    });
  });

  test("in fast mode rateLimits is empty, and the weekly limit of the model still shows", () => {
    expect(pillInputs({ ...fable, rateLimits: [], facts: login(fileData()) }).weeklyPercent).toBe(
      63,
    );
  });

  test("a model with no entry gets the 7-day limit that Claude Code gives, as in the script", () => {
    expect(pillInputs({ ...haiku, facts: login(fileData()) }).weeklyPercent).toBe(12);
  });

  test("a model with no entry in fast mode gets the weekly limit for all models", () => {
    expect(pillInputs({ ...haiku, rateLimits: [], facts: login(fileData()) }).weeklyPercent).toBe(
      54,
    );
  });

  test("with no entry for all models, that model gets the 7-day limit of the account data", () => {
    const data = fileData();
    const { allModels: _, ...noAll } = usage;
    const part: AccountFileData = { ...data, usage: { ...data.usage, figures: noAll } };
    expect(pillInputs({ ...haiku, rateLimits: [], facts: login(part) }).weeklyPercent).toBe(55);
  });

  test("with usage credits off in the usage answer there are no credits amounts", () => {
    const data = fileData();
    const off: AccountFileData = {
      ...data,
      usage: {
        ...data.usage,
        figures: { ...usage, extraUsage: { enabled: false, usedUsd: 0 } },
      },
    };
    expect(pillInputs({ ...fable, facts: login(off) }).account).toEqual({
      fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
      sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
    });
  });
});

describe("old account data (R6.6, DEC-157)", () => {
  test("credits amounts show for 2 hours", () => {
    const shown = pillInputs({ ...fable, facts: login(fileData(2 * MINUTE, 2 * HOUR - 1)) });
    expect(shown.account?.credits).toEqual(credits);
  });

  test("after 2 hours the credits amounts go, and the usage figures stay", () => {
    expect(pillInputs({ ...fable, facts: login(fileData(2 * HOUR, 2 * HOUR)) })).toEqual({
      account: {
        fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
        sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
      },
      weeklyPercent: 63,
    });
  });

  test("usage figures show for 9 hours", () => {
    const shown = pillInputs({
      ...fable,
      facts: login(fileData(9 * HOUR - 1, 9 * HOUR - 1)),
    });
    expect(shown.weeklyPercent).toBe(63);
    expect(shown.account?.sevenDay).toEqual({ percentUsed: 55, resetsAt: RESET_7D });
  });

  test("after 9 hours the pills act as with no account data", () => {
    expect(pillInputs({ ...fable, facts: login(fileData(9 * HOUR, 9 * HOUR)) })).toEqual({
      weeklyPercent: 12,
    });
    expect(
      pillInputs({ ...fable, rateLimits: [], facts: login(fileData(9 * HOUR, 9 * HOUR)) }),
    ).toEqual({});
  });
});

describe("saved account data that the session does not show (DEC-157)", () => {
  test("with the option statuslineAccountData off the pills act as with no account data", () => {
    const options = { statuslineAccountData: "off" };
    expect(pillInputs({ ...fable, options, facts: login(fileData()) })).toEqual({
      weeklyPercent: 12,
    });
  });

  test("a person with no login gets no account data of another session", () => {
    const facts = { ...login(fileData()), hasLogin: false };
    expect(pillInputs({ ...fable, facts })).toEqual({ weeklyPercent: 12 });
  });

  test("a session with a token variable gets no account data of the stored login (DEC-188)", () => {
    const facts = { ...login(fileData()), tokenVariableSet: true };
    expect(pillInputs({ ...fable, facts })).toEqual({ weeklyPercent: 12 });
    expect(pillInputs({ ...fable, rateLimits: [], facts })).toEqual({});
  });
});

// ---------------------------------------------------------------------------------------------
// Seam 2: the draw at the `StatusLine` site, with the stand-in of `draw-stand-in.ts` for the mods
// API. Each case of the table of DEC-157 gives its look: the tree of the pills for the literal
// inputs of the case.

/** A terminal that is wide enough for each pill in its full form. */
const WIDE: SiteProps = { ...PROPS, columns: 300 };
const DIRECTORY = "/work/sample-project";

/** A session with a login and no token variable, not in fast mode, with no account data. */
const session: SessionFacts = {
  hasLogin: true,
  tokenVariableSet: false,
  fast: false,
  rateLimits,
  config: "{}",
};
/** A session in fast mode: Claude Code gives no limits. */
const fastSession: SessionFacts = { ...session, fast: true, rateLimits: [] };

/**
 * The stand-in of the draw for the facts of a session, outside a git repo and with no saved
 * effort level: the tree of a case then has only the parts that the case names.
 */
function standIn(
  facts: SessionFacts,
  change: Partial<StandInCalls> = {},
  host?: StandInHost<unknown>,
): StandIn {
  return sharedStandIn(
    {
      cwd: () => Promise.resolve(DIRECTORY),
      detect: () => Promise.resolve(null),
      savedSettings: () => Promise.resolve({}),
      ...change,
    },
    facts,
    host,
  );
}

/** The reads of a session, then one draw in the wide terminal. */
function draw(
  calls: StandInCalls,
  options: Record<string, unknown> = ON,
  state: DrawState = newDrawState(),
): Promise<Node> {
  return drawAt(calls, options, WIDE, state);
}

/** The calls of the account facts that ran, in their order. */
function accountCallsOf(calls: StandIn): string[] {
  return calls.asked.filter((name) => ACCOUNT_CALLS.includes(name));
}

/** What the pills of a case get, as literals. */
type Look = {
  /** The share on the progress icon of the model pill; absent: the robot icon. */
  readonly weeklyPercent?: number;
  readonly account?: AccountFigures;
  readonly hasLogin?: boolean;
  readonly extraUsageDisabledReason?: string;
  readonly fast?: boolean;
  readonly rateLimits?: readonly RateLimit[];
  readonly options?: Record<string, unknown>;
};

/** The tree of the pills for the literal inputs of a look. */
function treeOf(look: Look): Node {
  const options = look.options ?? ON;
  const left = leftPills({
    directory: DIRECTORY,
    model: {
      id: "claude-fable-5-2",
      name: "Fable 5.2",
      // With no note and no saved effort level the model pill shows `medium` (R2.3).
      effort: "medium",
      fast: look.fast ?? false,
      ...(look.weeklyPercent === undefined ? {} : { weeklyPercent: look.weeklyPercent }),
    },
    options,
    names,
  });
  const right = rightPills({
    context: CONTEXT,
    rateLimits: look.rateLimits ?? rateLimits,
    ...(look.account === undefined ? {} : { account: look.account }),
    ...(look.extraUsageDisabledReason === undefined
      ? {}
      : { extraUsageDisabledReason: look.extraUsageDisabledReason }),
    hasLogin: look.hasLogin ?? true,
    now: NOW,
    options,
    names,
  });
  const rows = statuslineRows({ left, right, columns: WIDE.columns, maxRows: WIDE.maxRows });
  return statuslineTree(rows, elements);
}

/** The usage figures of the made-up shared file, as the usage pills get them. */
const accountUsage: AccountFigures = {
  fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
  sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
};

describe("no account data: each pill acts as the script (DEC-157, point 1)", () => {
  test("the progress icon of the model pill shows the 7-day limit that Claude Code gives", async () => {
    expect(await draw(standIn(session))).toEqual(treeOf({ weeklyPercent: 12 }));
  });

  test("the usage pills show the data of Claude Code", async () => {
    const text = textOf(await draw(standIn(session)));
    expect(text).toContain("5h");
    expect(text).toContain("42%");
    expect(text).toContain("7d");
  });

  test("the usage credits pill shows its label with no amounts", async () => {
    const text = textOf(await draw(standIn(session)));
    expect(text).toContain("credits");
    expect(text).not.toContain("$");
  });

  test("fast mode: Claude Code gives no limit, so the robot icon shows", async () => {
    expect(await draw(standIn(fastSession))).toEqual(treeOf({ fast: true, rateLimits: [] }));
  });

  test("fast mode: no usage pill shows", async () => {
    const text = textOf(await draw(standIn(fastSession)));
    expect(text).not.toContain("5h");
    expect(text).not.toContain("7d");
    expect(text).toContain("credits");
  });

  test("the config file of Claude Code says that usage credits are off: no usage credits pill", async () => {
    const config = JSON.stringify({ cachedExtraUsageDisabledReason: "org_level_disabled" });
    const tree = await draw(standIn({ ...session, config }));
    expect(tree).toEqual(
      treeOf({ weeklyPercent: 12, extraUsageDisabledReason: "org_level_disabled" }),
    );
    expect(textOf(tree)).not.toContain("credits");
  });

  test("a key of the config file with the value null shows the usage credits pill", async () => {
    const withKey = standIn({ ...session, config: '{"cachedExtraUsageDisabledReason":null}' });
    expect(await draw(withKey)).toEqual(treeOf({ weeklyPercent: 12 }));
  });
});

describe("a person with no login (DEC-157, point 2)", () => {
  /** An API key: Claude Code gives no limits, and `authorize` gives no handle of the kind bearer. */
  const apiKey: SessionFacts = { ...session, hasLogin: false, rateLimits: [] };

  test("gets no usage credits pill", async () => {
    const tree = await draw(standIn(apiKey));
    expect(tree).toEqual(treeOf({ hasLogin: false, rateLimits: [] }));
    expect(textOf(tree)).not.toContain("credits");
  });

  test("gets no account data that another session of the config folder saved", async () => {
    const calls = standIn({ ...apiKey, data: fileData() });
    expect(await draw(calls)).toEqual(treeOf({ hasLogin: false, rateLimits: [] }));
  });
});

describe("a session with a token variable (R6.2, R6.7, DEC-188)", () => {
  /** A token variable is set, and the shared file has new figures of the stored login. */
  const withToken: SessionFacts = { ...session, tokenVariableSet: true, data: fileData() };

  test("shows no account data, also while the shared file holds new figures", async () => {
    expect(await draw(standIn(withToken))).toEqual(treeOf({ weeklyPercent: 12 }));
  });

  test("the usage credits pill shows its label with no amounts, as for a person with a login", async () => {
    const text = textOf(await draw(standIn(withToken)));
    expect(text).toContain("credits");
    expect(text).not.toContain("$");
  });

  test("fast mode: no usage pill shows, and the robot icon shows", async () => {
    const calls = standIn({ ...withToken, fast: true, rateLimits: [] });
    const tree = await draw(calls);
    expect(tree).toEqual(treeOf({ fast: true, rateLimits: [] }));
    expect(textOf(tree)).not.toContain("5h");
  });

  test("reads no shared file", async () => {
    const calls = standIn(withToken);
    await draw(calls);
    expect(accountCallsOf(calls)).toEqual([
      "env.get token variables",
      "session.authorize",
      "fs.read .claude.json",
    ]);
  });
});

describe("the account data in the pills (R2, R6.4)", () => {
  test("the progress icon of the model pill shows the weekly limit of the model", async () => {
    const tree = await draw(standIn({ ...session, data: fileData() }));
    expect(tree).toEqual(treeOf({ weeklyPercent: 63, account: { ...accountUsage, credits } }));
  });

  test("the usage credits pill shows the credits amounts", async () => {
    const text = textOf(await draw(standIn({ ...session, data: fileData() })));
    expect(text).toContain("$30/$100");
    expect(text).toContain("total $170");
    expect(text).toContain("reloads $50");
  });

  test("outside fast mode the usage pills keep the data of Claude Code", async () => {
    const text = textOf(await draw(standIn({ ...session, data: fileData() })));
    expect(text).toContain("42%");
    expect(text).not.toContain("31%");
  });

  test("fast mode: the usage pills take the usage figures of the account data", async () => {
    const tree = await draw(standIn({ ...fastSession, data: fileData() }));
    expect(tree).toEqual(
      treeOf({
        fast: true,
        rateLimits: [],
        weeklyPercent: 63,
        account: { ...accountUsage, credits },
      }),
    );
    const text = textOf(tree);
    expect(text).toContain("5h");
    expect(text).toContain("31%");
    expect(text).toContain("55%");
  });
});

describe("old account data (DEC-157, point 4)", () => {
  test("after 2 hours only the usage credits pill loses its amounts", async () => {
    const tree = await draw(standIn({ ...fastSession, data: fileData(3 * HOUR, 3 * HOUR) }));
    expect(tree).toEqual(
      treeOf({ fast: true, rateLimits: [], weeklyPercent: 63, account: accountUsage }),
    );
    const text = textOf(tree);
    expect(text).toContain("credits");
    expect(text).not.toContain("$");
    expect(text).toContain("31%");
  });

  test("after 9 hours the pills act as with no account data", async () => {
    const old = fileData(10 * HOUR, 10 * HOUR);
    expect(await draw(standIn({ ...fastSession, data: old }))).toEqual(
      treeOf({ fast: true, rateLimits: [] }),
    );
    expect(await draw(standIn({ ...session, data: old }))).toEqual(treeOf({ weeklyPercent: 12 }));
  });

  test("data that gets old between two reads goes at the next draw, with no read", async () => {
    const calls = standIn({ ...fastSession, data: fileData(9 * HOUR - 2000, 9 * HOUR - 2000) });
    const state = newDrawState();
    expect(textOf(await draw(calls, ON, state))).toContain("31%");
    calls.time += 2000;
    // The draw works the age out from the time of the answer in the account value (R6.6).
    expect(await drawOnly(calls, ON, WIDE, state)).toEqual(treeOf({ fast: true, rateLimits: [] }));
  });
});

describe("the option statuslineAccountData off (R6.1, DEC-157)", () => {
  test("the pills act as with no account data", async () => {
    const options = { ...ON, statuslineAccountData: "off" };
    const calls = standIn({ ...session, data: fileData() });
    expect(await draw(calls, options)).toEqual(treeOf({ weeklyPercent: 12, options }));
  });
});

// `account-facts.test.ts` has the rules of the account read; these cases are the draw's part.
describe("the account value at the site (R16.1, R16.7)", () => {
  test("a draw makes no call for the account: it reads the account value", async () => {
    const calls = standIn({ ...session, data: fileData() });
    const state = newDrawState();
    await readValues(calls, state);
    const callsOfTheReads = calls.asked.length;

    const first = await drawOnly(calls, ON, WIDE, state);
    calls.time += 61_000;
    await drawOnly(calls, ON, WIDE, state);

    expect(first).toEqual(treeOf({ weeklyPercent: 63, account: { ...accountUsage, credits } }));
    expect(accountCallsOf(calls)).toHaveLength(4);
    const askedInTheDraws = calls.asked.slice(callsOfTheReads);
    expect(askedInTheDraws.filter((name) => ACCOUNT_CALLS.includes(name))).toEqual([]);
  });

  test("an account read with a new answer of the shared file draws the site again", async () => {
    const host = standInHost({ memory: newDrawState });
    const calls = standIn(session, {}, host);
    const site = host.site(() => drawOnly(calls, ON, WIDE, host.memory));
    await readValues(calls, host.memory);
    await site.draw();

    // A round of the account data of this session ends: it starts the account read.
    calls.facts = { ...session, data: fileData() };
    await readAccount(host.memory, calls, ON);
    await host.settle();

    expect(site.trees.map((tree) => textOf(tree).includes("$30/$100"))).toEqual([false, true]);
  });

  test("a new session shows the figures of the store at once, inside the age limits of R6.6 (R16.6)", async () => {
    // An earlier session of the config folder saved the answers: usage 1 hour ago, credits 3
    // hours ago.
    const earlier = standInHost();
    await earlier.store.set("statuslineAccount", fileData(HOUR, 3 * HOUR));
    const host = standInHost({ memory: newDrawState, store: earlier.store });
    const calls = standIn(fastSession, {}, host);

    // `session.start` of the new session: no round of the account data ran in it.
    await startValues(host.memory, calls, ON);
    const tree = await drawOnly(calls, ON, WIDE, host.memory);

    // The usage figures are younger than 9 hours and show. The credits amounts are older than 2
    // hours and do not show.
    expect(tree).toEqual(
      treeOf({ fast: true, rateLimits: [], weeklyPercent: 63, account: accountUsage }),
    );
  });

  test("a failed authorize draws the pills of a person with no login", async () => {
    const calls = standIn(
      { ...session, data: fileData() },
      { hasLogin: () => Promise.reject(new Error("no host")) },
    );
    expect(await draw(calls)).toEqual(treeOf({ hasLogin: false, weeklyPercent: 12 }));
  });
});
