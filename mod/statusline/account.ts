// The account data of SPEC-010 R6.1, R6.2 and R6.4: the gates, the requests to the usage address
// and the credits address, the parse of their answers, the credits figures and the weekly limit
// of the model. The answers are not documented (RES-268), so each field is checked, and an answer
// that the mod cannot use gives no figures. The shared file and the rates are in `account-file.ts`.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288). `api.ts` gives the calls.
import type {
  AccountAddress,
  AskOutcome,
  CreditsFigures,
  FiguresOf,
  UsageFigures,
  UsageLimit,
} from "./account-file";
import { creditsFiguresOf, isoTimeOf, usageFiguresOf } from "./account-file";
import type { AccountCredits } from "./pills-right";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function numberOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/**
 * A limit of the usage answer: `utilization` (of `five_hour` and `seven_day`) or `percent` (of an
 * entry of `limits`), and `resets_at`, as the job reads them.
 */
function limitOf(value: unknown): UsageLimit | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const percentUsed = numberOf(value.utilization) ?? numberOf(value.percent);
  if (percentUsed === undefined) {
    return undefined;
  }
  const resetsAt = isoTimeOf(value.resets_at);
  return { percentUsed, ...(resetsAt === undefined ? {} : { resetsAt }) };
}

/** The entries of `limits` that the mod knows (RES-294); each other entry is ignored (R6.4.4). */
function weeklyEntries(limits: unknown): Record<string, unknown>[] {
  return (Array.isArray(limits) ? limits : []).filter(
    (entry): entry is Record<string, unknown> =>
      isPlainObject(entry) &&
      entry.group === "weekly" &&
      (entry.kind === "weekly_all" || entry.kind === "weekly_scoped"),
  );
}

/** The entry of kind `weekly_all` with no scope: the weekly limit for all models. */
function allModelsOf(entries: readonly Record<string, unknown>[]): UsageLimit | undefined {
  const entry = entries.find(
    (item) => item.kind === "weekly_all" && (item.scope === null || item.scope === undefined),
  );
  return limitOf(entry);
}

/** The entries of kind `weekly_scoped` whose scope has a model, with its id and name. */
function modelsOf(entries: readonly Record<string, unknown>[]): unknown[] {
  return entries.flatMap((entry) => {
    const { scope } = entry;
    const model = isPlainObject(scope) ? scope.model : undefined;
    const limit = limitOf(entry);
    if (entry.kind !== "weekly_scoped" || !isPlainObject(model) || limit === undefined) {
      return [];
    }
    return [{ ...limit, modelId: model.id, modelName: model.display_name }];
  });
}

/** The places after the point of the minor units of `extra_usage`; the job takes 2 with none. */
function decimalPlacesOf(value: unknown): number {
  const places = numberOf(value);
  return places !== undefined && Number.isInteger(places) && places >= 0 && places <= 8
    ? places
    : 2;
}

/** `extra_usage` in dollars, as the job computes it: a used amount of 0 when it is absent. */
function extraUsageOf(value: unknown): unknown {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const unit = 10 ** decimalPlacesOf(value.decimal_places);
  const monthly = numberOf(value.monthly_limit);
  return {
    enabled: value.is_enabled === true,
    usedUsd: (numberOf(value.used_credits) ?? 0) / unit,
    ...(monthly !== undefined && monthly > 0 ? { monthlyLimitUsd: monthly / unit } : {}),
  };
}

/**
 * The figures of the usage answer (RES-294), or `undefined` for an answer that is not an object.
 * `creditsLeftUsd` is the credits left at the time of the answer, from the credits figures.
 */
export function usageAnswerFigures(
  answer: unknown,
  creditsLeftUsd?: number,
): UsageFigures | undefined {
  if (!isPlainObject(answer)) {
    return undefined;
  }
  const entries = weeklyEntries(answer.limits);
  return usageFiguresOf({
    fiveHour: limitOf(answer.five_hour),
    sevenDay: limitOf(answer.seven_day),
    allModels: allModelsOf(entries),
    models: modelsOf(entries),
    extraUsage: extraUsageOf(answer.extra_usage),
    creditsLeftUsd,
  });
}

/** One auto reload, in minor units, as the job computes it, or `undefined` when it is off. */
function autoReloadOf(value: unknown): number | undefined {
  if (!isPlainObject(value) || value.enabled === false) {
    return undefined;
  }
  const to = numberOf(value.reload_to_in_minor_units);
  const threshold = numberOf(value.threshold_in_minor_units) ?? 0;
  const amount =
    numberOf(value.amount_in_minor_units) ?? (to === undefined ? undefined : to - threshold);
  return amount !== undefined && amount > 0 ? amount : undefined;
}

/**
 * The figures of the credits answer (RES-275): `amount` and the reload, from cents to dollars.
 * An answer with no `amount` gives none: the job counts it as 0, the mod as no answer.
 */
export function creditsAnswerFigures(answer: unknown): CreditsFigures | undefined {
  if (!isPlainObject(answer)) {
    return undefined;
  }
  const amount = numberOf(answer.amount);
  const reload = autoReloadOf(answer.auto_reload_settings);
  return creditsFiguresOf({
    leftUsd: amount === undefined ? undefined : amount / 100,
    autoReloadUsd: reload === undefined ? undefined : reload / 100,
  });
}

/** The status and the body of one request, as `$.http.fetch` gives them. */
export type FetchAnswer = { readonly status: number; readonly text: string };

function figuresOf<Address extends AccountAddress>(
  address: Address,
  answer: unknown,
  creditsLeftUsd: number | undefined,
): FiguresOf[Address] | undefined {
  const figures =
    address === "usage" ? usageAnswerFigures(answer, creditsLeftUsd) : creditsAnswerFigures(answer);
  return figures as FiguresOf[Address] | undefined;
}

/**
 * What one request gave: status 429 is a refusal (DEC-156); a 2xx status with an answer that the
 * mod can use gives its figures; each other end fails, a redirect included.
 */
export function answerOutcome<Address extends AccountAddress>(
  address: Address,
  answer: FetchAnswer,
  creditsLeftUsd?: number,
): AskOutcome<Address> {
  if (answer.status === 429) {
    return { kind: "refused" };
  }
  if (answer.status < 200 || answer.status > 299) {
    return { kind: "failed" };
  }
  let value: unknown;
  try {
    value = JSON.parse(answer.text);
  } catch {
    return { kind: "failed" };
  }
  const figures = figuresOf(address, value, creditsLeftUsd);
  return figures === undefined ? { kind: "failed" } : { kind: "answered", figures };
}

/**
 * The amounts of the usage credits pill, as the job computes them: the used credits of the usage
 * answer, plus what the credits fell by since that answer; the total adds the credits left. After
 * a reload the credits are higher, so only the usage answer counts. No amounts while usage credits
 * are off or one of the two answers is missing.
 */
export function accountCredits(
  usage?: UsageFigures,
  credits?: CreditsFigures,
): AccountCredits | undefined {
  const extra = usage?.extraUsage;
  if (extra?.enabled !== true || credits === undefined) {
    return undefined;
  }
  const leftThen = usage?.creditsLeftUsd ?? credits.leftUsd;
  const usedUsd = extra.usedUsd + Math.max(0, leftThen - credits.leftUsd);
  return {
    usedUsd,
    totalUsd: usedUsd + credits.leftUsd,
    ...(extra.monthlyLimitUsd === undefined ? {} : { monthlyLimitUsd: extra.monthlyLimitUsd }),
    ...(credits.autoReloadUsd === undefined ? {} : { autoReloadUsd: credits.autoReloadUsd }),
  };
}

/** A usage limit with no other key. */
function plainLimit({ percentUsed, resetsAt }: UsageLimit): UsageLimit {
  return { percentUsed, ...(resetsAt === undefined ? {} : { resetsAt }) };
}

/**
 * The weekly limit of the model of the session (R6.4, agent's choice 9):
 * 1. the model entry whose text `scope.model.id` equals the model id;
 * 2. else the model entry whose name, in lower case, is one word of the model id split at `-`
 *    (`Fable` matches `claude-fable-5-2`);
 * 3. else the weekly limit for all models: the entry of kind `weekly_all`, else `seven_day` of the
 *    same answer, as the script does (RES-294 part 4).
 */
export function weeklyLimitOfModel(usage: UsageFigures, modelId?: string): UsageLimit | undefined {
  if (modelId !== undefined && modelId !== "") {
    const words = modelId.toLowerCase().split("-");
    const match =
      usage.models.find((limit) => limit.modelId === modelId) ??
      usage.models.find(
        (limit) => limit.modelName !== undefined && words.includes(limit.modelName.toLowerCase()),
      );
    if (match !== undefined) {
      return plainLimit(match);
    }
  }
  const all = usage.allModels ?? usage.sevenDay;
  return all === undefined ? undefined : plainLimit(all);
}
