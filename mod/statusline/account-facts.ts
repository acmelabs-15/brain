// The account facts of a draw (SPEC-010 R2.6, R6, DEC-157, DEC-188): whether a token variable is
// set, whether the person has a login, the key `cachedExtraUsageDisabledReason` of the config file
// of Claude Code, and the data of the shared account file. They change slowly, so the mod reads
// them at the first draw, each minute and after each round of the account data. `api.ts` gives
// the calls; a test gives a stand-in. `account-pills.ts` turns the facts into the inputs of the
// pills.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { takesPartInAccountData } from "./account";
import type { AccountSession } from "./account";
import type { AccountFileData } from "./account-file";
import { isPlainObject } from "./account-file";
import { settled } from "./settled";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

/**
 * `cachedExtraUsageDisabledReason` of the text of the config file of Claude Code, `.claude.json`
 * (R2.6, DEC-157): a text that says why extra usage is off, or null. `undefined` when the key is
 * absent or its value is of another type: the usage credits pill then shows by the account data
 * (agent's choice 4). Only the key at the top of the file counts. It throws for a text that is no
 * JSON, such as a file that Claude Code writes at that moment.
 */
export function extraUsageDisabledReasonOf(configText: string): string | null | undefined {
  const config: unknown = JSON.parse(configText);
  const reason = isPlainObject(config) ? config.cachedExtraUsageDisabledReason : undefined;
  return typeof reason === "string" || reason === null ? reason : undefined;
}

/** The mods API calls of the account facts, each as `api.ts` spells it. */
export type AccountFactCalls = {
  /** `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set (DEC-188); never its value. */
  readonly tokenVariableSet: () => Promise<boolean>;
  /** `$.session.authorize()` gives a handle of the kind `bearer`: the person has a login (DEC-157). */
  readonly hasLogin: () => Promise<boolean>;
  /** The text of the config file of Claude Code, `.claude.json` (R2.6). */
  readonly configText: () => Promise<string>;
  /** The data of the shared account file (R6.5), or `undefined` with no file. */
  readonly accountData: () => Promise<AccountFileData | undefined>;
};

/**
 * The account facts, as the last read gave them. The login and the token variable are the facts
 * of the rule `takesPartInAccountData`. The draw reads them here, one time each minute, so that
 * no draw makes a call for them. A fact that no pill needs is not read and is false.
 */
export type AccountFacts = AccountSession & {
  /** `cachedExtraUsageDisabledReason` of the config file; absent when the key is absent. */
  readonly extraUsageDisabledReason?: string | null;
  /**
   * The data of the shared account file; absent with no file, and for a session that takes no
   * part in the account data.
   */
  readonly data?: AccountFileData;
};

/** What the draw keeps between two draws: the last answer and a read that runs. */
export type AccountFactsState = {
  /** The time the last read started. */
  readAt: number;
  /** A round of the account data ended after the last read started: the file can be newer. */
  stale: boolean;
  /** The answer of the last read that ended; absent before the first one ends. */
  latest?: AccountFacts;
  /** The read that runs. One read at a time. */
  reading?: Promise<AccountFacts>;
};

// A round of the account data runs each minute, and an address answers at most each 5 minutes
// (R6.3). The config file can be near 1 MB, so the mod does not read it more often.
export const ACCOUNT_READ_MS = 60_000;

export function newAccountFactsState(): AccountFactsState {
  return { readAt: 0, stale: false };
}

/**
 * A round of the account data ended (R6.3): the shared account file can hold a new answer, so the
 * next draw starts a new read beside it.
 */
export function markStale(state: AccountFactsState): void {
  state.stale = true;
}

/** The facts of a session with a login, for the question if the rule can let it take part. */
function withLogin(tokenVariableSet: boolean): AccountSession {
  return { hasLogin: true, tokenVariableSet };
}

/**
 * One read of the account facts. It never rejects: each read has its fallback.
 * - It asks for a fact only while a pill needs the answer. With the option
 *   `statuslineAccountData` `off` it reads no token variable. With that option `off`, or with a
 *   token variable, and the usage credits pill `off`, it does not ask for the login handle. A
 *   fact that it does not ask for is false.
 * - Variables that cannot be read count as a token variable, and a failed `authorize` counts as
 *   no login: the session then takes no part in the account data.
 * - A person with no login gets no usage credits pill and no account data (DEC-157), so the mod
 *   then reads no file.
 * - It reads the config file only for the usage credits pill, and the shared file only while the
 *   session takes part in the account data (`takesPartInAccountData`). A session with a token
 *   variable takes no part (DEC-188): it keeps its usage credits pill, with no amounts.
 * - A config file that cannot be read keeps the answer of the read before, so a file that Claude
 *   Code writes at that moment does not change the pill.
 */
async function readAccountFacts(
  calls: AccountFactCalls,
  options: OptionValues,
  previous: AccountFacts | undefined,
): Promise<AccountFacts> {
  const showsCreditsPill = pickValue(options, "statuslineUsageCredits") === "on";
  // The token variables decide something only while a session with a login can take part.
  const tokenVariableSet = takesPartInAccountData(options, withLogin(false))
    ? await settled(calls.tokenVariableSet, true)
    : false;
  // The login decides something only for the usage credits pill and for the account data.
  const needsLogin =
    showsCreditsPill || takesPartInAccountData(options, withLogin(tokenVariableSet));
  const hasLogin = needsLogin ? await settled(calls.hasLogin, false) : false;
  const session: AccountSession = { hasLogin, tokenVariableSet };
  if (!hasLogin) {
    return session;
  }
  const [reason, data] = await Promise.all([
    showsCreditsPill
      ? settled(
          async () => extraUsageDisabledReasonOf(await calls.configText()),
          previous?.extraUsageDisabledReason,
        )
      : undefined,
    takesPartInAccountData(options, session) ? settled(calls.accountData, undefined) : undefined,
  ]);
  return {
    ...session,
    ...(reason === undefined ? {} : { extraUsageDisabledReason: reason }),
    ...(data === undefined ? {} : { data }),
  };
}

/** One read; its answer is the last answer from then on. */
async function readInto(
  state: AccountFactsState,
  calls: AccountFactCalls,
  options: OptionValues,
): Promise<AccountFacts> {
  const facts = await readAccountFacts(calls, options, state.latest);
  state.latest = facts;
  state.reading = undefined;
  return facts;
}

/**
 * Starts a read. It clears `stale` first: a round that ends while the read runs sets it again, so
 * the draw after the read starts one more. `readInto` waits at least one time before it ends, so
 * `reading` is set here before `readInto` clears it.
 */
function startRead(
  state: AccountFactsState,
  calls: AccountFactCalls,
  options: OptionValues,
  now: number,
): Promise<AccountFacts> {
  state.readAt = now;
  state.stale = false;
  const reading = readInto(state, calls, options);
  state.reading = reading;
  return reading;
}

/**
 * The account facts for a draw. The first draw waits for the first read. After that, a read each
 * minute and after each round of the account data runs beside the draws, and each draw takes the
 * last answer, so no draw waits for a file.
 */
export async function accountFacts(
  state: AccountFactsState,
  calls: AccountFactCalls,
  options: OptionValues,
  now: number,
): Promise<AccountFacts> {
  if (state.latest === undefined) {
    return await (state.reading ?? startRead(state, calls, options, now));
  }
  const age = now - state.readAt;
  // An age below 0 is a clock that was set back: the mod reads again.
  const due = state.stale || age >= ACCOUNT_READ_MS || age < 0;
  if (due && state.reading === undefined) {
    void startRead(state, calls, options, now);
  }
  return state.latest;
}
