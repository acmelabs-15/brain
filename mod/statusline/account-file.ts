// The shared account file of SPEC-010 R6.5 (DEC-156): `statusline-account.json` in the data folder
// of the plugin. All sessions of one config folder share it, so the rates of R6.3 hold for all of
// them, and the age limits of R6.6 (DEC-157) decide how long saved figures show.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288). `api.ts` gives the file calls.

/** The name of the shared file in the data folder of the plugin (agent's choice 10). */
export const ACCOUNT_FILE_NAME = "statusline-account.json";

/**
 * The path of the shared file in the data folder (`CLAUDE_PLUGIN_DATA`, which Claude Code keeps
 * per config folder and across updates). No data folder: no file, so no write and no ask.
 */
export function accountFilePath(dataFolder?: string): string | undefined {
  if (dataFolder === undefined || dataFolder === "") {
    return undefined;
  }
  return `${dataFolder.replace(/\/+$/u, "")}/${ACCOUNT_FILE_NAME}`;
}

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

/** How many times a session reads the file again after a write that missed. */
const MAX_TRIES = 3;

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

/** What the file holds for one address. Each time is in milliseconds since the epoch. */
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

/** The most model limits that the file keeps; an answer has had 1 (RES-294). */
const MAX_MODELS = 20;

/** The longest model name or model id that the file keeps. */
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
 * Usage figures in the form of the file, else `undefined`. Each known field keeps a usable value;
 * no other key stays, so the file holds no token, handle or id (R6.5).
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

/** Credits figures in the form of the file, else `undefined`: the amount left is necessary. */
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

/** Keeps only the known fields with a usable value, so no other key goes back into the file. */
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

/**
 * Reads the text of the file. An absent, empty, part-written or unreadable file reads as empty
 * (R6.5): the caller gives `undefined` when it could not read the file.
 */
export function parseAccountFile(text: string | undefined): AccountFileData {
  if (text === undefined || text === "") {
    return EMPTY_ACCOUNT_FILE;
  }
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return EMPTY_ACCOUNT_FILE;
  }
  if (!isPlainObject(value)) {
    return EMPTY_ACCOUNT_FILE;
  }
  return { usage: recordOf("usage", value.usage), credits: recordOf("credits", value.credits) };
}

/** The text to write. Only the known fields go in. */
export function serializeAccountFile(data: AccountFileData): string {
  const usage = recordOf("usage", data.usage);
  const credits = recordOf("credits", data.credits);
  return `${JSON.stringify({ usage, credits })}\n`;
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
 * Whether a time in the file is ahead of the clock by more than `tolerance`. A session takes its
 * clock before its file calls, so a time a little ahead is real: another session wrote it a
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

/** The part of `$.fs.stat` that the shared file needs. */
export type FileStat = { readonly kind: string; readonly version?: number };

/**
 * The three file calls of `$.fs` that the shared file needs. `api.ts` passes `$.fs`; a test
 * passes a stand-in. A write with `ifVersion` answers `{ isSet }` from 2.1.333 on, and nothing on
 * 2.1.332 and older, where the condition has no effect (RES-295).
 */
export type AccountFileCalls = {
  readonly stat: (path: string) => Promise<FileStat>;
  readonly read: (path: string) => Promise<string>;
  readonly write: (path: string, data: string, options: { ifVersion: number }) => Promise<unknown>;
};

/** What a read of the shared file gives: the data, and the version to write at. */
export type AccountFileRead = {
  readonly data: AccountFileData;
  /** 0 for an absent file. `undefined` when no write can be conditional: then no write and no ask. */
  readonly version: number | undefined;
};

/** The shared file at one path. Each read goes to the file, so a start that runs again reads it again (R9.6). */
export type AccountFile = {
  readonly read: () => Promise<AccountFileRead>;
  /** Writes the data only while the file stands at `ifVersion`. True when the write landed. */
  readonly write: (data: AccountFileData, ifVersion: number) => Promise<boolean>;
};

/** The shared file at `path`, through the file calls. No call here throws. */
export function accountFileAt(calls: AccountFileCalls, path: string): AccountFile {
  return {
    async read() {
      let stat: FileStat;
      try {
        stat = await calls.stat(path);
      } catch {
        // Absent, or not reachable: a write with 0 creates it, or misses.
        return { data: EMPTY_ACCOUNT_FILE, version: 0 };
      }
      if (stat.kind !== "file" || stat.version === undefined) {
        return { data: EMPTY_ACCOUNT_FILE, version: undefined };
      }
      try {
        return { data: parseAccountFile(await calls.read(path)), version: stat.version };
      } catch {
        return { data: EMPTY_ACCOUNT_FILE, version: stat.version };
      }
    },
    async write(data, ifVersion) {
      try {
        const answer = await calls.write(path, serializeAccountFile(data), { ifVersion });
        // No answer is 2.1.332 or older: the write landed with no check, so it is no claim.
        return isPlainObject(answer) && answer.isSet === true;
      } catch {
        return false;
      }
    },
  };
}

/**
 * Takes the turn to ask the address now, for all sessions of the config folder (R6.3, R6.5). It
 * reads the file, and while the address is due it writes the time of the ask at the version that
 * it read. A write that misses means another session wrote first: it reads again and decides
 * again. True: this session asks now, and gives the outcome to `recordOutcome` after.
 *
 * Each call costs 2 or 3 file calls, up to 9. A caller on a timer keeps its own next-check time
 * and calls this only after that time, not on each repaint.
 */
export async function claimAsk(
  file: AccountFile,
  address: AccountAddress,
  now: number,
): Promise<boolean> {
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const { data, version } = await file.read();
    if (version === undefined || !isAskDue(data, address, now)) {
      return false;
    }
    if (await file.write(withAsked(data, address, now), version)) {
      return true;
    }
  }
  return false;
}

/**
 * Saves the outcome of one ask in the shared file: the figures of an answer, or the wait after a
 * status 429. It reads the file again first, so it keeps what other sessions wrote meanwhile.
 * True when the file holds the outcome; a failed request has nothing to save.
 */
export async function recordOutcome<Address extends AccountAddress>(
  file: AccountFile,
  address: Address,
  outcome: AskOutcome<Address>,
  now: number,
): Promise<boolean> {
  if (outcome.kind === "failed") {
    return true;
  }
  for (let tries = 0; tries < MAX_TRIES; tries += 1) {
    const { data, version } = await file.read();
    if (version === undefined) {
      return false;
    }
    if (await file.write(withOutcome(data, address, outcome, now), version)) {
      return true;
    }
  }
  return false;
}

/**
 * The data of the shared file for the pills. It costs 2 file calls, so a caller reads on a slow
 * timer or after an ask. The account read puts the figures into the account value with the time
 * of each answer, and each draw applies the age limits to that value (`isAnswerFresh`).
 */
export async function readAccountData(file: AccountFile): Promise<AccountFileData> {
  const { data } = await file.read();
  return data;
}
