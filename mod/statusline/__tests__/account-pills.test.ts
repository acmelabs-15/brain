import { describe, expect, test } from "bun:test";

import type { AccountFileData, UsageFigures } from "../account-file";
import { accountPillInputs, extraUsageDisabledReasonOf } from "../account-pills";

// SPEC-010 R6.4, R6.6 and R6.7 (DEC-157): what the pills get from the account data. The figures
// are made up.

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
