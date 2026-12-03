// The account data of SPEC-010 R6.1, R6.2 and R6.4: the gates, the requests to the usage address
// and the credits address, the parse of their answers, the credits figures and the weekly limit
// of the model. The answers are not documented (RES-268), so each field is checked, and an answer
// that the mod cannot use gives no figures. The fields and the rates of the shared account data
// are in `account-file.ts`, and its store value is in `store.ts`.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288). `api.ts` gives the calls.
import type {
  AccountAddress,
  AskOutcome,
  CreditsFigures,
  FiguresOf,
  UsageFigures,
  UsageLimit,
} from "./account-file";
import {
  creditsFiguresOf,
  finiteOf,
  freshFigures,
  isAskDue,
  isPlainObject,
  isoTimeOf,
  usageFiguresOf,
  usageLimitOf,
} from "./account-file";
import { statuslineOptions } from "./options";
import type { AccountCredits } from "./pills-right";
import { settled } from "./settled";
import { claimAsk, readAccountData, recordOutcome } from "./store";
import type { StoreCalls } from "./store";
import type { OptionValues } from "./values";

/**
 * A limit of the usage answer: `utilization` (of `five_hour` and `seven_day`) or `percent` (of an
 * entry of `limits`), and `resets_at`, as the job reads them.
 */
function limitOf(value: unknown): UsageLimit | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const percentUsed = finiteOf(value.utilization) ?? finiteOf(value.percent);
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
  const places = finiteOf(value);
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
  const monthly = finiteOf(value.monthly_limit);
  return {
    enabled: value.is_enabled === true,
    usedUsd: (finiteOf(value.used_credits) ?? 0) / unit,
    ...(monthly !== undefined && monthly > 0 ? { monthlyLimitUsd: monthly / unit } : {}),
  };
}

/**
 * The figures of the usage answer (RES-294), or `undefined` for an answer that is not an object.
 * `creditsLeftUsd` is the credits left at the time of the answer, from the credits figures.
 * The parse maps the names of the answer; `usageFiguresOf` then checks the result as it checks the
 * stored value. That check is the one boundary of R6.5: it caps each text and drops each other key.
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
  const to = finiteOf(value.reload_to_in_minor_units);
  const threshold = finiteOf(value.threshold_in_minor_units) ?? 0;
  const amount =
    finiteOf(value.amount_in_minor_units) ?? (to === undefined ? undefined : to - threshold);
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
  const amount = finiteOf(answer.amount);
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

/**
 * The weekly limit that the usage answer has for the model of the session alone (R6.4.1 and
 * R6.4.2, agent's choice 9), or `undefined` when the model has no entry:
 * 1. the model entry whose text `scope.model.id` equals the model id;
 * 2. else the model entry whose name, in lower case, is one word of the model id split at `-`
 *    (`Fable` matches `claude-fable-5-2`).
 */
export function modelLimitOf(usage: UsageFigures, modelId?: string): UsageLimit | undefined {
  if (modelId === undefined || modelId === "") {
    return undefined;
  }
  const words = modelId.toLowerCase().split("-");
  const match =
    usage.models.find((limit) => limit.modelId === modelId) ??
    usage.models.find(
      (limit) => limit.modelName !== undefined && words.includes(limit.modelName.toLowerCase()),
    );
  return match === undefined ? undefined : usageLimitOf(match);
}

/**
 * The weekly limit for all models in the usage answer (R6.4.3): the entry of kind `weekly_all`,
 * else `seven_day` of the same answer, as the script does (RES-294 part 4). A model with no entry
 * of its own falls under this limit; `accountPillInputs` puts the three sources in their order.
 */
export function allModelsLimitOf(usage: UsageFigures): UsageLimit | undefined {
  return usageLimitOf(usage.allModels ?? usage.sevenDay);
}

/** The usage address (RES-275). It needs no organization id. */
export const USAGE_URL = "https://api.anthropic.com/api/oauth/usage";

/** The credits address of one organization (RES-275). */
export function creditsUrl(organizationId: string): string {
  return `https://api.anthropic.com/api/oauth/organizations/${encodeURIComponent(organizationId)}/prepaid/credits`;
}

/** The time that one request may take, redirects and body included (R6.2). */
const REQUEST_TIMEOUT = 15_000;

/** The value of a pick option; a value out of its list gives the default (DEC-134). */
function pickValue(options: OptionValues, key: string): string | undefined {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "pick") {
    return undefined;
  }
  const value = options[key];
  return typeof value === "string" && option.values.includes(value) ? value : option.default;
}

/** The two switches of R6.1: `statusline` (default `off`) and `statuslineAccountData` (`on`). */
export function isAccountDataOn(options: OptionValues): boolean {
  return (
    pickValue(options, "statusline") === "on" &&
    pickValue(options, "statuslineAccountData") === "on"
  );
}

/** The facts of a session that decide if it takes part in the account data. */
export type AccountSession = {
  /** The person has a login (DEC-157, `isLogin`). */
  readonly hasLogin: boolean;
  /** `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set (DEC-188). */
  readonly tokenVariableSet: boolean;
};

/**
 * Whether a session takes part in the account data (R6.1, R6.2, R6.7). It does while the option
 * `statuslineAccountData` is `on`, the person has a login (DEC-157) and no token variable is set
 * (DEC-188). All sessions of a config folder share one store value, and a token of a variable can
 * belong to another account than the stored login; the mod never sees a token, so it cannot tell
 * two accounts apart. A session with an API key has no part in the account of the stored login
 * either. A session that takes no part asks no address, reads and writes no store value, and its
 * pills act as with no account data, also while the store holds new figures.
 *
 * This is the one rule of the request gate and the show gate: the round of the account data, the
 * read of the account facts and the account value each use it.
 */
export function takesPartInAccountData(options: OptionValues, session: AccountSession): boolean {
  return (
    pickValue(options, "statuslineAccountData") === "on" &&
    session.hasLogin &&
    !session.tokenVariableSet
  );
}

/**
 * Whether a variable is set: any value that is not empty, `0` and `false` included, as Claude Code
 * reads `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` (RES-284).
 */
export function isVariableSet(value?: string): boolean {
  return value !== undefined && value !== "";
}

/**
 * The facts of the environment that the gates need. `api.ts` reads each variable by its literal
 * name and keeps only whether a token variable is set, never its value.
 */
export type AccountEnvironment = {
  /** `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set: a request with the handle is refused. */
  readonly nonessentialTrafficOff: boolean;
  /** `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set: the round ends (DEC-188). */
  readonly tokenVariableSet: boolean;
  /** `CLAUDE_CONFIG_DIR`. */
  readonly configDir?: string;
  /** `HOME`. */
  readonly home?: string;
};

/**
 * A folder path with no `/` at its end. A loop from the end, not the pattern `/\/+$/`: the
 * pattern starts again at each `/` of a run that is not at the end, which takes quadratic time.
 */
function withoutEndSlashes(folder: string): string {
  let end = folder.length;
  while (end > 0 && folder[end - 1] === "/") {
    end -= 1;
  }
  return folder.slice(0, end);
}

/** The config file of Claude Code: `.claude.json` in `CLAUDE_CONFIG_DIR`, else in `HOME` (R6.2). */
export function configFilePath(environment: {
  readonly configDir?: string;
  readonly home?: string;
}): string | undefined {
  const folder = [environment.configDir, environment.home].find(
    (value) => value !== undefined && value !== "",
  );
  return folder === undefined ? undefined : `${withoutEndSlashes(folder)}/.claude.json`;
}

/** An organization id is a UUID; any other text could put another path into the address. */
const ORGANIZATION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;

/**
 * The organization id for the credits address: `oauthAccount.organizationUuid` of the config file
 * (RES-284 part 1). The mod keeps it in memory for one round and writes it nowhere (R6.5).
 */
export function organizationIdOf(configText?: string): string | undefined {
  if (configText === undefined) {
    return undefined;
  }
  let config: unknown;
  try {
    config = JSON.parse(configText);
  } catch {
    return undefined;
  }
  const account = isPlainObject(config) ? config.oauthAccount : undefined;
  const id = isPlainObject(account) ? account.organizationUuid : undefined;
  return typeof id === "string" && ORGANIZATION_ID.test(id) ? id : undefined;
}

/** A plugin version as `plugin.json` has it; any other text stays out of the header. */
const VERSION = /^[0-9A-Za-z.+-]{1,40}$/u;

/** The client name of the requests: Brain's, never the one of Claude Code (R6.2, IDEA-022). */
function userAgent(version: string | undefined): string {
  return version !== undefined && VERSION.test(version)
    ? `brain-statusline/${version}`
    : "brain-statusline";
}

/** The second argument of `$.http.fetch` for one request (R6.2). */
export type AccountFetchInit = {
  readonly auth: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly timeoutMs: number;
  readonly redirect: "manual";
};

/** What `$.session.authorize()` answers: an opaque handle and its kind, or null. */
export type Authorization = { readonly handle: string; readonly kind: string } | null;

/** The mods API calls that one round needs. `api.ts` gives them; a test gives stand-ins. */
export type AccountCalls = {
  readonly environment: () => Promise<AccountEnvironment>;
  readonly authorize: () => Promise<Authorization>;
  /** `$.fs.read` of the config file. */
  readonly readText: (path: string) => Promise<string>;
  readonly fetch: (url: string, init: AccountFetchInit) => Promise<FetchAnswer>;
  /** The version of the plugin from its `plugin.json`, for the client name, or unknown. */
  readonly pluginVersion: () => Promise<string | undefined>;
};

/** What one round needs. */
export type AccountRound = {
  /** The calls of the round, with those of the store value `statuslineAccount` (R16.6). */
  readonly calls: AccountCalls & StoreCalls;
  readonly options: OptionValues;
  /** The clock time, in milliseconds since 1970. */
  readonly now: number;
};

/**
 * The login rule of DEC-157: the person has a login when `$.session.authorize()` gives a handle of
 * the kind `bearer`. No handle, and a handle of the kind `api-key`, are no login. The round of the
 * account data and the draw (`api.ts`) both use this one rule.
 */
export function isLogin(authorization: Authorization): authorization is NonNullable<Authorization> {
  return authorization?.kind === "bearer";
}

/** The handle, when the session has a login (R6.1). */
async function loginHandle(calls: AccountCalls): Promise<string | undefined> {
  try {
    const authorization = await calls.authorize();
    return isLogin(authorization) ? authorization.handle : undefined;
  } catch {
    return undefined;
  }
}

/** The organization id from the config file, or `undefined` when the file gives none. */
async function readOrganizationId(
  calls: AccountCalls,
  environment: AccountEnvironment,
): Promise<string | undefined> {
  const path = configFilePath(environment);
  if (path === undefined) {
    return undefined;
  }
  try {
    return organizationIdOf(await calls.readText(path));
  } catch {
    return undefined;
  }
}

/**
 * Asks one address after it took the turn in the shared account data, and saves the outcome.
 * `url` gives the address, or `undefined` when the address cannot be asked: the turn stays taken,
 * so the sessions of the config folder look again only after the interval of R6.3. A rejected
 * request is no answer.
 */
async function ask<Address extends AccountAddress>(
  round: AccountRound,
  address: Address,
  init: AccountFetchInit,
  url: () => Promise<string | undefined>,
): Promise<void> {
  const { calls, now } = round;
  if (!(await claimAsk(calls, address, now))) {
    return;
  }
  const target = await url();
  let answer: FetchAnswer | undefined;
  try {
    answer = target === undefined ? undefined : await calls.fetch(target, init);
  } catch {
    answer = undefined;
  }
  // The usage figures keep the credits left of their time, for the credits amounts of the job.
  const data = address === "usage" ? await readAccountData(calls) : undefined;
  const creditsLeft = data === undefined ? undefined : freshFigures(data, "credits", now);
  const outcome: AskOutcome<Address> =
    answer === undefined
      ? { kind: "failed" }
      : answerOutcome(address, answer, creditsLeft?.leftUsd);
  await recordOutcome(calls, address, outcome, now);
}

/**
 * One round of the account data (R6.1 to R6.3). It asks each address that is due, after it took
 * the turn in the shared account data: first the credits address, so that the usage figures keep
 * the credits left of their time. It never throws: a failed call is no answer.
 *
 * Each gate comes before any request, and each gate of `takesPartInAccountData` comes before the
 * store: a session that takes no part in the account data reads and writes no store value.
 * 1. The two switches.
 * 2. The variables of the environment. A session with a token variable takes no part (DEC-188),
 *    and a set `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` ends the round here too (R6.1).
 * 3. The handle: with no login the session takes no part (DEC-157).
 * 4. The store value (1 store call), which ends a round with no address due.
 * The credits address also needs an organization id; the config file is read only after the
 * claim, so at most one time in 5 minutes for the config folder. The version of the plugin is
 * read only in a round with an address due.
 */
export async function askAccountData(round: AccountRound): Promise<void> {
  const { calls, now } = round;
  if (!isAccountDataOn(round.options)) {
    return;
  }
  let environment: AccountEnvironment;
  try {
    environment = await calls.environment();
  } catch {
    return;
  }
  const { tokenVariableSet } = environment;
  if (tokenVariableSet || environment.nonessentialTrafficOff) {
    return;
  }
  const handle = await loginHandle(calls);
  const session = { hasLogin: handle !== undefined, tokenVariableSet };
  if (handle === undefined || !takesPartInAccountData(round.options, session)) {
    return;
  }
  const data = await readAccountData(calls);
  const creditsDue = data !== undefined && isAskDue(data, "credits", now);
  const usageDue = data !== undefined && isAskDue(data, "usage", now);
  if (!creditsDue && !usageDue) {
    return;
  }
  const version = await settled(calls.pluginVersion, undefined);
  const init: AccountFetchInit = {
    auth: handle,
    headers: { "anthropic-beta": "oauth-2025-04-20", "user-agent": userAgent(version) },
    timeoutMs: REQUEST_TIMEOUT,
    redirect: "manual",
  };
  if (creditsDue) {
    await ask(round, "credits", init, async () => {
      const id = await readOrganizationId(calls, environment);
      return id === undefined ? undefined : creditsUrl(id);
    });
  }
  if (usageDue) {
    await ask(round, "usage", init, () => Promise.resolve(USAGE_URL));
  }
}
