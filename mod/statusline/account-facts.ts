// The account read (SPEC-010 R2.6, R6, R16.3, R16.7, DEC-157, DEC-188). It reads the account
// facts: whether a token variable is set, whether the person has a login, the key
// `cachedExtraUsageDisabledReason` of the config file of Claude Code, and the shared account data
// of the store (R16.6). It writes the state value `statuslineAccount`, which holds only what the
// account pills draw (`accountValueOf` of `account-pills.ts`). The facts change slowly, so the
// read runs at `session.start` and each minute, beside the draws: a draw reads the state value
// and makes no call for the account. The read runs the round of the account data of this session
// first (R6), so a new answer of the round shows after the same read, and the round has the gate
// rule of the read (R16.11). `api.ts` gives the calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { takesPartInAccountData } from "./account";
import type { AccountSession } from "./account";
import type { AccountFileData } from "./account-file";
import { isPlainObject } from "./account-file";
import { accountValueOf } from "./account-pills";
import { takeIntoCopy, writeState } from "./atoms";
import type { StateRead, WriterCalls } from "./atoms";
import { accountCanRunFastMode } from "./fast-mode";
import { writeAccountFact } from "./focus-hooks";
import type { FocusCalls, ModMemory } from "./focus-hooks";
import { settled } from "./settled";
import { pickValue } from "./values";
import type { OptionValues } from "./values";
import { isGateClosed } from "./version-gate";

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
  /**
   * The shared account data (R6.5): one read of the store value `statuslineAccount`. `undefined`
   * when the store did not answer.
   */
  readonly accountData: () => Promise<AccountFileData | undefined>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/**
 * The account facts, as one read gives them. The login and the token variable are the facts of
 * the rule `takesPartInAccountData`. A fact that no pill needs is not read and is false. The
 * facts stay in the memory of the mod: the state value has only what the pills draw (R16.7).
 */
export type AccountFacts = AccountSession & {
  /** `cachedExtraUsageDisabledReason` of the config file; absent when the key is absent. */
  readonly extraUsageDisabledReason?: string | null;
  /**
   * The shared account data; absent for a session that takes no part in the account data, and
   * when the store answered no read yet.
   */
  readonly data?: AccountFileData;
};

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
 *   then reads no file and no store value.
 * - It reads the config file only for the usage credits pill, and the store value only while the
 *   session takes part in the account data (`takesPartInAccountData`). A session with a token
 *   variable takes no part (DEC-188): it keeps its usage credits pill, with no amounts.
 * - A config file that cannot be read keeps the answer of `previous`, the read before, so a file
 *   that Claude Code writes at that moment does not change the pill.
 * - A store that does not answer keeps the shared data of `previous` too, and one line goes to
 *   the debug log. A store call can reject when another session holds the lock of the store, and
 *   one such read must not take the account figures off the pills for a minute. The age limits
 *   of R6.6 hold for the kept data, as for each other.
 */
export async function readAccountFacts(
  calls: AccountFactCalls,
  options: OptionValues,
  previous?: AccountFacts,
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
  const takesPart = takesPartInAccountData(options, session);
  const [reason, stored] = await Promise.all([
    showsCreditsPill
      ? settled(
          async () => extraUsageDisabledReasonOf(await calls.configText()),
          previous?.extraUsageDisabledReason,
        )
      : undefined,
    takesPart ? settled(calls.accountData, undefined) : undefined,
  ]);
  if (takesPart && stored === undefined) {
    calls.log("statusline store statuslineAccount: not read");
  }
  const data = takesPart ? (stored ?? previous?.data) : undefined;
  return {
    ...session,
    ...(reason === undefined ? {} : { extraUsageDisabledReason: reason }),
    ...(data === undefined ? {} : { data }),
  };
}

/** What the account read keeps between two reads in one copy of the mod. */
export type AccountMemory = {
  /** The facts of the last read that ended; absent before the first one ends. */
  facts?: AccountFacts;
  /** The read that runs. One read at a time. */
  running?: Promise<void>;
  /** A start came while a read ran: its source can be newer, so one more read follows. */
  again: boolean;
};

export function newAccountMemory(): AccountMemory {
  return { again: false };
}

/**
 * What the account read uses of the memory of one copy of the mod: the writer of the state
 * values, what the keyboard focus keeps, and what the account read keeps.
 */
export type AccountReadMemory = ModMemory & { readonly account: AccountMemory };

/**
 * The mods API calls of the account read, each as `api.ts` spells it: the calls of the account
 * facts, the clock, the round of the account data, and the calls of the focus value with those
 * of the writer, for the fact that the read writes while the focus is on (R16.8).
 */
export type AccountReadCalls = AccountFactCalls &
  FocusCalls & {
    /** `$.clock.now()`. */
    readonly now: () => Promise<number>;
    /**
     * One round of the account data of this session (R6.1 to R6.3, `askAccountData`): it asks
     * each address that is due, and it saves each answer in the store.
     */
    readonly round: () => Promise<void>;
  };

/** The read of the account value, as `api.ts` spells it. */
export type AccountGetCalls = {
  readonly getState: {
    /**
     * `$.state.get` of the state value `statuslineAccount`: absent at version 0 while it is not
     * written. In a draw the call subscribes the site of the draw.
     */
    readonly statuslineAccount: () => Promise<StateRead<"statuslineAccount">>;
  };
};

/**
 * Writes the account value of the facts of the last account read, when it changed (R16.4). The
 * value has the weekly limit of the model of the session value, as the writer's copy has it now.
 * Before the first account read ends it writes nothing.
 */
export function writeAccountValue(
  memory: AccountReadMemory,
  calls: WriterCalls,
  options: OptionValues,
): Promise<void> {
  const { facts } = memory.account;
  if (facts === undefined) {
    return Promise.resolve();
  }
  const modelId = memory.writer.copy.statuslineSession?.modelId;
  const value = accountValueOf(facts, options, modelId);
  return writeState(memory.writer, calls, "statuslineAccount", value);
}

/**
 * Works out whether the account can run fast mode (R15.7), from the account value as the writer's
 * copy has it and the clock time `now`, in milliseconds since 1970. At a change of the answer,
 * the facts of the focus value are written again while the focus is on (R16.8). The age limits
 * of R6.6 follow the clock, so the answer can change with no new account value: each account
 * read and each tick of the timer (`checkClock`) ask here with their clock. Before the first
 * write of the account value it does nothing. It never rejects.
 */
export function writeAccountRule(
  memory: AccountReadMemory,
  calls: FocusCalls,
  now: number,
): Promise<void> {
  const account = memory.writer.copy.statuslineAccount;
  return account === undefined
    ? Promise.resolve()
    : writeAccountFact(memory, calls, accountCanRunFastMode(account, now));
}

/**
 * One read of the account facts, one write of the account value at a change, and the rule for
 * fast mode.
 */
async function readAndWrite(
  memory: AccountReadMemory,
  calls: AccountReadCalls,
  options: OptionValues,
): Promise<void> {
  const { account } = memory;
  account.facts = await readAccountFacts(calls, options, account.facts);
  await writeAccountValue(memory, calls, options);
  await writeAccountRule(memory, calls, await settled(calls.now, Date.now()));
}

/**
 * One round of the account data of this session. An error of the round goes to the debug log,
 * and the read after it still runs.
 */
async function runRound(calls: AccountReadCalls): Promise<void> {
  try {
    await calls.round();
  } catch (error) {
    calls.log(`statusline account data: ${String(error)}`);
  }
}

/**
 * The reads of one start: `before`, then one round of the account data and one read after it,
 * and one more of each while a start came in that time. The round comes first, because it can
 * save a new answer in the store (R16.3). It never rejects: an error goes to the debug log, and
 * the value stays.
 */
async function runAccountReads(
  memory: AccountReadMemory,
  calls: AccountReadCalls,
  options: OptionValues,
  before?: () => Promise<void>,
): Promise<void> {
  const { account } = memory;
  try {
    await before?.();
    do {
      account.again = false;
      await runRound(calls);
      await readAndWrite(memory, calls, options);
    } while (account.again);
  } catch (error) {
    calls.log(`statusline read of statuslineAccount: ${String(error)}`);
  } finally {
    account.running = undefined;
  }
}

/**
 * Starts the round and the read, or asks the read that runs for one more of each after it. While
 * a gate of R1.2 is closed, neither starts (R16.11, agent's choices 94 and 98): a round sends
 * requests on the login of the person, and its answer shows nowhere then.
 */
function startAccountReads(
  memory: AccountReadMemory,
  calls: AccountReadCalls,
  options: OptionValues,
  before?: () => Promise<void>,
): Promise<void> {
  const { account } = memory;
  if (isGateClosed(memory.writer.copy.statuslineHost)) {
    return Promise.resolve();
  }
  if (account.running !== undefined) {
    account.again = true;
    return account.running;
  }
  const running = runAccountReads(memory, calls, options, before);
  account.running = running;
  return running;
}

/**
 * The account read, which writes the state value `statuslineAccount` (R16.3, R16.7): one round of
 * the account data of this session, then one read of the account facts, and one write when the
 * value changed (R16.4). The write draws each site that read the value; no draw makes a call for
 * the account. The start function starts it each minute (`start.ts`). A start while a read runs
 * gives one more round and one more read after that one, because the running read can have the
 * data of before. A hook does not wait for it.
 */
export function readAccount(
  memory: AccountReadMemory,
  calls: AccountReadCalls,
  options: OptionValues,
): Promise<void> {
  return startAccountReads(memory, calls, options);
}

/**
 * The start of the account value in a copy of the mod (`session.start`, R16.5). A reload of the
 * mod keeps the state value: the new copy first reads it into its writer's copy (`takeIntoCopy`),
 * so the account read then writes only what differs. In a new session the value is absent, and
 * the read writes it. A failed read of the state value leaves the copy as it is, and one line
 * goes to the debug log. One read comes before the first round: the value then has the stored
 * figures at once (R16.6), and no pill waits for a request. The gate read starts it when it finds
 * the gates of R1.2 open (`startReads` of `session-read.ts`), so the round runs at once then. It
 * never rejects.
 */
export function startAccount(
  memory: AccountReadMemory,
  calls: AccountReadCalls & AccountGetCalls,
  options: OptionValues,
): Promise<void> {
  return startAccountReads(memory, calls, options, async () => {
    try {
      const { value } = await calls.getState.statuslineAccount();
      takeIntoCopy(memory.writer, "statuslineAccount", value);
    } catch (error) {
      calls.log(`statusline state statuslineAccount: not read, ${String(error)}`);
    }
    await readAndWrite(memory, calls, options);
  });
}
