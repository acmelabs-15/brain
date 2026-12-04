import { describe, expect, test } from "bun:test";

import { accountDataOf, freshFigures, isAskDue, withAsked, withOutcome } from "../account-file";

// The rules come from SPEC-010 R6.3, R6.5 and R6.6, DEC-156 and DEC-157, not from the code.
// `store.test.ts` has the claim and the rates of 4 sessions on the store.

const empty = { usage: {}, credits: {} };

// Made-up figures in the form of the store value.
const usageA = { sevenDay: { percentUsed: 12 }, models: [] };
const usageB = { sevenDay: { percentUsed: 34 }, models: [] };
const creditsA = { leftUsd: 7 };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const T0 = Date.UTC(2026, 11, 1, 12);

describe("a stored value of another shape counts as empty (R6.5)", () => {
  const cases: [string, unknown][] = [
    ["an absent value", undefined],
    ["null", null],
    ["a text", "not an object"],
    ["a list", [1, 2]],
  ];
  for (const [name, held] of cases) {
    test(`${name} counts as empty`, () => {
      expect(accountDataOf(held)).toEqual(empty);
    });
  }

  test("a time that is not a number counts as absent", () => {
    const held = { usage: { askedAt: "soon", waitUntil: null }, credits: 3 };
    expect(accountDataOf(held)).toEqual(empty);
  });

  test("figures that are not an object count as absent, with their answer time", () => {
    expect(accountDataOf({ usage: { answeredAt: 5, figures: [1] } })).toEqual(empty);
  });

  test("a value with each field stays the same", () => {
    const data = {
      usage: { askedAt: 10, waitUntil: 20, answeredAt: 11, figures: usageA },
      credits: { askedAt: 30 },
    };
    expect(accountDataOf(data)).toEqual(data);
  });

  test("only the times and the figures stay, so no id, token or handle goes back into the store", () => {
    const held = {
      organizationUuid: "00000000-0000-4000-8000-000000000003",
      handle: "opaque",
      usage: { askedAt: 10, token: "secret" },
      credits: {},
    };
    expect(accountDataOf(held)).toEqual({ usage: { askedAt: 10 }, credits: {} });
  });
});

describe("the figures form: the store value keeps only the figures that the pills use (R6.5)", () => {
  const usage = {
    fiveHour: { percentUsed: 41.5, resetsAt: "2026-12-01T17:00:00.000Z" },
    sevenDay: { percentUsed: 12 },
    allModels: { percentUsed: 12, resetsAt: "2026-12-05T10:00:00.000Z" },
    models: [{ modelName: "Fable", percentUsed: 30, resetsAt: "2026-12-05T10:00:00.000Z" }],
    extraUsage: { enabled: true, usedUsd: 12.5, monthlyLimitUsd: 100 },
    creditsLeftUsd: 40,
  };
  const credits = { leftUsd: 40, autoReloadUsd: 25 };

  test("usage figures and credits figures read back the same", () => {
    const data = accountDataOf({
      usage: { answeredAt: 1, figures: usage },
      credits: { answeredAt: 2, figures: credits },
    });
    expect(data.usage.figures).toEqual(usage);
    expect(data.credits.figures).toEqual(credits);
  });

  test("a key that is not a figure goes, so no token, handle or id stays", () => {
    const data = accountDataOf({
      usage: {
        answeredAt: 1,
        figures: { ...usage, organizationUuid: "00000000-0000-4000-8000-000000000003" },
      },
      credits: { answeredAt: 2, figures: { ...credits, handle: "opaque", token: "secret" } },
    });
    expect(data.usage.figures).toEqual(usage);
    expect(data.credits.figures).toEqual(credits);
  });

  test("a limit with no finite percent reads as absent", () => {
    const data = accountDataOf({
      usage: {
        answeredAt: 1,
        figures: {
          fiveHour: { percentUsed: "41" },
          sevenDay: { percentUsed: null },
          models: [{ modelName: "Fable", percentUsed: Number.NaN }],
        },
      },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("a reset time that is not a time reads as absent; the limit stays", () => {
    const data = accountDataOf({
      usage: { answeredAt: 1, figures: { sevenDay: { percentUsed: 5, resetsAt: "soon" } } },
    });
    expect(data.usage.figures).toEqual({ sevenDay: { percentUsed: 5 }, models: [] });
  });

  test("a model limit with no model name and no model id reads as absent", () => {
    const data = accountDataOf({
      usage: { answeredAt: 1, figures: { models: [{ percentUsed: 5 }, { modelId: 7 }] } },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("credits figures with no amount left read as absent, with their answer time", () => {
    const data = accountDataOf({ credits: { answeredAt: 2, figures: { autoReloadUsd: 25 } } });
    expect(data.credits).toEqual({});
  });

  test("extra usage with no switch reads as absent", () => {
    const data = accountDataOf({
      usage: { answeredAt: 1, figures: { models: [], extraUsage: { usedUsd: 3 } } },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("a long text in a model limit reads as absent", () => {
    const data = accountDataOf({
      usage: {
        answeredAt: 1,
        figures: { models: [{ modelName: "x".repeat(500), percentUsed: 5 }] },
      },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });
});

describe("the rates (R6.3, DEC-156)", () => {
  test("an address that no session asked yet is due", () => {
    expect(isAskDue(empty, "usage", T0)).toBe(true);
    expect(isAskDue(empty, "credits", T0)).toBe(true);
  });

  test("the usage address is due again 30 minutes after the last ask, not before", () => {
    const data = withAsked(empty, "usage", T0);
    expect(isAskDue(data, "usage", T0 + 30 * MINUTE - 1)).toBe(false);
    expect(isAskDue(data, "usage", T0 + 30 * MINUTE)).toBe(true);
  });

  test("the credits address is due again 5 minutes after the last ask, not before", () => {
    const data = withAsked(empty, "credits", T0);
    expect(isAskDue(data, "credits", T0 + 5 * MINUTE - 1)).toBe(false);
    expect(isAskDue(data, "credits", T0 + 5 * MINUTE)).toBe(true);
  });

  test("each address has its own time", () => {
    const data = withAsked(empty, "usage", T0);
    expect(isAskDue(data, "credits", T0)).toBe(true);
  });

  test("after a status 429 the address waits 1 hour, the other address does not", () => {
    const data = withOutcome(withAsked(empty, "credits", T0), "credits", { kind: "refused" }, T0);
    expect(isAskDue(data, "credits", T0 + HOUR - 1)).toBe(false);
    expect(isAskDue(data, "credits", T0 + HOUR)).toBe(true);
    expect(isAskDue(data, "usage", T0)).toBe(true);
  });

  test("an ask a little ahead of the clock is real: another session wrote it a moment later", () => {
    const data = withAsked(empty, "usage", T0 + 5);
    expect(isAskDue(data, "usage", T0)).toBe(false);
    expect(isAskDue(data, "usage", T0 + 5 - 30 * MINUTE)).toBe(false);
  });

  test("an ask more than one interval ahead of the clock is not real", () => {
    const data = withAsked(empty, "credits", T0 + 5 * MINUTE + 1);
    expect(isAskDue(data, "credits", T0)).toBe(true);
  });

  test("a wait counts up to 1 hour ahead of the clock, not more", () => {
    expect(isAskDue({ usage: { waitUntil: T0 + HOUR }, credits: {} }, "usage", T0)).toBe(false);
    expect(isAskDue({ usage: { waitUntil: T0 + HOUR + 1 }, credits: {} }, "usage", T0)).toBe(true);
  });

  test("a time ahead of the clock does not stop the asks, so a clock set back cannot block them", () => {
    const ahead = { usage: { askedAt: T0 + 2 * HOUR, waitUntil: T0 + 3 * HOUR }, credits: {} };
    expect(isAskDue(ahead, "usage", T0)).toBe(true);
  });

  test("an answer saves its time and figures beside the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    const answered = withOutcome(asked, "usage", { kind: "answered", figures: usageA }, T0 + 1);
    expect(answered.usage).toEqual({ askedAt: T0, answeredAt: T0 + 1, figures: usageA });
  });

  test("a failed request changes nothing but the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    expect(withOutcome(asked, "usage", { kind: "failed" }, T0 + 1)).toEqual(asked);
  });

  test("an answer time ahead of the clock does not block a new answer", () => {
    const ahead = { usage: { answeredAt: T0 + 1000 * HOUR, figures: usageB }, credits: {} };
    const answered = withOutcome(ahead, "usage", { kind: "answered", figures: usageA }, T0);
    expect(freshFigures(answered, "usage", T0)).toEqual(usageA);
  });
});

describe("the age limits (R6.6, DEC-157)", () => {
  const answered = withOutcome(
    withOutcome(empty, "usage", { kind: "answered", figures: usageA }, T0),
    "credits",
    { kind: "answered", figures: creditsA },
    T0,
  );

  test("saved usage figures show for 9 hours", () => {
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR - 1)).toEqual(usageA);
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR)).toBeUndefined();
  });

  test("saved credits amounts show for 2 hours", () => {
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR - 1)).toEqual(creditsA);
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR)).toBeUndefined();
  });

  test("no answer gives no figures", () => {
    expect(freshFigures(empty, "usage", T0)).toBeUndefined();
  });

  test("an answer a little ahead of the clock is new: another session wrote it a moment later", () => {
    expect(freshFigures(answered, "usage", T0 - 1)).toEqual(usageA);
  });

  test("an answer more than one interval ahead of the clock gives no figures", () => {
    expect(freshFigures(answered, "credits", T0 - 5 * MINUTE - 1)).toBeUndefined();
    expect(freshFigures(answered, "usage", T0 - 30 * MINUTE - 1)).toBeUndefined();
  });

  test("a refusal keeps the saved figures until their age limit", () => {
    const refused = withOutcome(answered, "credits", { kind: "refused" }, T0 + HOUR);
    expect(freshFigures(refused, "credits", T0 + HOUR + 1)).toEqual(creditsA);
  });
});
