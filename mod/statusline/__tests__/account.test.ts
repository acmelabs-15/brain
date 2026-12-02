import { describe, expect, test } from "bun:test";

import {
  accountCredits,
  answerOutcome,
  creditsAnswerFigures,
  usageAnswerFigures,
  weeklyLimitOfModel,
} from "../account";
import type { UsageFigures } from "../account-file";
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
    expect(weeklyLimitOfModel(figures, "claude-fable-5-2")).toEqual({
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
    expect(weeklyLimitOfModel(both, "claude-fable-5-2")).toEqual({ percentUsed: 55 });
  });

  test("an id of another model does not match by id; the name still matches", () => {
    const other: UsageFigures = {
      models: [{ modelId: "claude-fable-5-1", modelName: "Fable", percentUsed: 30 }],
    };
    expect(weeklyLimitOfModel(other, "claude-fable-5-2")).toEqual({ percentUsed: 30 });
  });

  test("a name matches only a whole word of the model id", () => {
    const part: UsageFigures = {
      models: [{ modelName: "Fab", percentUsed: 30 }],
      allModels: { percentUsed: 12 },
    };
    expect(weeklyLimitOfModel(part, "claude-fable-5-2")).toEqual({ percentUsed: 12 });
  });

  test("a model with no entry of its own falls back to the limit for all models", () => {
    expect(weeklyLimitOfModel(figures, "claude-haiku-5-5")).toEqual({
      percentUsed: 12,
      resetsAt: RESET_7D,
    });
  });

  test("with no model known, the limit for all models shows", () => {
    expect(weeklyLimitOfModel(figures)).toEqual({ percentUsed: 12, resetsAt: RESET_7D });
  });

  test("with no entry for all models, the 7-day limit of the answer shows", () => {
    const noAll: UsageFigures = { sevenDay: { percentUsed: 14 }, models: [] };
    expect(weeklyLimitOfModel(noAll, "claude-haiku-5-5")).toEqual({ percentUsed: 14 });
  });

  test("with no weekly limit at all, there is none", () => {
    expect(weeklyLimitOfModel({ models: [] }, "claude-fable-5-2")).toBeUndefined();
  });
});
