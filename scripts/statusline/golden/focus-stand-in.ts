// The stand-in for the mods API in the replay of the focus reference (SPEC-010 R15.11). An action
// of the focus or of a dialog makes calls of the mods API (RES-303, "The calls each action makes").
// The prototype only logged them. So the stand-in records each call and changes no session: the
// facts that it answers stay as the state of the reference gives them. The replay compares the
// recorded calls with the table of RES-303.
// The stand-in is typed against `ActionCalls`, the action calls of the mod, as the stand-in of
// the draw is typed against `DrawCalls`. So `runAction` of the mod runs with it. `command.run`
// and `process.run` are not in `ActionCalls` yet: the tasks of the dialogs declare them there.
import type { ActionCalls } from "../../../mod/statusline/actions";
import type { FocusStateFile } from "./focus-file";

/** The facts of the session of a state that the stand-in answers. */
export type FocusSession = {
  /** The model alias of the session. */
  readonly model: string;
  /** `$.config.list()` has the `fast` row. */
  readonly fastRow: boolean;
  /** The full path of the directory of the session. */
  readonly directory: string;
};

/** The calls of the mods API that an action makes. */
export type ActionCall = "config.set" | "command.run" | "process.run" | "state.set" | "ui.copy";

/** One call of an action: the name of the call after `$.`, and its arguments. */
export type RecordedCall = { readonly call: ActionCall; readonly args: readonly unknown[] };

/** The fields of a `/config` row that the mod reads. */
export type StandInConfigRow = { readonly key: string; readonly value: unknown };

export type FocusStandIn = ActionCalls & {
  readonly session: FocusSession;
  /** Each call of an action, in the order of the calls. */
  readonly calls: readonly RecordedCall[];
  /** Each line that a failed action wrote to the debug log. */
  readonly logged: readonly string[];
  readonly config: {
    readonly list: () => Promise<StandInConfigRow[]>;
    readonly set: (change: { key: string; value: unknown }) => Promise<void>;
  };
  readonly command: {
    readonly run: (call: { command: string; args?: string }) => Promise<{ text: string }>;
  };
  readonly process: {
    readonly run: (
      argv: readonly string[],
    ) => Promise<{ exitCode: number; stdout: string; stderr: string }>;
  };
};

/**
 * A stand-in for the calls of the mods API that the actions of the focus and the dialogs make.
 * Fast mode is off in each state of the reference, because no call changed the session.
 */
export function focusStandIn(session: FocusSession): FocusStandIn {
  const calls: RecordedCall[] = [];
  const logged: string[] = [];
  /** Records a call with a copy of its arguments, and gives the answer of a call that worked. */
  function record<T>(call: ActionCall, args: readonly unknown[], answer: T): Promise<T> {
    calls.push({ call, args: structuredClone(args) });
    return Promise.resolve(answer);
  }
  return {
    session,
    calls,
    logged,
    copy: (args) => record("ui.copy", [args], { isCopied: true }),
    // The value of the session does not change: a draw after the key `t` shows the name as before.
    setSessionDirectoryCut: (value) =>
      record("state.set", [{ plugin: "brain", key: "statuslineSessionDirectoryCut" }, value], {
        isSet: true,
        version: 1,
      }),
    log: (text) => {
      logged.push(text);
    },
    config: {
      list: () => Promise.resolve(session.fastRow ? [{ key: "fast", value: false }] : []),
      set: async (change) => {
        await record("config.set", [change], null);
      },
    },
    command: {
      run: (call) => record("command.run", [call], { text: "" }),
    },
    process: {
      run: (argv) => record("process.run", [argv], { exitCode: 0, stdout: "", stderr: "" }),
    },
  };
}

/**
 * The session of a state of the reference. A state holds only the name of its directory, so the
 * caller gives the folder that holds it.
 */
export function focusSessionOf(
  state: Pick<FocusStateFile, "model" | "fastRow" | "directory">,
  root: string,
): FocusSession {
  return { model: state.model, fastRow: state.fastRow, directory: `${root}/${state.directory}` };
}
