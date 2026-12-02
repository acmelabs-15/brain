// The shared account file of SPEC-010 R6.5 (DEC-156): `statusline-account.json` in the data folder
// of the plugin. All sessions of one config folder share it, so the rates of R6.3 hold for all of
// them, and the age limits of R6.6 (DEC-157) decide how long saved figures show.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288). `api.ts` gives the file calls.

/** The name of the shared file in the data folder of the plugin (agent's choice 10). */
export const ACCOUNT_FILE_NAME = "statusline-account.json";

/** One of the two addresses of the account data (R6.2). */
export type AccountAddress = "usage" | "credits";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

/** The rates of R6.3 (DEC-156): the least time between two asks of one address. Constants. */
export const ASK_INTERVAL: Readonly<Record<AccountAddress, number>> = {
  usage: 30 * MINUTE,
  credits: 5 * MINUTE,
};

/** After a status 429, no session asks that address for 1 hour (DEC-156). */
export const REFUSAL_WAIT = HOUR;

/** How long saved figures show (R6.6, DEC-157): usage figures 9 hours, credits amounts 2 hours. */
export const AGE_LIMIT: Readonly<Record<AccountAddress, number>> = {
  usage: 9 * HOUR,
  credits: 2 * HOUR,
};

/**
 * The parts of one answer that the pills use. Task 22 sets their form; this file only keeps an
 * object. It must hold no token, no handle and no organization id (R6.5).
 */
export type AccountFigures = Readonly<Record<string, unknown>>;

/** What the file holds for one address. Each time is in milliseconds since the epoch. */
export type AddressRecord = {
  /** When a session last took the turn to ask the address. */
  readonly askedAt?: number;
  /** After a status 429: no session asks the address before this time. */
  readonly waitUntil?: number;
  /** When the address last answered with figures. */
  readonly answeredAt?: number;
  readonly figures?: AccountFigures;
};

export type AccountFileData = {
  readonly usage: AddressRecord;
  readonly credits: AddressRecord;
};

export const EMPTY_ACCOUNT_FILE: AccountFileData = { usage: {}, credits: {} };

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function timeOf(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

/** Keeps only the known fields with a usable value, so no other key goes back into the file. */
function recordOf(value: unknown): AddressRecord {
  if (!isPlainObject(value)) {
    return {};
  }
  const askedAt = timeOf(value.askedAt);
  const waitUntil = timeOf(value.waitUntil);
  const answeredAt = timeOf(value.answeredAt);
  const figures = isPlainObject(value.figures) ? value.figures : undefined;
  return {
    ...(askedAt === undefined ? {} : { askedAt }),
    ...(waitUntil === undefined ? {} : { waitUntil }),
    // Figures without their answer time cannot pass the age limit, and the reverse shows nothing.
    ...(answeredAt === undefined || figures === undefined ? {} : { answeredAt, figures }),
  };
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
  return { usage: recordOf(value.usage), credits: recordOf(value.credits) };
}

/** The text to write. Only the known fields go in. */
export function serializeAccountFile(data: AccountFileData): string {
  return `${JSON.stringify({ usage: recordOf(data.usage), credits: recordOf(data.credits) })}\n`;
}

/** What one request to an address gave. Task 22 makes it from the status and the answer. */
export type AskOutcome =
  | { readonly kind: "answered"; readonly figures: AccountFigures }
  /** Status 429. */
  | { readonly kind: "refused" }
  /** Any other end: no answer, another status, an answer the mod cannot use. */
  | { readonly kind: "failed" };

function withRecord(
  data: AccountFileData,
  address: AccountAddress,
  record: AddressRecord,
): AccountFileData {
  return address === "usage" ? { ...data, usage: record } : { ...data, credits: record };
}

/**
 * Whether a session may ask the address now (R6.3). A time ahead of the clock counts only when it
 * can be real: an ask is never in the future, and a wait is never longer than 1 hour. So a clock
 * that was set back cannot stop the asks for long.
 */
export function isAskDue(data: AccountFileData, address: AccountAddress, now: number): boolean {
  const { askedAt, waitUntil } = data[address];
  if (waitUntil !== undefined && now < waitUntil && waitUntil <= now + REFUSAL_WAIT) {
    return false;
  }
  return askedAt === undefined || askedAt > now || now - askedAt >= ASK_INTERVAL[address];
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
export function withOutcome(
  data: AccountFileData,
  address: AccountAddress,
  outcome: AskOutcome,
  now: number,
): AccountFileData {
  const record = data[address];
  if (outcome.kind === "refused") {
    return withRecord(data, address, { ...record, waitUntil: now + REFUSAL_WAIT });
  }
  const isNewer = record.answeredAt === undefined || record.answeredAt <= now;
  if (outcome.kind === "answered" && isNewer) {
    return withRecord(data, address, { ...record, answeredAt: now, figures: outcome.figures });
  }
  return data;
}

/**
 * The saved figures of the address while they are younger than the age limit (R6.6), else
 * `undefined`: the pills then act as with no account data (DEC-157).
 */
export function freshFigures(
  data: AccountFileData,
  address: AccountAddress,
  now: number,
): AccountFigures | undefined {
  const { answeredAt, figures } = data[address];
  if (answeredAt === undefined || answeredAt > now || now - answeredAt >= AGE_LIMIT[address]) {
    return undefined;
  }
  return figures;
}
