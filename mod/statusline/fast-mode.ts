// Fast mode in the keyboard focus of the statusline (SPEC-010 R15.4, R15.7, DEC-187, DEC-190,
// DEC-193): the rules that say whether fast mode can be used now. The hint `f` and the key `f` of the model
// pill use them (`focus.ts`), and the FAST MODE control of the Model dialog.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { accountCredits, takesPartInAccountData } from "./account";
import type { AccountFacts } from "./account-facts";
import { freshFigures } from "./account-file";
import type { OptionValues } from "./values";

/** What `accountCanRunFastMode` reads: the inputs that the account data of the pills has too. */
export type FastModeAccount = {
  /** The account facts, as the draw last read them (`accountFacts`). */
  readonly facts: AccountFacts;
  readonly options: OptionValues;
  /** The clock time, in milliseconds since 1970, for the age limits of R6.6. */
  readonly now: number;
};

/**
 * Whether the account can run fast mode, by the account data of R6 (R15.7, DEC-190, agent's
 * choice 54). It cannot in three cases:
 * 1. Usage credits are off: `cachedExtraUsageDisabledReason` of the config file is a text, as
 *    the usage credits pill reads it (R2.6).
 * 2. No usage credits are left: the amount left is 0 or less.
 * 3. The monthly limit is reached: the amount used this month is the monthly limit or more.
 *
 * Where the mod does not know, the account counts as able to run fast mode:
 * - in a session that takes no part in the account data (R6.7, DEC-188): no login, a token
 *   variable, or the option `statuslineAccountData` `off`. The config file and the shared account
 *   file can belong to another account then;
 * - with no shared account file, and with credits figures that are too old (R6.6). Case 3 also
 *   needs usage figures that are not too old.
 * A monthly limit that is not above 0 is no limit, as for the usage credits pill.
 */
export function accountCanRunFastMode(account: FastModeAccount): boolean {
  const { facts, options, now } = account;
  if (!takesPartInAccountData(options, facts)) {
    return true;
  }
  const reason = facts.extraUsageDisabledReason;
  if (typeof reason === "string" && reason !== "") {
    return false;
  }
  const credits = facts.data === undefined ? undefined : freshFigures(facts.data, "credits", now);
  if (facts.data === undefined || credits === undefined) {
    return true;
  }
  if (credits.leftUsd <= 0) {
    return false;
  }
  const amounts = accountCredits(freshFigures(facts.data, "usage", now), credits);
  const limit = amounts?.monthlyLimitUsd;
  return amounts === undefined || limit === undefined || !(limit > 0) || amounts.usedUsd < limit;
}

/** What `canChangeFastMode` reads of the facts of a draw. */
export type FastModeFacts = {
  /** The value of the `fast` row of `$.config.list()`: fast mode is on. Absent with no row. */
  readonly fastRow?: boolean;
  /** The account can run fast mode, by the account data (`accountCanRunFastMode`). */
  readonly accountCanRunFastMode: boolean;
};

/**
 * Whether a person can change fast mode now (R15.4, R15.7): `$.config.list()` has the `fast` row,
 * and the account can run fast mode (DEC-190) or fast mode is on. While fast mode is on, the
 * change is to off, which stays usable when the account cannot run fast mode (DEC-193). The hint
 * `f` with its key and the FAST MODE control of the Model dialog both ask here. Each adds its own
 * Haiku rule: the model of the session for the hint, the chosen model for the control.
 */
export function canChangeFastMode(facts: FastModeFacts): boolean {
  return facts.fastRow !== undefined && (facts.accountCanRunFastMode || facts.fastRow);
}

/**
 * Whether a model id, as `$.session.model()` gives it, names a Haiku model. Fast mode does not
 * run on Haiku (R15.4, R15.7). An unknown model is not Haiku.
 */
export function isHaiku(modelId: string | undefined): boolean {
  return modelId !== undefined && modelId.toLowerCase().includes("haiku");
}
