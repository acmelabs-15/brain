// The shared account data of SPEC-010 R6.5 (DEC-156, DEC-196): its fields, the rates of R6.3 and
// the age limits of R6.6 (DEC-157), which decide how long saved figures show. All sessions of one
// config folder share the data, so the rates hold for all of them. The data is the store value
// `statuslineAccount` of the plugin (R16.6); `store.ts` has its reads and its writes. The other
// rules of R6 say "the shared file" for it.
// Mod code: no `node:`, no `Bun`, no mods API, no import (RES-288).

/** One of the two addresses of the account data (R6.2). */
export type AccountAddress = "usage" | "credits";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/**
 * The rates of R6.3 (DEC-156): the least time between two asks of one address, in milliseconds.
 * Constants, no options (DEC-137).
 */
export const ASK_INTERVAL: Readonly<Record<AccountAddress, number>> = {
  usage: 30 * MINUTE,
  credits: 5 * MINUTE,
};

/** After a status 429, no session asks that address for 1 hour (DEC-156), in milliseconds. */
export const REFUSAL_WAIT = HOUR;

/**
 * How long saved figures show (R6.6, DEC-157), in milliseconds: usage figures 9 hours, credits
 * amounts 2 hours.
 */
export const AGE_LIMIT: Readonly<Record<AccountAddress, number>> = {
  usage: 9 * HOUR,
  credits: 2 * HOUR,
};

/** One usage limit: the share used, in percent, and when it resets, as an ISO 8601 text. */
export type UsageLimit = {
  readonly percentUsed: number;
  readonly resetsAt?: string;
};

/**
 * The weekly limit of one model: an entry of `limits` of kind `weekly_scoped` (RES-294). It has
 * `scope.model.id`, `scope.model.display_name` or both; R6.4 picks the entry of the session model.
 */
export type ModelLimit = UsageLimit & {
  /** `scope.model.id`, such as `claude-fable-5-2`; null in each answer seen so far (RES-294). */
  readonly modelId?: string;
  /** `scope.model.display_name`, the family name, such as `Fable`. */
  readonly modelName?: string;
};

/** `extra_usage` of the usage answer, in US dollars. */
export type ExtraUsage = {
  /** `is_enabled`: usage credits are on. */
  readonly enabled: boolean;
  /** `used_credits`: the credits used this month, at the time of the answer. */
  readonly usedUsd: number;
  /** `monthly_limit`: the monthly spend limit, when the account has one. */
  readonly monthlyLimitUsd?: number;
};

/** The parts of the usage answer that the pills use (R6.4, R6.5). */
export type UsageFigures = {
  readonly fiveHour?: UsageLimit;
  readonly sevenDay?: UsageLimit;
  /** The entry of `limits` of kind `weekly_all`: the weekly limit for all models. */
  readonly allModels?: UsageLimit;
  /** The entries of `limits` of kind `weekly_scoped` with a model. */
  readonly models: readonly ModelLimit[];
  readonly extraUsage?: ExtraUsage;
  /**
   * The credits left when the usage answer came, from the credits figures then. The job counts
   * what the credits fell by since then as used (`~/.claude/statusline-credits.mjs`).
   */
  readonly creditsLeftUsd?: number;
};

/** The parts of the credits answer that the pills use, in US dollars (R6.5). */
export type CreditsFigures = {
  /** `amount`: the credits left. */
  readonly leftUsd: number;
  /** The amount of one auto reload, when auto reload is on. */
  readonly autoReloadUsd?: number;
};

/** The figures of each address. */
export type FiguresOf = {
  readonly usage: UsageFigures;
  readonly credits: CreditsFigures;
};

/** What the store value holds for one address. Each time is in milliseconds since the epoch. */
export type AddressRecord<Figures> = {
  /** When a session last took the turn to ask the address. */
  readonly askedAt?: number;
  /** After a status 429: no session asks the address before this time. */
  readonly waitUntil?: number;
  /** When the address last answered with figures. */
  readonly answeredAt?: number;
  readonly figures?: Figures;
};

export type AccountFileData = {
  readonly [Address in AccountAddress]: AddressRecord<FiguresOf[Address]>;
};

export const EMPTY_ACCOUNT_FILE: AccountFileData = { usage: {}, credits: {} };

/** The most model limits that the store value keeps; an answer has had 1 (RES-294). */
const MAX_MODELS = 20;

/** The longest model name or model id that the store value keeps. */
const MAX_TEXT = 100;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A finite number, else `undefined`. */
export function finiteOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function textOf(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" && value.length <= MAX_TEXT ? value : undefined;
}

/** A time as an ISO 8601 text, written again from its value, so no other text stays. */
export function isoTimeOf(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > MAX_TEXT) {
    return undefined;
  }
  const time = Date.parse(value);
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}

/** A usage limit with a finite percent, else `undefined`. */
export function usageLimitOf(value: unknown): UsageLimit | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const percentUsed = finiteOf(value.percentUsed);
  if (percentUsed === undefined) {
    return undefined;
  }
  const resetsAt = isoTimeOf(value.resetsAt);
  return { percentUsed, ...(resetsAt === undefined ? {} : { resetsAt }) };
}

function modelLimitOf(value: unknown): ModelLimit | undefined {
  const limit = usageLimitOf(value);
  if (limit === undefined || !isPlainObject(value)) {
    return undefined;
  }
  const modelId = textOf(value.modelId);
  const modelName = textOf(value.modelName);
  if (modelId === undefined && modelName === undefined) {
    return undefined;
  }
  return {
    ...limit,
    ...(modelId === undefined ? {} : { modelId }),
    ...(modelName === undefined ? {} : { modelName }),
  };
}

function extraUsageOf(value: unknown): ExtraUsage | undefined {
  if (!isPlainObject(value) || typeof value.enabled !== "boolean") {
    return undefined;
  }
  const usedUsd = finiteOf(value.usedUsd);
  if (usedUsd === undefined) {
    return undefined;
  }
  const monthlyLimitUsd = finiteOf(value.monthlyLimitUsd);
  return {
    enabled: value.enabled,
    usedUsd,
    ...(monthlyLimitUsd === undefined ? {} : { monthlyLimitUsd }),
  };
}

/** Puts each defined value under its key, and leaves the others out. */
function defined<Shape extends object>(shape: Shape): Shape {
  return Object.fromEntries(
    Object.entries(shape).filter(([, value]) => value !== undefined),
  ) as Shape;
}

/**
 * Usage figures in the form of the store value, else `undefined`. Each known field keeps a usable
 * value; no other key stays, so the store holds no token, handle or id (R6.5).
 */
export function usageFiguresOf(value: unknown): UsageFigures | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const models = Array.isArray(value.models) ? value.models : [];
  return defined({
    fiveHour: usageLimitOf(value.fiveHour),
    sevenDay: usageLimitOf(value.sevenDay),
    allModels: usageLimitOf(value.allModels),
    models: models
      .map(modelLimitOf)
      .filter((limit): limit is ModelLimit => limit !== undefined)
      .slice(0, MAX_MODELS),
    extraUsage: extraUsageOf(value.extraUsage),
    creditsLeftUsd: finiteOf(value.creditsLeftUsd),
  });
}

/**
 * Credits figures in the form of the store value, else `undefined`: the amount left is necessary.
 */
export function creditsFiguresOf(value: unknown): CreditsFigures | undefined {
  if (!isPlainObject(value)) {
    return undefined;
  }
  const leftUsd = finiteOf(value.leftUsd);
  if (leftUsd === undefined) {
    return undefined;
  }
  return defined({ leftUsd, autoReloadUsd: finiteOf(value.autoReloadUsd) });
}

const figuresCheck: {
  readonly [Address in AccountAddress]: (value: unknown) => FiguresOf[Address] | undefined;
} = {
  usage: usageFiguresOf,
  credits: creditsFiguresOf,
};

/** Keeps only the known fields with a usable value, so no other key goes back into the store. */
function recordOf<Address extends AccountAddress>(
  address: Address,
  value: unknown,
): AddressRecord<FiguresOf[Address]> {
  if (!isPlainObject(value)) {
    return {};
  }
  const askedAt = finiteOf(value.askedAt);
  const waitUntil = finiteOf(value.waitUntil);
  const answeredAt = finiteOf(value.answeredAt);
  const figures = figuresCheck[address](value.figures) as FiguresOf[Address] | undefined;
  return {
    ...(askedAt === undefined ? {} : { askedAt }),
    ...(waitUntil === undefined ? {} : { waitUntil }),
    // Figures without their answer time cannot pass the age limit, and the reverse shows nothing.
    ...(answeredAt === undefined || figures === undefined ? {} : { answeredAt, figures }),
  };
}

/**
 * The data of a stored value. The store is a file that each session and each version of the
 * plugin writes, so a value of another shape counts as empty (R6.5). Only the known fields with a
 * usable value stay, so no other key goes back into the store.
 */
export function accountDataOf(held: unknown): AccountFileData {
  if (!isPlainObject(held)) {
    return EMPTY_ACCOUNT_FILE;
  }
  return { usage: recordOf("usage", held.usage), credits: recordOf("credits", held.credits) };
}

/** What one request to an address gave. `account.ts` makes it from the status and the answer. */
export type AskOutcome<Address extends AccountAddress = AccountAddress> =
  | { readonly kind: "answered"; readonly figures: FiguresOf[Address] }
  /** Status 429. */
  | { readonly kind: "refused" }
  /** Any other end: no answer, another status, an answer the mod cannot use. */
  | { readonly kind: "failed" };

function withRecord<Address extends AccountAddress>(
  data: AccountFileData,
  address: Address,
  record: AddressRecord<FiguresOf[Address]>,
): AccountFileData {
  return { ...data, [address]: record };
}

/**
 * Whether a stored time is ahead of the clock by more than `tolerance`. A session takes its
 * clock before its store calls, so a time a little ahead is real: another session wrote it a
 * moment later. A time far ahead comes from a clock that was set back, and counts as absent.
 */
function isFarAhead(time: number, now: number, tolerance: number): boolean {
  return time - now > tolerance;
}

/**
 * Whether a session may ask the address now (R6.3). A wait is never longer than 1 hour, and an ask
 * ahead of the clock by more than one interval is not real. So a clock that was set back delays
 * the asks by at most one more interval or one more hour.
 */
export function isAskDue(data: AccountFileData, address: AccountAddress, now: number): boolean {
  const { askedAt, waitUntil } = data[address];
  if (waitUntil !== undefined && now < waitUntil && !isFarAhead(waitUntil, now, REFUSAL_WAIT)) {
    return false;
  }
  const interval = ASK_INTERVAL[address];
  return askedAt === undefined || now - askedAt >= interval || isFarAhead(askedAt, now, interval);
}

/** The data with the turn to ask taken now: what a session writes before it asks. */
export function withAsked(
  data: AccountFileData,
  address: AccountAddress,
  now: number,
): AccountFileData {
  return withRecord(data, address, { ...data[address], askedAt: now });
}

/** The data with the outcome of one request: what a session writes after it asked. */
export function withOutcome<Address extends AccountAddress>(
  data: AccountFileData,
  address: Address,
  outcome: AskOutcome<Address>,
  now: number,
): AccountFileData {
  const record: AddressRecord<FiguresOf[Address]> = data[address];
  if (outcome.kind === "answered") {
    return withRecord(data, address, { ...record, answeredAt: now, figures: outcome.figures });
  }
  if (outcome.kind === "refused") {
    return withRecord(data, address, { ...record, waitUntil: now + REFUSAL_WAIT });
  }
  return data;
}

/**
 * Whether an answer of the address is younger than the age limit (R6.6). An answer a little ahead
 * of the clock is new; one ahead by more than the interval of its address is not real.
 */
export function isAnswerFresh(address: AccountAddress, answeredAt: number, now: number): boolean {
  return (
    !isFarAhead(answeredAt, now, ASK_INTERVAL[address]) && now - answeredAt < AGE_LIMIT[address]
  );
}

/**
 * The saved figures of the address while they are younger than the age limit (R6.6), else
 * `undefined`: the pills then act as with no account data (DEC-157).
 */
export function freshFigures<Address extends AccountAddress>(
  data: AccountFileData,
  address: Address,
  now: number,
): FiguresOf[Address] | undefined {
  const { answeredAt, figures }: AddressRecord<FiguresOf[Address]> = data[address];
  return answeredAt !== undefined && isAnswerFresh(address, answeredAt, now) ? figures : undefined;
}
