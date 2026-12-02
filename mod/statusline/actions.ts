// The actions of the keyboard focus and of the dialogs (SPEC-010 R15.6, R15.7; RES-303, "The
// calls each action makes"). An action is plain data: one call of the mods API and what the call
// gets. A key or a dialog gives an action, and `api.ts` runs it with `runAction`. So a test reads
// an action with no mods API, and a stand-in can record each call (R15.11).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** One action: the name of its mods API call after `$.`, and what the call gets. */
export type Action = {
  /** Puts a text on the clipboard: the key `c` of the directory pill, and "Copy path". */
  readonly call: "ui.copy";
  readonly text: string;
};

/** The mods API calls of the actions, each as `api.ts` spells it. */
export type ActionCalls = {
  /** `$.ui.copy({ text })`. The answer says whether the text reached a clipboard, else why not. */
  readonly copy: (args: {
    readonly text: string;
  }) => Promise<{ readonly isCopied: boolean; readonly reason?: string }>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** Makes the call of an action. It gives the reason when the call answers that it did nothing. */
async function failureOf(calls: ActionCalls, action: Action): Promise<string | undefined> {
  const answer = await calls.copy({ text: action.text });
  return answer.isCopied ? undefined : (answer.reason ?? "not copied");
}

/**
 * Runs an action: it makes the mods API call. A failed action draws nothing and writes one line
 * to the debug log (agent's choice 33): a call that rejects, and a call that answers that it did
 * nothing. It does not reject for a failed call.
 */
export async function runAction(calls: ActionCalls, action: Action): Promise<void> {
  let failure: string | undefined;
  try {
    failure = await failureOf(calls, action);
  } catch (error) {
    failure = String(error);
  }
  if (failure !== undefined) {
    calls.log(`statusline action ${action.call}: ${failure}`);
  }
}
