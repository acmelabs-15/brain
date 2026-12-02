// The account data in the pills (SPEC-010 R6.4, R6.6, R6.7, DEC-157, DEC-188): what the usage
// pills, the usage credits pill and the progress icon of the model pill get from the shared
// account file. A figure that is too old is absent, and no pill shows a mark for it: a pill only
// loses the parts that need the data. `account-facts.ts` reads the file; the pill functions take
// the inputs.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountCredits, allModelsLimitOf, modelLimitOf, takesPartInAccountData } from "./account";
import type { AccountFacts } from "./account-facts";
import { freshFigures } from "./account-file";
import type { AccountFigures, RateLimit } from "./pills-right";
import type { OptionValues } from "./values";

/** What the pills get from the account data at one draw. */
export type AccountPillInputs = {
  /** `account` of the right group; absent with no account data. */
  readonly account?: AccountFigures;
  /** `weeklyPercent` of the model pill; absent with no limit at all: the robot icon shows. */
  readonly weeklyPercent?: number;
};

/** The facts of one draw that decide what the pills get from the account data. */
export type AccountPillFacts = {
  /** The account facts, as last read: the login, the token variable and the shared account file. */
  readonly facts: AccountFacts;
  readonly options: OptionValues;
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
 * (DEC-157). The rule of `takesPartInAccountData` holds here for each caller: a session with no
 * login, with a token variable or with the option `off` shows no saved account data (R6.7).
 * `account-facts.ts` uses the rule too, only to read no file that the session does not show.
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
  const { facts, now } = input;
  const { data } = facts;
  const shown = data !== undefined && takesPartInAccountData(input.options, facts);
  const usage = shown ? freshFigures(data, "usage", now) : undefined;
  const credits = shown ? accountCredits(usage, freshFigures(data, "credits", now)) : undefined;
  const weekly =
    (usage && modelLimitOf(usage, input.modelId)) ??
    input.rateLimits.find((limit) => limit.kind === "seven_day") ??
    (usage && allModelsLimitOf(usage));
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
