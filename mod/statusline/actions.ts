// The actions of the keyboard focus and of the dialogs (SPEC-010 R15.5 to R15.7; RES-303, "The
// calls each action makes"). An action is plain data: one call of the mods API and what the call
// gets. A key or a dialog gives an action, and `focus-hooks.ts` runs it with `runAction` and the
// calls of `api.ts`. So a test reads an action with no mods API, and a stand-in can record each
// call (R15.11).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** The value of a cut switch: the fixed cut of a name is on or off (R4.1). */
export type CutSwitch = "on" | "off";

/**
 * The pane of a dialog, as `$.ui.open` gets it (R15.5, DEC-183): the id of the pane, the title of
 * the dialog, and the options of the prototype. `focus` asks for the keys, `closeOnEscape` lets
 * Esc close the pane, `holdToasts` holds each toast while the pane shows, and `rows` is the
 * height that an inline pane asks for.
 */
export type DialogPane = {
  readonly id: string;
  readonly title: string;
  readonly rows: number;
  readonly focus: true;
  readonly closeOnEscape: true;
  readonly holdToasts: true;
};

/** One action: the name of its mods API call after `$.`, and what the call gets. */
export type Action =
  /** Puts a text on the clipboard: the key `c` of the directory pill, and "Copy path". */
  | { readonly call: "ui.copy"; readonly text: string }
  /**
   * Sets a value of the session: the key `t` of the directory pill turns the fixed cut of the
   * directory name on or off for this session only (agent's choice 42).
   */
  | {
      readonly call: "state.set";
      readonly key: "statuslineSessionDirectoryCut";
      readonly value: CutSwitch;
    }
  /**
   * Changes a row of `/config`: the key `f` of the model pill and the FAST MODE control of the
   * Model dialog turn fast mode on or off (R15.7).
   */
  | { readonly call: "config.set"; readonly key: "fast"; readonly value: boolean }
  /**
   * Changes the `model` row of `/config` to a model alias: the MODEL control of the Model dialog.
   * The model is then also the default for new sessions (DEC-187).
   */
  | { readonly call: "config.set"; readonly key: "model"; readonly value: string }
  /**
   * Runs the command `/effort <level>`: the EFFORT control of the Model dialog. `/config` has no
   * row for the effort level (RES-302 point 3).
   */
  | { readonly call: "command.run"; readonly command: "effort"; readonly args: string }
  /**
   * Starts a program with its arguments and no shell: an item of the Directory dialog opens the
   * directory in the file manager or in Cursor (R15.6, agent's choice 32).
   */
  | { readonly call: "process.run"; readonly argv: readonly string[] }
  /**
   * Opens the pane of a dialog: while the band is collapsed, or a survey holds it, Enter on a
   * focused pill opens its dialog there (R15.5, DEC-183).
   */
  | { readonly call: "ui.open"; readonly pane: DialogPane }
  /** Closes the pane of a dialog, when its dialog closes. */
  | { readonly call: "ui.close"; readonly id: string };

/** The mods API calls of the actions, each as `api.ts` spells it. */
export type ActionCalls = {
  /** `$.ui.copy({ text })`. The answer says whether the text reached a clipboard, else why not. */
  readonly copy: (args: {
    readonly text: string;
  }) => Promise<{ readonly isCopied: boolean; readonly reason?: string }>;
  /**
   * `$.state.set` of the value `statuslineSessionDirectoryCut` of the plugin, with no `lasts`:
   * the value stays through a reload of the mod, and `settings.json` does not change (R15.6).
   * The write goes through the writer of the state values, so the mod can write the value again
   * after `/clear` (R16.5).
   */
  readonly setSessionDirectoryCut: (value: CutSwitch) => Promise<unknown>;
  /**
   * `$.config.set({ key, value })`: the row changes as if the person changed it in `/config`. The
   * answer has `deny` with the reason when the row did not change.
   */
  readonly setConfig: (change: {
    readonly key: string;
    readonly value: boolean | string;
  }) => Promise<{ readonly deny?: string }>;
  /**
   * `$.process.run(argv)`, with one argument: the program starts in the directory of the session
   * and gets no shell. The answer has the exit code and what the program wrote to standard error.
   */
  readonly run: (
    argv: readonly string[],
  ) => Promise<{ readonly exitCode: number; readonly stderr: string }>;
  /**
   * `$.command.run({ command: "effort", args: level })`: the command runs as if the person typed
   * `/effort <level>`. It waits until the session is idle, adds one line to the transcript, and
   * saves the level as the default of the model, except `max` (RES-302 point 3).
   */
  readonly runEffortCommand: (level: string) => Promise<unknown>;
  /**
   * `$.ui.open(pane)`. The answer says whether Claude Code drew the pane, else why not. The mod
   * draws the body of the pane at the `Pane` site.
   */
  readonly openPane: (
    pane: DialogPane,
  ) => Promise<{ readonly isPlaced: boolean; readonly reason?: string }>;
  /** `$.ui.close({ id })`. A pane that is not open stays as it is. */
  readonly closePane: (pane: { readonly id: string }) => Promise<unknown>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** Why a program failed: its exit code, and the first line that it wrote to standard error. */
function exitFailure(answer: { readonly exitCode: number; readonly stderr: string }): string {
  const [line = ""] = answer.stderr.trim().split("\n");
  return `exit code ${answer.exitCode}${line === "" ? "" : `: ${line}`}`;
}

/** Makes the call of an action. It gives the reason when the call answers that it did nothing. */
async function failureOf(calls: ActionCalls, action: Action): Promise<string | undefined> {
  switch (action.call) {
    case "ui.copy": {
      const answer = await calls.copy({ text: action.text });
      return answer.isCopied ? undefined : (answer.reason ?? "not copied");
    }
    case "state.set": {
      await calls.setSessionDirectoryCut(action.value);
      return undefined;
    }
    case "config.set": {
      const answer = await calls.setConfig({ key: action.key, value: action.value });
      return answer.deny;
    }
    case "command.run": {
      await calls.runEffortCommand(action.args);
      return undefined;
    }
    case "ui.open": {
      const answer = await calls.openPane(action.pane);
      return answer.isPlaced ? undefined : (answer.reason ?? "not placed");
    }
    case "ui.close": {
      await calls.closePane({ id: action.id });
      return undefined;
    }
    default: {
      const answer = await calls.run(action.argv);
      return answer.exitCode === 0 ? undefined : exitFailure(answer);
    }
  }
}

/**
 * Runs an action: it makes the mods API call, and gives true when the call worked. A failed
 * action draws nothing and writes one line to the debug log (agent's choice 33): a call that
 * rejects, and a call that answers that it did nothing. It does not reject for a failed call.
 */
export async function runAction(calls: ActionCalls, action: Action): Promise<boolean> {
  let failure: string | undefined;
  try {
    failure = await failureOf(calls, action);
  } catch (error) {
    failure = String(error);
  }
  if (failure !== undefined) {
    calls.log(`statusline action ${action.call}: ${failure}`);
  }
  return failure === undefined;
}
