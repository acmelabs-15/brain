// The account data in the pills (SPEC-010 R6.4, R6.6, R6.7, R16.7, DEC-157, DEC-188): the account
// value, which holds what the usage pills, the usage credits pill and the progress icon of the
// model pill draw, and what the pills get from it at a draw. A figure that is too old is absent,
// and no pill shows a mark for it: a pill only loses the parts that need the data.
// `account-facts.ts` reads the account facts and writes the value; the pill functions take the
// inputs.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountCredits, allModelsLimitOf, modelLimitOf, takesPartInAccountData } from "./account";
import type { AccountFacts } from "./account-facts";
import { isAnswerFresh } from "./account-file";
import type { AccountAddress, AccountFileData } from "./account-file";
import type { AccountValue } from "./atoms";
import { usageResetTexts } from "./pills-right";
import type { AccountCredits, AccountFigures, RateLimit } from "./pills-right";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

/** The usage figures of the account value, from the usage answer of the shared account file. */
function usageValueOf(data: AccountFileData, modelId?: string): AccountValue["usage"] {
  const { answeredAt, figures } = data.usage;
  if (answeredAt === undefined || figures === undefined) {
    return undefined;
  }
  const { fiveHour, sevenDay } = figures;
  const model = modelLimitOf(figures, modelId);
  const allModels = allModelsLimitOf(figures);
  return {
    answeredAt,
    ...(fiveHour === undefined ? {} : { fiveHour }),
    ...(sevenDay === undefined ? {} : { sevenDay }),
    ...(model === undefined ? {} : { modelWeeklyPercent: model.percentUsed }),
    ...(allModels === undefined ? {} : { allModelsWeeklyPercent: allModels.percentUsed }),
  };
}

/**
 * The credits figures of the account value, from the credits answer of the shared account file.
 * The amount used and the monthly limit are the amounts of the job (`accountCredits`), which also
 * needs the usage answer.
 */
function creditsValueOf(data: AccountFileData): AccountValue["credits"] {
  const { answeredAt, figures } = data.credits;
  if (answeredAt === undefined || figures === undefined) {
    return undefined;
  }
  const amounts = accountCredits(data.usage.figures, figures);
  return {
    answeredAt,
    leftUsd: figures.leftUsd,
    ...(figures.autoReloadUsd === undefined ? {} : { autoReloadUsd: figures.autoReloadUsd }),
    ...(amounts === undefined ? {} : { usedUsd: amounts.usedUsd }),
    ...(amounts?.monthlyLimitUsd === undefined ? {} : { monthlyLimitUsd: amounts.monthlyLimitUsd }),
  };
}

/**
 * The account value of the account facts (R16.7, agent's choice 81): only what the account pills
 * draw and the rule for fast mode reads. Each figure keeps the time of its answer, so the age
 * limits of R6.6 hold at each draw (`freshAccount`).
 *
 * The rule of `takesPartInAccountData` holds here for each reader of the value: a session with no
 * login, with a token variable or with the option `statuslineAccountData` `off` has the value of
 * "no account data" (R6.7), the two facts with `creditsOff` false and no figures, also while the
 * shared file holds new figures. The config file and the shared file can belong to another
 * account then. Such a session keeps its usage credits pill by the config file (DEC-188).
 *
 * `modelId` is the model of the session: the value holds the weekly limit of that model alone
 * (R6.4), not the limit of each model.
 */
export function accountValueOf(
  facts: AccountFacts,
  options: OptionValues,
  modelId?: string,
): AccountValue {
  const reason = facts.extraUsageDisabledReason;
  const isOffByConfig = typeof reason === "string" && reason !== "";
  const takesPart = takesPartInAccountData(options, facts);
  const data = takesPart ? facts.data : undefined;
  const usage = data === undefined ? undefined : usageValueOf(data, modelId);
  const credits = data === undefined ? undefined : creditsValueOf(data);
  return {
    creditsPillShows:
      pickValue(options, "statuslineUsageCredits") === "on" && facts.hasLogin && !isOffByConfig,
    creditsOff: takesPart && isOffByConfig,
    ...(usage === undefined ? {} : { usage }),
    ...(credits === undefined ? {} : { credits }),
  };
}

/** The figures of an answer while the answer is younger than the age limit of its address. */
function freshAnswer<Answer extends { readonly answeredAt: number }>(
  address: AccountAddress,
  answer: Answer | undefined,
  now: number,
): Answer | undefined {
  return answer !== undefined && isAnswerFresh(address, answer.answeredAt, now)
    ? answer
    : undefined;
}

/** The figures of the account value at one clock time; figures that are too old are `undefined`. */
export type FreshAccount = {
  readonly usage: AccountValue["usage"];
  readonly credits: AccountValue["credits"];
};

/**
 * The figures of the account value that are not too old at `now` (R6.6): usage figures show for 9
 * hours and credits figures for 2 hours; after that the pills act as with no account data
 * (DEC-157). The amount used and the monthly limit are from the usage answer, so they go with it.
 */
export function freshAccount(account: AccountValue, now: number): FreshAccount {
  const usage = freshAnswer("usage", account.usage, now);
  const credits = freshAnswer("credits", account.credits, now);
  if (credits === undefined || usage !== undefined) {
    return { usage, credits };
  }
  const { usedUsd: _used, monthlyLimitUsd: _limit, ...creditsAnswer } = credits;
  return { usage, credits: creditsAnswer };
}

/** What the pills get from the account data at one draw. */
export type AccountPillInputs = {
  /** `account` of the right group; absent with no account data. */
  readonly account?: AccountFigures;
  /** `weeklyPercent` of the model pill; absent with no limit at all: the robot icon shows. */
  readonly weeklyPercent?: number;
};

/** What one draw reads to give the pills their account data. */
export type AccountPillFacts = {
  /** The state value `statuslineAccount`. */
  readonly account: AccountValue;
  /** The usage limits of the session value; empty in fast mode. */
  readonly rateLimits: readonly RateLimit[];
  /** The clock time, in milliseconds since 1970. */
  readonly now: number;
};

/**
 * The amounts of the usage credits pill from the credits figures of the account value. No amounts
 * with no amount used: the usage answer does not say that usage credits are on, or it is too old.
 */
function creditsAmountsOf(credits: AccountValue["credits"]): AccountCredits | undefined {
  if (credits?.usedUsd === undefined) {
    return undefined;
  }
  const { usedUsd, leftUsd, monthlyLimitUsd, autoReloadUsd } = credits;
  return {
    usedUsd,
    totalUsd: usedUsd + leftUsd,
    ...(monthlyLimitUsd === undefined ? {} : { monthlyLimitUsd }),
    ...(autoReloadUsd === undefined ? {} : { autoReloadUsd }),
  };
}

/**
 * The inputs of the pills from the account value, with the age limits of R6.6 at the clock of the
 * draw. The credits amounts show while the usage answer says that usage credits are on.
 *
 * The progress icon of the model pill shows, in this order (R6.4):
 * 1. the weekly limit that the account data has for the model of the session;
 * 2. else the `seven_day` limit of `rateLimits`, which Claude Code keeps current;
 * 3. else the weekly limit for all models of the account data (a session in fast mode);
 * 4. else nothing: the robot icon.
 * Steps 2 and 3 are the same limit from two sources, in the order of the script
 * (`~/.claude/statusline.ts`), which the usage pill `7d` has too.
 */
export function accountPillInputs(input: AccountPillFacts): AccountPillInputs {
  const fresh = freshAccount(input.account, input.now);
  const { usage } = fresh;
  const credits = creditsAmountsOf(fresh.credits);
  const weeklyPercent =
    usage?.modelWeeklyPercent ??
    input.rateLimits.find((limit) => limit.kind === "seven_day")?.percentUsed ??
    usage?.allModelsWeeklyPercent;
  const account: AccountFigures = {
    ...(usage?.fiveHour === undefined ? {} : { fiveHour: usage.fiveHour }),
    ...(usage?.sevenDay === undefined ? {} : { sevenDay: usage.sevenDay }),
    ...(credits === undefined ? {} : { credits }),
  };
  return {
    ...(Object.keys(account).length === 0 ? {} : { account }),
    ...(weeklyPercent === undefined ? {} : { weeklyPercent }),
  };
}

/**
 * What the pills show that follows the clock (R16.11), as one text to compare: what the age
 * limits of R6.6 leave of the account data (`accountPillInputs`), and the time to a reset in each
 * reset segment (`usageResetTexts`). No pill shows a second, so the text changes one time each
 * minute at most. A draw keeps the text of its clock time, and the timer asks for a draw when the
 * text of its own clock time differs.
 */
export function clockTexts(facts: AccountPillFacts, options: OptionValues): string {
  const inputs = accountPillInputs(facts);
  const { rateLimits, now } = facts;
  const resets = usageResetTexts({ rateLimits, account: inputs.account, now, options });
  return JSON.stringify([inputs, resets]);
}
