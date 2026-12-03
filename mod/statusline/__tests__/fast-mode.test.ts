import { describe, expect, test } from "bun:test";

import type { AccountFacts } from "../account-facts";
import type { AccountFileData } from "../account-file";
import { accountValueOf } from "../account-pills";
import { accountCanRunFastMode } from "../fast-mode";

// SPEC-010 R15.7, "When the account cannot run fast mode" (DEC-190, agent's choice 54): one plain
// function on the account value, which the account read makes from the account facts (R16.7).
// The account cannot run fast mode when usage credits are off, no usage credits are left, or the
// monthly limit is reached. Where the mod does not know, the account counts as able to run fast
// mode.

// 2026-12-02 12:00 UTC.
const NOW = Date.UTC(2026, 11, 2, 12, 0, 0);
const MINUTE = 60_000;
const OPTIONS = { statusline: "on" };

/** The amounts of an account, in US dollars. */
type Amounts = { readonly left: number; readonly used: number; readonly monthlyLimit?: number };

/** The shared account file with both answers, each `ageMinutes` old. */
function accountData(amounts: Amounts, ageMinutes = 1): AccountFileData {
  const answeredAt = NOW - ageMinutes * MINUTE;
  return {
    usage: {
      answeredAt,
      figures: {
        models: [],
        extraUsage: {
          enabled: true,
          usedUsd: amounts.used,
          ...(amounts.monthlyLimit === undefined ? {} : { monthlyLimitUsd: amounts.monthlyLimit }),
        },
        creditsLeftUsd: amounts.left,
      },
    },
    credits: { answeredAt, figures: { leftUsd: amounts.left } },
  };
}

/** The facts of a session with a login and no token variable: it takes part in the account data. */
function facts(change: Partial<AccountFacts> = {}): AccountFacts {
  return { hasLogin: true, tokenVariableSet: false, ...change };
}

/** The rule on the account value that the account read makes of the facts of a session. */
function canRun(account: AccountFacts, options: Record<string, unknown> = OPTIONS): boolean {
  return accountCanRunFastMode(accountValueOf(account, options), NOW);
}

/** An account that can run fast mode: 40 of its credits are left, 10 of a limit of 50 are used. */
const ABLE: Amounts = { left: 40, used: 10, monthlyLimit: 50 };

describe("accountCanRunFastMode (R15.7, DEC-190)", () => {
  test("the account cannot run fast mode while usage credits are off by the config file", () => {
    const data = accountData(ABLE);

    expect(canRun(facts({ data }))).toBe(true);
    expect(canRun(facts({ data, extraUsageDisabledReason: "org_level_disabled" }))).toBe(false);
  });

  test("the account cannot run fast mode with no usage credits left", () => {
    expect(canRun(facts({ data: accountData({ ...ABLE, left: 0.01 }) }))).toBe(true);
    expect(canRun(facts({ data: accountData({ ...ABLE, left: 0 }) }))).toBe(false);
  });

  test("the account cannot run fast mode when the amount used this month is the monthly limit or more", () => {
    expect(canRun(facts({ data: accountData({ ...ABLE, used: 49.99 }) }))).toBe(true);
    expect(canRun(facts({ data: accountData({ ...ABLE, used: 50 }) }))).toBe(false);
    // An account with no monthly limit has none to reach.
    expect(canRun(facts({ data: accountData({ left: 40, used: 500 }) }))).toBe(true);
  });

  test("with no account data the mod does not know, and the account counts as able to run fast mode", () => {
    const noCredits = accountData({ ...ABLE, left: 0 });
    const off = "org_level_disabled";

    // No shared account file.
    expect(canRun(facts())).toBe(true);
    // Credits figures that are too old: 2 hours (R6.6).
    expect(canRun(facts({ data: accountData({ ...ABLE, left: 0 }, 120) }))).toBe(true);
    // A session that takes no part in the account data (R6.7, DEC-188): a token variable, no
    // login, or the option `statuslineAccountData` `off`. The config file and the shared file
    // can belong to another account then.
    expect(
      canRun(facts({ tokenVariableSet: true, data: noCredits, extraUsageDisabledReason: off })),
    ).toBe(true);
    expect(canRun(facts({ hasLogin: false, data: noCredits }))).toBe(true);
    expect(
      canRun(facts({ data: noCredits, extraUsageDisabledReason: off }), {
        ...OPTIONS,
        statuslineAccountData: "off",
      }),
    ).toBe(true);
  });
});
