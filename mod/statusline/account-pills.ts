// The account data in the pills (SPEC-010 R6.4, R6.6, R6.7, DEC-157): what the usage pills, the
// usage credits pill and the progress icon of the model pill get from the shared account file.
// A figure that is too old is absent, and no pill shows a mark for it: a pill only loses the parts
// that need the data. `draw.ts` reads the facts; the pill functions take the inputs.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountCredits, modelLimitOf, weeklyLimitOfModel } from "./account";
import { freshFigures, isPlainObject } from "./account-file";
import type { AccountFileData } from "./account-file";
import type { AccountFigures, RateLimit } from "./pills-right";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

/**
 * `cachedExtraUsageDisabledReason` of the text of the config file of Claude Code, `.claude.json`
 * (R2.6, DEC-157): a text that says why extra usage is off, or null. `undefined` when the key is
 * absent, when its value is of another type, and when the file is not readable: the usage credits
 * pill then shows by the account data (agent's choice 4). Only the key at the top of the file
 * counts.
 */
export function extraUsageDisabledReasonOf(configText?: string): string | null | undefined {
  if (configText === undefined) {
    return undefined;
  }
  let config: unknown;
  try {
    config = JSON.parse(configText);
  } catch {
    return undefined;
  }
  const reason = isPlainObject(config) ? config.cachedExtraUsageDisabledReason : undefined;
  return typeof reason === "string" || reason === null ? reason : undefined;
}

/**
 * Whether a session shows saved account data: the option `statuslineAccountData` is `on` and the
 * person has a login (DEC-157). The shared file can hold the figures of another session of the
 * config folder; a session with an API key has no part in that account.
 */
export function showsAccountData(options: OptionValues, hasLogin: boolean): boolean {
  return hasLogin && pickValue(options, "statuslineAccountData") === "on";
}

/** What the pills get from the account data at one draw. */
export type AccountPillInputs = {
  /** `account` of the right group; absent with no account data. */
  readonly account?: AccountFigures;
  /** `weeklyPercent` of the model pill; absent with no limit at all: the robot icon shows. */
  readonly weeklyPercent?: number;
};

/** The facts of one draw that decide what the pills get from the account data. */
export type AccountPillFacts = {
  /** The data of the shared account file, as last read; absent with no file. */
  readonly data?: AccountFileData;
  readonly options: OptionValues;
  /** The person has a login: a handle of the kind `bearer` (DEC-157). */
  readonly hasLogin: boolean;
  /** `$.session.usage().rateLimits`; empty in fast mode. */
  readonly rateLimits: readonly RateLimit[];
  /** `$.session.model()`. */
  readonly modelId?: string;
  /** The clock time, in milliseconds since 1970. */
  readonly now: number;
};

/**
 * The inputs of the pills from the account data, with the age limits of R6.6: usage figures show
 * for 9 hours and credits amounts for 2 hours; after that the pills act as with no account data
 * (DEC-157).
 *
 * The progress icon of the model pill shows, in this order (R6.4):
 * 1. the weekly limit that the account data has for the model of the session;
 * 2. else the `seven_day` limit of `rateLimits`, which Claude Code keeps current;
 * 3. else the weekly limit for all models of the account data (a session in fast mode);
 * 4. else nothing: the robot icon.
 * Steps 2 and 3 are the same limit from two sources, in the order of the script
 * (`~/.claude/statusline.ts`), which the usage pill `7d` has too.
 */
export function accountPillInputs(facts: AccountPillFacts): AccountPillInputs {
  const { data, now } = facts;
  const shown = data !== undefined && showsAccountData(facts.options, facts.hasLogin);
  const usage = shown ? freshFigures(data, "usage", now) : undefined;
  const credits = shown ? accountCredits(usage, freshFigures(data, "credits", now)) : undefined;
  const weekly =
    (usage === undefined ? undefined : modelLimitOf(usage, facts.modelId)) ??
    facts.rateLimits.find((limit) => limit.kind === "seven_day") ??
    (usage === undefined ? undefined : weeklyLimitOfModel(usage, facts.modelId));
  const account: AccountFigures = {
    ...(usage?.fiveHour === undefined ? {} : { fiveHour: usage.fiveHour }),
    ...(usage?.sevenDay === undefined ? {} : { sevenDay: usage.sevenDay }),
    ...(credits === undefined ? {} : { credits }),
  };
  return {
    ...(Object.keys(account).length === 0 ? {} : { account }),
    ...(weekly === undefined ? {} : { weeklyPercent: weekly.percentUsed }),
  };
}
