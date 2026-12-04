// The state values of the statusline (SPEC-010 R16.2, DEC-195): the five values that R16 adds and
// the cut of the key `t`, each as an atom, and the writer of R16.4 with its copy of each value and
// the write after a draw. `types/index.d.ts` declares the same shapes for Claude Code. `api.ts`
// gives the mods API calls of the writer; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { CutSwitch } from "./actions";
import type { FocusState } from "./focus";
import type { RepoInput } from "./pills-left";
import type { AccountUsage, RateLimit } from "./pills-right";

/** The values that Claude Code owns (R16.2). A field with `?` is absent while the mod does not know it. */
export type SessionValue = {
  /** `$.session.cwd()`. */
  readonly directory: string;
  /** `$.session.model()`. */
  readonly modelId?: string;
  /** `modelLabel` of `$.session.usage({ breakdown: "summary" })`. */
  readonly modelName?: string;
  /** The last `turn.step` of the main conversation (R16.9). */
  readonly effortStep?: { readonly level?: string };
  /** The last text of the live `Welcome` site (R16.9). */
  readonly effortWelcome?: string;
  /** The newer one of the two notes of the effort level. */
  readonly effortNewer?: "step" | "welcome";
  /** `CLAUDE_CODE_EFFORT_LEVEL`, read at the start. */
  readonly effortVariable?: string;
  /** The saved setting of this model. */
  readonly effortSaved?: string;
  /** Fast mode is on; absent with no `fast` row. */
  readonly fast?: boolean;
  readonly context: { readonly tokens?: number; readonly window: number };
  readonly usageLimits: readonly RateLimit[];
};

/** The git facts of R2 and the pull request number, or `null` outside a git working copy. */
export type RepoValue = RepoInput | null;

/**
 * Only what the account pills draw (R16.7, agent's choice 81). Each plugin can read the value, so
 * it holds no token, no handle, no account id and no organization id. The account read writes it
 * (`account-facts.ts`). A session with no account data (R6.7) has the two facts and no figures.
 */
export type AccountValue = {
  /**
   * The usage credits pill shows (R2.6): its option is on, the person has a login, and the config
   * file of Claude Code does not say that usage credits are off.
   */
  readonly creditsPillShows: boolean;
  /**
   * Usage credits are off by the config file of Claude Code (R2.6), in a session that takes part
   * in the account data: the rule for fast mode reads it (R15.7). False with no account data.
   */
  readonly creditsOff: boolean;
  /** The figures of the last usage answer; absent with no answer. */
  readonly usage?: {
    /** The time of the answer, in milliseconds since 1970, for the age limit of R6.6. */
    readonly answeredAt: number;
    readonly fiveHour?: AccountUsage;
    readonly sevenDay?: AccountUsage;
    /** The used share of the weekly limit of the model of the session alone (R6.4). */
    readonly modelWeeklyPercent?: number;
    /** The used share of the weekly limit for all models (R6.4). */
    readonly allModelsWeeklyPercent?: number;
  };
  /** The figures of the last credits answer, in US dollars; absent with no answer. */
  readonly credits?: {
    /** The time of the credits answer, in milliseconds since 1970 (R6.6). */
    readonly answeredAt: number;
    /** The amount left. */
    readonly leftUsd: number;
    /** The amount of one auto reload, when auto reload is on. */
    readonly autoReloadUsd?: number;
    /**
     * The amount used this month, from the usage answer: its age limit is the one of `usage`.
     * Absent while the usage answer does not say that usage credits are on: the usage credits
     * pill then shows no amounts.
     */
    readonly usedUsd?: number;
    /** The monthly limit, with the amount used. */
    readonly monthlyLimitUsd?: number;
  };
};

/**
 * The two gates of R1.2 that the mod reads, three facts that are fixed for a process, and reduced
 * motion.
 */
export type HostValue = {
  /** The managed settings name a `statusLine` command (R1.2, agent's choice 187). */
  readonly commandSet: boolean;
  readonly isScreenReader: boolean;
  /** The version of Claude Code. */
  readonly version?: string;
  /** `platform` of `$.session.info()`. */
  readonly platform?: string;
  /** The session has `BRAIN_STATUSLINE_TEST_DIALOG=1` (agent's choice 44). */
  readonly testDialog: boolean;
  /**
   * The setting `prefersReducedMotion` of Claude Code is `true`: the body of a dialog jumps to
   * its row in one step (R15.5, DEC-209, agent's choice 126).
   */
  readonly reducedMotion: boolean;
};

/** The keyboard focus of R15 (R16.8): the focus state of `focus.ts` as JSON. */
export type FocusValue = Readonly<FocusState>;

/**
 * The state values of the writer, each under its key of `plugin: "brain"`: the five values that
 * R16 adds, and the cut of the key `t`, which the mod also writes again after `/clear` (R16.5,
 * agent's choice 83). The flag of the session-end message is not here: it is never written again.
 */
export type StateValues = {
  readonly statuslineSession: SessionValue;
  readonly statuslineRepo: RepoValue;
  readonly statuslineAccount: AccountValue;
  readonly statuslineHost: HostValue;
  readonly statuslineFocus: FocusValue;
  /** The fixed cut of the directory name for this session, which the key `t` sets (R15.6). */
  readonly statuslineSessionDirectoryCut: CutSwitch;
};

export type StateKey = keyof StateValues;

/**
 * A state value as an atom: its reference and its initial, as plain data. The initial is
 * `undefined`: a value that is not written reads as absent (R16.2).
 *
 * `claude plugin validate` takes a reference only as a literal at the call or in a const of the
 * file of the call, so a call of `api.ts` cannot name an atom of this file. `api.ts` writes each
 * reference again and holds it to this file with `satisfies typeof sessionAtom.ref`, as
 * `register.ts` does for the name of the focus command.
 */
export type StateAtom<Key extends StateKey> = {
  readonly ref: { readonly plugin: "brain"; readonly key: Key };
  readonly initial: StateValues[Key] | undefined;
};

export const sessionAtom: StateAtom<"statuslineSession"> = {
  ref: { plugin: "brain", key: "statuslineSession" },
  initial: undefined,
};

export const repoAtom: StateAtom<"statuslineRepo"> = {
  ref: { plugin: "brain", key: "statuslineRepo" },
  initial: undefined,
};

export const accountAtom: StateAtom<"statuslineAccount"> = {
  ref: { plugin: "brain", key: "statuslineAccount" },
  initial: undefined,
};

export const hostAtom: StateAtom<"statuslineHost"> = {
  ref: { plugin: "brain", key: "statuslineHost" },
  initial: undefined,
};

export const focusAtom: StateAtom<"statuslineFocus"> = {
  ref: { plugin: "brain", key: "statuslineFocus" },
  initial: undefined,
};

export const directoryCutAtom: StateAtom<"statuslineSessionDirectoryCut"> = {
  ref: { plugin: "brain", key: "statuslineSessionDirectoryCut" },
  initial: undefined,
};

/** The mods API calls of the writer, each as `api.ts` spells it. */
export type WriterCalls = {
  /**
   * `$.state.set` of each state value. With `ifVersion` the write lands only while the value
   * stands at that version: `isSet` is false when another write came first, and nothing changed
   * then. Claude Code refuses the call while a render hook of the mod draws: it rejects then
   * (RES-307, run s1).
   */
  readonly setState: {
    readonly [Key in StateKey]: (
      value: StateValues[Key],
      options?: { readonly ifVersion: number },
    ) => Promise<{ readonly isSet: boolean }>;
  };
  /** `$.clock.after(0, fn)`. */
  readonly after: (fn: () => void) => unknown;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/**
 * The writer of the state values in one copy of the mod (R16.4). A write of an equal value draws
 * the site again too (RES-308, run s1), so the writer keeps a copy of each value and writes only a
 * value that differs from it (agent's choice 75). No draw and no key reads the copy.
 */
export type StateWriter = {
  /**
   * The writer's copy: the last value that the mod wrote to each state value, or writes now. A
   * value that Claude Code did not take is not in the copy.
   */
  readonly copy: { -readonly [Key in StateKey]?: StateValues[Key] };
};

/** The most times that a refused write goes again (agent's choice 76). */
const AGAIN_AT_MOST = 5;

export function newStateWriter(): StateWriter {
  return { copy: {} };
}

/**
 * Takes a state value into the writer's copy, as a read gave it: `session.start` does that for
 * each value that Claude Code kept through a reload of the mod (R16.5). The copy takes the value
 * only while it has none for that key. A write that came before the answer of the read has the
 * newer value, and its copy stays: after a reload the `Welcome` site draws before `session.start`,
 * and its note can write first (R16.4, agent's choice 95).
 */
export function takeIntoCopy<Key extends StateKey>(
  writer: StateWriter,
  key: Key,
  value: StateValues[Key] | undefined,
): void {
  if (writer.copy[key] === undefined) {
    writer.copy[key] = value;
  }
}

/**
 * Two values are the same JSON text. Claude Code keeps a value as JSON, so a field that is
 * `undefined` is the same as an absent field.
 */
export function isSameValue(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Sends the copy of a state value to Claude Code. A write that Claude Code refuses, because a draw
 * of the mod still runs, goes again through `$.clock.after(0)`, `againAtMost` times; then one line
 * goes to the debug log, and the copy loses the value, so the next write of it goes out.
 */
async function sendCopy<Key extends StateKey>(
  writer: StateWriter,
  calls: WriterCalls,
  key: Key,
  againAtMost: number,
): Promise<void> {
  const value = writer.copy[key];
  if (value === undefined) {
    return;
  }
  try {
    await calls.setState[key](value);
  } catch (error) {
    if (againAtMost > 0) {
      calls.after(() => {
        void sendCopy(writer, calls, key, againAtMost - 1);
      });
      return;
    }
    calls.log(`statusline state ${key}: not written, ${String(error)}`);
    if (writer.copy[key] === value) {
      writer.copy[key] = undefined;
    }
  }
}

/**
 * Writes a state value when it differs from the writer's copy. It resolves after the first try of
 * the write, and a refused write does not reject. A hook does not wait for it (R16.1).
 */
export function writeState<Key extends StateKey>(
  writer: StateWriter,
  calls: WriterCalls,
  key: Key,
  value: StateValues[Key],
): Promise<void> {
  if (isSameValue(writer.copy[key], value)) {
    return Promise.resolve();
  }
  writer.copy[key] = value;
  return sendCopy(writer, calls, key, AGAIN_AT_MOST);
}

/** A read of a state value: the value, absent while it is not written, and its version. */
export type StateRead<Key extends StateKey> = {
  readonly value: StateValues[Key] | undefined;
  readonly version: number;
};

/**
 * Sends a value that a draw learned, for the version at which the draw read the state value. A
 * write that came after that read wins: this write then changes nothing, and the draw that
 * follows the other write learns again. A refused write goes again as in `sendCopy`. The copy
 * gets the value when Claude Code took it.
 */
async function sendLearned<Key extends StateKey>(
  writer: StateWriter,
  calls: WriterCalls,
  key: Key,
  learned: { readonly value: StateValues[Key]; readonly ifVersion: number },
  againAtMost: number,
): Promise<void> {
  const { value, ifVersion } = learned;
  try {
    const { isSet } = await calls.setState[key](value, { ifVersion });
    if (isSet) {
      writer.copy[key] = value;
    }
  } catch (error) {
    if (againAtMost > 0) {
      calls.after(() => {
        void sendLearned(writer, calls, key, learned, againAtMost - 1);
      });
      return;
    }
    calls.log(`statusline state ${key}: not written, ${String(error)}`);
  }
}

/**
 * The write after a draw (agent's choice 76): a draw calls it for a value that it learned, because
 * Claude Code refuses a write in a draw. The write starts through `$.clock.after(0)`, and only for
 * a value that differs. So the draw that follows the write learns the same value and starts no
 * write: no loop of draw, write and draw (R16.4).
 * - With no `read`, the value must differ from the writer's copy. This is for a value that only
 *   this write changes.
 * - With `read`, what the draw read of the state value, the value must differ from the value read,
 *   and the write lands only while the state value stands at the version of that read. This is for
 *   a value that a hook writes too, such as the focus: a draw that read the value before a key
 *   must not write the older value back.
 */
export function writeStateAfterDraw<Key extends StateKey>(
  writer: StateWriter,
  calls: WriterCalls,
  key: Key,
  value: StateValues[Key],
  read?: StateRead<Key>,
): void {
  if (isSameValue(read === undefined ? writer.copy[key] : read.value, value)) {
    return;
  }
  calls.after(() => {
    void (read === undefined
      ? writeState(writer, calls, key, value)
      : sendLearned(writer, calls, key, { value, ifVersion: read.version }, AGAIN_AT_MOST));
  });
}

/**
 * Writes each state value again from the writer's copy (R16.5): `/clear` removes each state value,
 * and the session keeps what the value held. A value with no copy stays absent. It resolves after
 * the first try of each write, and a refused write does not reject.
 */
export async function writeStateAgain(writer: StateWriter, calls: WriterCalls): Promise<void> {
  const keys = Object.keys(writer.copy) as StateKey[];
  await Promise.all(keys.map((key) => sendCopy(writer, calls, key, AGAIN_AT_MOST)));
}
