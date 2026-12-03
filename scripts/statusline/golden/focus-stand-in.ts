// The stand-in for the mods API in the replay of the focus reference (SPEC-010 R15.11). An action
// of the focus or of a dialog makes calls of the mods API (RES-303, "The calls each action makes").
// The prototype only logged them. So the stand-in records each call and changes no session: the
// facts that it answers stay as the state of the reference gives them. The replay compares the
// recorded calls with the table of RES-303.
// The stand-in is typed against `ActionCalls`, the action calls of the mod, as the stand-in of
// the draw is typed against `DrawCalls`. So `runAction` of the mod runs with it: `copy`,
// `setSessionDirectoryCut`, `setConfig`, `run`, `runEffortCommand`, `openPane`, `closePane` and
// `log` are its calls. It is also the `FocusValueCalls` of the mod: the read and the write of the
// focus value by a key, by the command of the focus and by a close of the pane, on its host.
import type { ActionCalls } from "../../../mod/statusline/actions";
import { focusAtom } from "../../../mod/statusline/atoms";
import type { FocusValue } from "../../../mod/statusline/atoms";
import type { FocusValueCalls } from "../../../mod/statusline/focus-hooks";
import type { FocusStateFile } from "./focus-file";
import { standInHost } from "./state-stand-in";
import type { StandInHost } from "./state-stand-in";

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
export type ActionCall =
  | "config.set"
  | "command.run"
  | "process.run"
  | "state.set"
  | "ui.copy"
  | "ui.open"
  | "ui.close";

/** One call of an action: the name of the call after `$.`, and its arguments. */
export type RecordedCall = { readonly call: ActionCall; readonly args: readonly unknown[] };

/** The fields of a `/config` row that the mod reads. */
export type StandInConfigRow = { readonly key: string; readonly value: unknown };

export type FocusStandIn = ActionCalls &
  FocusValueCalls & {
    readonly session: FocusSession;
    /**
     * The state values and the store, with the rules of Claude Code (SPEC-010 R16.13). The replay
     * does not compare the writes of the state values of R16.2, so they are not in `calls`.
     */
    readonly host: StandInHost<unknown>;
    /** Each call of an action, in the order of the calls. */
    readonly calls: readonly RecordedCall[];
    /** Each line that a failed action wrote to the debug log. */
    readonly logged: readonly string[];
    readonly config: {
      readonly list: () => Promise<StandInConfigRow[]>;
    };
  };

/**
 * A stand-in for the calls of the mods API that the actions of the focus and the dialogs make.
 * Fast mode is off in each state of the reference, because no call changed the session. `host` is
 * the session of Claude Code; with none, the stand-in has a new one.
 */
export function focusStandIn(
  session: FocusSession,
  host: StandInHost<unknown> = standInHost(),
): FocusStandIn {
  const calls: RecordedCall[] = [];
  const logged: string[] = [];
  /** Records a call with a copy of its arguments, and gives the answer of a call that worked. */
  function record<T>(call: ActionCall, args: readonly unknown[], answer: T): Promise<T> {
    calls.push({ call, args: structuredClone(args) });
    return Promise.resolve(answer);
  }
  return {
    session,
    host,
    calls,
    logged,
    readFocus: () => host.state.get<FocusValue>(focusAtom.ref),
    writeFocus: (value, ifVersion) => host.state.set(focusAtom.ref, value, { ifVersion }),
    copy: (args) => record("ui.copy", [args], { isCopied: true }),
    // The value of the session does not change: a draw after the key `t` shows the name as before.
    setSessionDirectoryCut: (value) =>
      record("state.set", [{ plugin: "brain", key: "statuslineSessionDirectoryCut" }, value], {
        isSet: true,
        version: 1,
      }),
    setConfig: (change) => record("config.set", [change], {}),
    run: (argv) => record("process.run", [argv], { exitCode: 0, stderr: "" }),
    // The effort level of the session does not change, and no line goes to a transcript.
    runEffortCommand: (level) =>
      record("command.run", [{ command: "effort", args: level }], { text: "" }),
    // The pane of a dialog while the band is collapsed: the prototype made these two calls.
    openPane: (pane) => record("ui.open", [pane], { isPlaced: true }),
    closePane: (pane) => record("ui.close", [pane], {}),
    log: (text) => {
      logged.push(text);
    },
    config: {
      list: () => Promise.resolve(session.fastRow ? [{ key: "fast", value: false }] : []),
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
