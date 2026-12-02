import { describe, expect, test } from "bun:test";
import path from "node:path";

import type { AccountFileData, UsageFigures } from "../account-file";
import { accountPillInputs, extraUsageDisabledReasonOf } from "../account-pills";
import { drawAtSite, newDrawState, noteAccountRound } from "../draw";
import type { DrawCalls, DrawState, SiteProps } from "../draw";
import { parseNameList } from "../icons";
import { statuslineRows } from "../layout";
import { leftPills } from "../pills-left";
import { rightPills } from "../pills-right";
import type { AccountFigures, RateLimit } from "../pills-right";
import { statuslineTree } from "../tree";
import type { TreeElements } from "../tree";

// SPEC-010 R6.4, R6.6 and R6.7 (DEC-157): what the pills get from the account data. The figures
// are made up. The first part tests the plain functions (Testing Strategy, seam 1); the second
// part tests the rows that the draw returns with a stand-in for the mods API (seam 2).

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const RESET_5H = new Date(NOW + 150 * MINUTE).toISOString();
const RESET_7D = new Date(NOW + 3 * 24 * HOUR).toISOString();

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

const fable = { options: {}, hasLogin: true, rateLimits, modelId: "claude-fable-5-2", now: NOW };
const haiku = { ...fable, modelId: "claude-haiku-5-5" };

describe("the pill inputs with no account data (R6.7, DEC-157)", () => {
  test("the progress icon of the model pill gets the seven_day limit of rateLimits", () => {
    expect(
      accountPillInputs({
        options: {},
        hasLogin: true,
        rateLimits,
        modelId: "claude-fable-5-2",
        now: NOW,
      }),
    ).toEqual({ weeklyPercent: 12 });
  });

  test("with no limit at all there is no percent: the robot icon shows", () => {
    expect(accountPillInputs({ options: {}, hasLogin: true, rateLimits: [], now: NOW })).toEqual(
      {},
    );
  });
});

describe("the pill inputs from new account data (R6.4)", () => {
  test("the usage figures, the credits amounts and the weekly limit of the model", () => {
    expect(accountPillInputs({ ...fable, data: fileData() })).toEqual({
      account: {
        fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
        sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
        credits,
      },
      weeklyPercent: 63,
    });
  });

  test("in fast mode rateLimits is empty, and the weekly limit of the model still shows", () => {
    expect(accountPillInputs({ ...fable, rateLimits: [], data: fileData() }).weeklyPercent).toBe(
      63,
    );
  });

  test("a model with no entry gets the seven_day limit of rateLimits, as in the script", () => {
    expect(accountPillInputs({ ...haiku, data: fileData() }).weeklyPercent).toBe(12);
  });

  test("a model with no entry in fast mode gets the weekly limit for all models", () => {
    expect(accountPillInputs({ ...haiku, rateLimits: [], data: fileData() }).weeklyPercent).toBe(
      54,
    );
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
    expect(accountPillInputs({ ...fable, data: off }).account).toEqual({
      fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
      sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
    });
  });
});

describe("old account data (R6.6, DEC-157)", () => {
  test("credits amounts show for 2 hours", () => {
    const shown = accountPillInputs({ ...fable, data: fileData(2 * MINUTE, 2 * HOUR - 1) });
    expect(shown.account?.credits).toEqual(credits);
  });

  test("after 2 hours the credits amounts go, and the usage figures stay", () => {
    expect(accountPillInputs({ ...fable, data: fileData(2 * HOUR, 2 * HOUR) })).toEqual({
      account: {
        fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
        sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
      },
      weeklyPercent: 63,
    });
  });

  test("usage figures show for 9 hours", () => {
    const shown = accountPillInputs({ ...fable, data: fileData(9 * HOUR - 1, 9 * HOUR - 1) });
    expect(shown.weeklyPercent).toBe(63);
    expect(shown.account?.sevenDay).toEqual({ percentUsed: 55, resetsAt: RESET_7D });
  });

  test("after 9 hours the pills act as with no account data", () => {
    expect(accountPillInputs({ ...fable, data: fileData(9 * HOUR, 9 * HOUR) })).toEqual({
      weeklyPercent: 12,
    });
    expect(
      accountPillInputs({ ...fable, rateLimits: [], data: fileData(9 * HOUR, 9 * HOUR) }),
    ).toEqual({});
  });
});

describe("saved account data that the session does not show (DEC-157)", () => {
  test("with the option statuslineAccountData off the pills act as with no account data", () => {
    const options = { statuslineAccountData: "off" };
    expect(accountPillInputs({ ...fable, options, data: fileData() })).toEqual({
      weeklyPercent: 12,
    });
  });

  test("a person with no login gets no account data of another session", () => {
    expect(accountPillInputs({ ...fable, hasLogin: false, data: fileData() })).toEqual({
      weeklyPercent: 12,
    });
  });
});

describe("cachedExtraUsageDisabledReason of the config file of Claude Code (R2.6)", () => {
  test("a text says why extra usage is off", () => {
    const config = JSON.stringify({ cachedExtraUsageDisabledReason: "org_level_disabled" });
    expect(extraUsageDisabledReasonOf(config)).toBe("org_level_disabled");
  });

  test("null says that extra usage is not off", () => {
    expect(extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":null}')).toBeNull();
  });

  test("the key is absent in a config file without it, and in one that is not readable", () => {
    expect(extraUsageDisabledReasonOf('{"oauthAccount":{}}')).toBeUndefined();
    expect(extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":')).toBeUndefined();
    expect(extraUsageDisabledReasonOf("[]")).toBeUndefined();
    expect(extraUsageDisabledReasonOf()).toBeUndefined();
  });

  test("a value that is not a text counts as an absent key", () => {
    expect(extraUsageDisabledReasonOf('{"cachedExtraUsageDisabledReason":7}')).toBeUndefined();
  });

  test("a key of that name deeper in the file does not count", () => {
    const config = JSON.stringify({ projects: { cachedExtraUsageDisabledReason: "x" } });
    expect(extraUsageDisabledReasonOf(config)).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------------------------
// Seam 2: the draw at the `StatusLine` site, with a stand-in for the mods API. Each case of the
// table of DEC-157 gives its look: the tree of the pills for the literal inputs of the case.

const namesText = await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text();
const names = parseNameList(namesText);

type Node = { readonly type: string; readonly props: Record<string, unknown> };

const elements: TreeElements<Node> = {
  Box: (props) => ({ type: "Box", props }),
  Text: (props) => ({ type: "Text", props }),
};

/** What `next(e)` gives: the engine's own draw of the site. */
const ENGINE: Node = { type: "engine", props: {} };
const ON = { statusline: "on" } as const;
const PROPS: SiteProps = { text: null, isManaged: false, maxRows: 5, columns: 300 };
const DIRECTORY = "/work/sample-project";
const CONTEXT = { tokens: 120_000, window: 1_000_000, percent: 12 };

/** The facts of a session that the cases change. */
type Session = {
  /** `$.session.authorize()` gives a handle of the kind `bearer`. */
  readonly hasLogin: boolean;
  readonly fast: boolean;
  readonly rateLimits: readonly RateLimit[];
  /** The text of `.claude.json`. */
  readonly config: string;
  /** The shared account file; absent with no file. */
  readonly data?: AccountFileData;
};

/** A session with a login, not in fast mode, with no account data. */
const session: Session = { hasLogin: true, fast: false, rateLimits, config: "{}" };
/** A session in fast mode: Claude Code gives no limits. */
const fastSession: Session = { ...session, fast: true, rateLimits: [] };

type StandIn = DrawCalls & { readonly asked: string[]; time: number; facts: Session };

/** A stand-in for each mods API call of the draw, outside a git repo. */
function standIn(facts: Session, change: Partial<DrawCalls> = {}): StandIn {
  const asked: string[] = [];
  const calls: StandIn = {
    asked,
    time: NOW,
    facts,
    statusLineSetting: () => Promise.resolve(null),
    isScreenReader: () => Promise.resolve(false),
    version: () => Promise.resolve("2.1.334"),
    cwd: () => Promise.resolve(DIRECTORY),
    model: () => Promise.resolve("claude-fable-5-2"),
    usage: () => Promise.resolve({ context: CONTEXT, rateLimits: calls.facts.rateLimits }),
    modelLabel: () => Promise.resolve("Fable 5.2"),
    fastMode: () => Promise.resolve(calls.facts.fast),
    savedSettings: () => Promise.resolve({}),
    nameListText: () => Promise.resolve(namesText),
    fontRecordText: () => Promise.reject(new Error("no font record")),
    detect: () => Promise.resolve(null),
    kind: (file) => Promise.reject(new Error(`no path ${file}`)),
    exists: () => Promise.resolve(false),
    read: (file) => Promise.reject(new Error(`no file ${file}`)),
    run: () => Promise.reject(new Error("no git in the stand-in")),
    now: () => Promise.resolve(calls.time),
    log: (text) => {
      asked.push(`log ${text}`);
    },
    hasLogin: () => {
      asked.push("session.authorize");
      return Promise.resolve(calls.facts.hasLogin);
    },
    configText: () => {
      asked.push("fs.read .claude.json");
      return Promise.resolve(calls.facts.config);
    },
    accountData: () => {
      asked.push("account file");
      return Promise.resolve(calls.facts.data);
    },
    ...change,
  };
  return calls;
}

function draw(
  calls: DrawCalls,
  options: Record<string, unknown> = ON,
  state: DrawState = newDrawState(),
): Promise<Node> {
  return drawAtSite({
    state,
    calls,
    options,
    props: PROPS,
    elements,
    pass: () => Promise.resolve(ENGINE),
  });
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
      effort: {},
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
  const rows = statuslineRows({ left, right, columns: PROPS.columns, maxRows: PROPS.maxRows });
  return statuslineTree(rows, elements);
}

/** The text of a tree: each `Text` in the order of the screen. */
function textOf(node: Node): string {
  const { children } = node.props;
  if (typeof children === "string") {
    return children;
  }
  return Array.isArray(children) ? children.map((child: Node) => textOf(child)).join("") : "";
}

/** The usage figures of the made-up shared file, as the usage pills get them. */
const accountUsage: AccountFigures = {
  fiveHour: { percentUsed: 31, resetsAt: RESET_5H },
  sevenDay: { percentUsed: 55, resetsAt: RESET_7D },
};

describe("no account data: each pill acts as the script (DEC-157, point 1)", () => {
  test("the model pill shows the 7-day limit of Claude Code, the usage pills its data, and the usage credits pill has no amounts", async () => {
    const tree = await draw(standIn(session));
    expect(tree).toEqual(treeOf({ weeklyPercent: 12 }));
    const text = textOf(tree);
    expect(text).toContain("5h");
    expect(text).toContain("42%");
    expect(text).toContain("7d");
    expect(text).toContain("credits");
    expect(text).not.toContain("$");
  });

  test("fast mode: the robot icon shows, and no usage pill", async () => {
    const tree = await draw(standIn(fastSession));
    expect(tree).toEqual(treeOf({ fast: true, rateLimits: [] }));
    const text = textOf(tree);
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

  test("no pill shows a mark for missing data: an absent key of the config file changes nothing", async () => {
    const withKey = standIn({ ...session, config: '{"cachedExtraUsageDisabledReason":null}' });
    expect(await draw(withKey)).toEqual(await draw(standIn(session)));
  });
});

describe("a person with no login (DEC-157, point 2)", () => {
  /** An API key: Claude Code gives no limits, and `authorize` gives no handle of the kind bearer. */
  const apiKey: Session = { ...session, hasLogin: false, rateLimits: [] };

  test("gets no usage credits pill, and the robot icon", async () => {
    const tree = await draw(standIn(apiKey));
    expect(tree).toEqual(treeOf({ hasLogin: false, rateLimits: [] }));
    expect(textOf(tree)).not.toContain("credits");
  });

  test("gets no account data that another session of the config folder saved", async () => {
    const calls = standIn({ ...apiKey, data: fileData() });
    expect(await draw(calls)).toEqual(treeOf({ hasLogin: false, rateLimits: [] }));
    expect(calls.asked).toEqual(["session.authorize"]);
  });
});

describe("the account data in the pills (R2, R6.4)", () => {
  test("the weekly limit of the model on the progress icon, and the credits amounts", async () => {
    const tree = await draw(standIn({ ...session, data: fileData() }));
    expect(tree).toEqual(treeOf({ weeklyPercent: 63, account: { ...accountUsage, credits } }));
    const text = textOf(tree);
    expect(text).toContain("$30/$100");
    expect(text).toContain("total $170");
    expect(text).toContain("reloads $50");
    // Not in fast mode: the usage pills show the data of Claude Code.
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
  test("after 2 hours the usage credits pill loses its amounts, and the usage figures stay", async () => {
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

  test("data that gets old between two reads goes at the next draw", async () => {
    const calls = standIn({ ...fastSession, data: fileData(9 * HOUR - 2000, 9 * HOUR - 2000) });
    const state = newDrawState();
    expect(textOf(await draw(calls, ON, state))).toContain("31%");
    calls.time += 2000;
    expect(await draw(calls, ON, state)).toEqual(treeOf({ fast: true, rateLimits: [] }));
  });
});

describe("the option statuslineAccountData off (R6.1, DEC-157)", () => {
  test("the pills act as with no account data, and the mod does not read the shared file", async () => {
    const options = { ...ON, statuslineAccountData: "off" };
    const calls = standIn({ ...session, data: fileData() });
    expect(await draw(calls, options)).toEqual(treeOf({ weeklyPercent: 12, options }));
    expect(calls.asked).toEqual(["session.authorize", "fs.read .claude.json"]);
  });
});

describe("the reads of the account facts", () => {
  test("they are read at the first draw and again after one minute, not at each draw", async () => {
    const calls = standIn({ ...session, data: fileData() });
    const state = newDrawState();
    await draw(calls, ON, state);
    calls.time += 59_000;
    await draw(calls, ON, state);
    expect(calls.asked).toEqual(["session.authorize", "fs.read .claude.json", "account file"]);
    calls.time += 1000;
    await draw(calls, ON, state);
    expect(calls.asked.filter((name) => name === "account file")).toHaveLength(2);
  });

  test("the read after a minute runs beside the draw: the draw takes the last answer", async () => {
    const calls = standIn(session);
    const state = newDrawState();
    await draw(calls, ON, state);
    calls.facts = { ...session, data: fileData() };
    calls.time += 60_000;
    expect(textOf(await draw(calls, ON, state))).not.toContain("$30/$100");
    // The read beside the draw ends before the next tick, a second later.
    await Bun.sleep(1);
    calls.time += 1000;
    expect(textOf(await draw(calls, ON, state))).toContain("$30/$100");
  });

  test("after a round of the account data the next draw reads the shared file again", async () => {
    const calls = standIn(session);
    const state = newDrawState();
    await draw(calls, ON, state);
    calls.facts = { ...session, data: fileData() };
    noteAccountRound(state);
    calls.time += 1000;
    await draw(calls, ON, state);
    await Bun.sleep(1);
    calls.time += 1000;
    expect(textOf(await draw(calls, ON, state))).toContain("$30/$100");
    expect(calls.asked.filter((name) => name === "account file")).toHaveLength(2);
  });

  test("a round before the first draw changes nothing", () => {
    const state = newDrawState();
    noteAccountRound(state);
    expect(state).toEqual(newDrawState());
  });

  test("with the usage credits pill off the mod does not read the config file", async () => {
    const calls = standIn({ ...session, data: fileData() });
    await draw(calls, { ...ON, statuslineUsageCredits: "off" });
    expect(calls.asked).toEqual(["session.authorize", "account file"]);
  });

  test("a gate of R1.2 that fails starts no read", async () => {
    const calls = standIn(session, { isScreenReader: () => Promise.resolve(true) });
    expect(await draw(calls)).toBe(ENGINE);
    expect(calls.asked).toEqual([]);
  });

  test("a failed authorize counts as no login", async () => {
    const calls = standIn(
      { ...session, data: fileData() },
      { hasLogin: () => Promise.reject(new Error("no host")) },
    );
    expect(await draw(calls)).toEqual(treeOf({ hasLogin: false, weeklyPercent: 12 }));
  });

  test("a config file that cannot be read counts as an absent key, and a shared file that cannot be read as no account data", async () => {
    const calls = standIn(session, {
      configText: () => Promise.reject(new Error("no file")),
      accountData: () => Promise.reject(new Error("no file")),
    });
    expect(await draw(calls)).toEqual(treeOf({ weeklyPercent: 12 }));
  });
});
