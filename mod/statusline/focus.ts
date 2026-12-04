// The keyboard focus of the statusline (SPEC-010 R15.1 to R15.4, DEC-186, DEC-187): the focus
// state, the command that starts and ends the focus, the keys, the dim pills and the pill hints.
// The frozen prototype is the reference for each rule here (DEC-185; RES-303, "Pill focus",
// "Hints" and "Keys, actions and hint words").
// The focus state is the state value `statuslineFocus` (R16.8, DEC-195). `api.ts` makes the mods
// API calls that read and write it; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { hintCells } from "../ui/hints";
import type { HintName } from "../ui/hints";
import type { Action } from "./actions";
import {
  DIALOG_PANE,
  dialogKey,
  dialogOf,
  dialogPane,
  movedToTarget,
  scrolledByWheel,
} from "./dialogs";
import type { DialogSite, DialogState } from "./dialogs";
import { canChangeFastMode, isHaiku } from "./fast-mode";
import type { Cell } from "./layout";
import type { Color } from "./pill";

/**
 * The command that starts and ends the focus (R15.1, agent's choice 29). A mod cannot declare a
 * key binding, so the setup binds Ctrl+X S to `command:statusline-focus` (R11.8, RES-301).
 */
export const focusCommand = "statusline-focus";

/** The focus stops in their order (R15.2): the directory pill, then the model pill. */
export const focusStops = ["directory", "model"] as const;

/** A pill that can have the focus. */
export type FocusStop = (typeof focusStops)[number];

/**
 * The facts that the pill hints, the hint keys and a dialog read (R15.4, R16.8). A hint shows only
 * when its action can act now. They have three parts, by who makes them: `ValueFacts`, the fact
 * `accountCanRunFastMode` of the account read, and `DrawFacts`.
 */
export type FocusFacts = {
  /** `$.session.cwd()`: the full path of the directory of the session. */
  readonly directory: string;
  /**
   * The name of the directory takes more cells than the length of its fixed cut (R4.1), with the
   * cut on or off: `t` can show the name in full or cut it again (agent's choice 31).
   */
  readonly directoryNameIsLong: boolean;
  /**
   * The option `statuslineDirectoryCut` has the fixed cut of the directory name on (R4.1). With
   * the cut off in the options the key `t` does nothing and its hint does not show (DEC-207).
   */
  readonly directoryCutOptionOn: boolean;
  /**
   * The fixed cut of the directory name is on at this draw: the option `statuslineDirectoryCut`
   * has it on, and the value of the session that `t` sets does not hold it off (R15.6).
   */
  readonly directoryCutOn: boolean;
  /**
   * `platform` of `$.session.info()`. The items of the Directory dialog and their calls differ
   * between macOS and Linux (R15.6, agent's choice 32).
   */
  readonly platform?: string;
  /** The value of the `fast` row of `$.config.list()`: fast mode is on. Absent with no row. */
  readonly fastRow?: boolean;
  /** `$.session.model()`. */
  readonly modelId?: string;
  /**
   * The effort level of the session, which the Model dialog opens with (R15.7): the effort level
   * of the model pill (R16.9). The dialog keeps no effort level of its own. Absent for a model
   * with no effort level.
   */
  readonly effort?: string;
  /** The account can run fast mode, by the account data (R15.7, `accountCanRunFastMode`). */
  readonly accountCanRunFastMode: boolean;
  /**
   * The session has `BRAIN_STATUSLINE_TEST_DIALOG=1`: the key `g` of the directory pill opens the
   * test dialog of the multi select, and its hint shows (R15.8, agent's choice 44).
   */
  readonly testDialog: boolean;
  /**
   * Reduced motion is on, by the setting `prefersReducedMotion` of Claude Code: after a key the
   * body of a dialog jumps to its row in one step, with no move (R15.5, DEC-209).
   */
  readonly reducedMotion: boolean;
};

/**
 * The facts that come from the state values `statuslineSession` and `statuslineHost` (R16.8).
 * The session read and the gate read make them at each change of one of the two values, and so
 * does a note of the effort level, which changes the session value (R16.9).
 */
export type ValueFacts = Pick<
  FocusFacts,
  | "directory"
  | "directoryNameIsLong"
  | "directoryCutOptionOn"
  | "platform"
  | "fastRow"
  | "modelId"
  | "effort"
  | "testDialog"
  | "reducedMotion"
>;

/**
 * The fact that a draw of the statusline learns: the cut of the key `t`, whose source the draw
 * reads itself.
 */
export type DrawFacts = Pick<FocusFacts, "directoryCutOn">;

/**
 * The facts from their three parts, with one order of the fields: a value is compared as JSON.
 * `accountCanRunFastMode` is the part of the state value `statuslineAccount` (R16.8): the account
 * read makes it at each read.
 */
export function focusFactsOf(
  value: ValueFacts,
  draw: DrawFacts,
  accountCanRunFastMode: boolean,
): FocusFacts {
  return {
    directory: value.directory,
    directoryNameIsLong: value.directoryNameIsLong,
    directoryCutOptionOn: value.directoryCutOptionOn,
    directoryCutOn: draw.directoryCutOn,
    ...(value.platform === undefined ? {} : { platform: value.platform }),
    ...(value.fastRow === undefined ? {} : { fastRow: value.fastRow }),
    ...(value.modelId === undefined ? {} : { modelId: value.modelId }),
    ...(value.effort === undefined ? {} : { effort: value.effort }),
    accountCanRunFastMode,
    testDialog: value.testDialog,
    reducedMotion: value.reducedMotion,
  };
}

/**
 * The size and the renderer of the band above the prompt, as a draw of the `AbovePrompt` site
 * tells them (R15.5): a dialog in the band draws by them.
 */
export type BandSize = {
  /** `bodyColumns` of the site. */
  readonly columns: number;
  /** `maxRows` of the site. */
  readonly maxRows: number;
  /**
   * The band is in fullscreen rendering: `isFullscreen` of the viewport of the draw is `true`.
   * With `false` or with no value there, it is `false` (agent's choice 117).
   */
  readonly isFullscreen: boolean;
};

/**
 * The keyboard focus. The state value `statuslineFocus` holds it as JSON (R16.8), so it stays
 * through a reload of the mod. A hook and a draw each get a copy of the value (`focusStateOf`),
 * change the copy with the functions of this file, and write it as a value (`focusValueOf`).
 */
export type FocusState = {
  /** The last draw of the site drew the rows of the mod: each gate of R1.2 held. */
  draws: boolean;
  /** The focus stops that the last draw showed, in their order. */
  shown: readonly FocusStop[];
  /**
   * The facts that the keys and a dialog read (R16.8). The command of the focus writes them when
   * the focus starts. While the focus is on, the session read, the gate read and the account read
   * write them again at a change of their part, and a draw writes them after the draw at a
   * change of its part (`noteFacts`). In the value they are absent while the focus is off.
   */
  facts?: FocusFacts;
  /** The focus stop that has the focus. Absent while the focus is off. */
  stop?: FocusStop;
  /**
   * The dialog that is open, with the pill that owns it (R15.5). Absent while no dialog is open.
   * While it is open, the focus stop is its pill, and the dialog gets each key.
   */
  dialog?: DialogState;
  /**
   * The band cannot show a dialog, by the last draw of the band of the terminal (R15.5): the
   * person collapsed it, or a survey of Claude Code holds it (agent's choice 62).
   */
  bandHidden: boolean;
  /**
   * The size and the renderer of the band, by the last draw of the band of the terminal (R16.8,
   * agent's choice 127). A key of a dialog in the band works out the first body row from it
   * (R15.5). In the value it is absent while the focus is off, and before the first such draw.
   */
  band?: BandSize;
  /**
   * The open dialog draws in the pane, not in the band: it opened while the band could not show
   * it (R15.5, DEC-183). It stays in the pane until it closes. Read only while a dialog is open.
   */
  dialogInPane: boolean;
  /** The mod asked Claude Code for the pane of a dialog, and did not ask to close it. */
  paneOpen: boolean;
};

export function newFocusState(): FocusState {
  return { draws: false, shown: [], bandHidden: false, dialogInPane: false, paneOpen: false };
}

/**
 * The focus state of a read of the state value: a copy, so a change of it does not change what
 * was read. A value that is not written reads as absent: the focus state of a new session.
 */
export function focusStateOf(value: Readonly<FocusState> | undefined): FocusState {
  return { ...newFocusState(), ...value };
}

/**
 * The state value of a focus state (R16.8): JSON, so an absent field has no key. The facts and
 * the size of the band are in the value only while the focus is on: with the focus off no key
 * and no dialog reads them, and a change of them then writes nothing.
 */
export function focusValueOf(state: Readonly<FocusState>): Readonly<FocusState> {
  const { draws, shown, stop, dialog, bandHidden, band, dialogInPane, paneOpen, facts } = state;
  return {
    draws,
    shown,
    ...(stop === undefined ? {} : { stop }),
    ...(dialog === undefined ? {} : { dialog }),
    bandHidden,
    ...(stop === undefined || band === undefined ? {} : { band }),
    dialogInPane,
    paneOpen,
    ...(stop === undefined || facts === undefined ? {} : { facts }),
  };
}

/** What the focus keeps in the memory of one copy of the mod, beside its state value. */
export type FocusMemory = {
  /**
   * The facts of the session value and of the host value, as the last read of this copy of the
   * mod made them. Absent before the first session read and the first gate read ended.
   */
  valueFacts?: ValueFacts;
  /**
   * The account can run fast mode (R15.7), as the last account read of this copy of the mod
   * worked it out from the account value and its clock. Absent before the first account read
   * ended.
   */
  accountCanRunFastMode?: boolean;
  /**
   * The facts of the last draw of the statusline. Absent before the first draw, and while the mod
   * does not draw.
   */
  drawFacts?: DrawFacts;
  /**
   * The clock time, in milliseconds, at which the key `t` turned the fixed cut of the directory
   * name off (R15.6, DEC-206): the timer puts the cut back 15 seconds after it. Absent while no
   * such cut waits for the timer.
   */
  cutOffAt?: number;
  /**
   * The timer of a move of the body of a dialog (R16.11, agent's choice 128): `$.clock.every`
   * with 30 ms. Absent while no move runs. A reload of the mod stops it.
   */
  moveTimer?: { readonly cancel: () => void };
};

/**
 * The facts of the memory go into a focus state (R16.8), for the write of the focus value: when
 * the command starts the focus, when a read changed its part, and after a draw. Each of the three
 * writes the three parts as this copy of the mod has them now. While a part is absent, in a new
 * copy of the mod before its first reads or its first draw, the facts stay as the value has them.
 */
export function noteFacts(state: FocusState, memory: FocusMemory): void {
  const { valueFacts, drawFacts, accountCanRunFastMode } = memory;
  if (valueFacts !== undefined && drawFacts !== undefined && accountCanRunFastMode !== undefined) {
    state.facts = focusFactsOf(valueFacts, drawFacts, accountCanRunFastMode);
  }
}

/**
 * Closes the open dialog as Esc does (R15.5): the pill that owns it has the focus again. Esc, a
 * collapse of the band, a close of the pane by the person and a pane that Claude Code does not
 * draw all close a dialog in this way.
 */
function closeDialog(state: FocusState, dialog: DialogState): void {
  state.dialog = undefined;
  state.stop = dialog.pill;
}

/**
 * What the `AbovePrompt` site tells the mod of the band at a draw (R15.5): `isCollapsed` and
 * `hasSurvey` of its props, and its size and its renderer.
 */
export type BandFacts = BandSize & {
  /** The person collapsed the band, with its `[-]` mark or with Ctrl+X Ctrl+A. */
  readonly isCollapsed: boolean;
  /** A survey of Claude Code holds the band. */
  readonly hasSurvey: boolean;
};

/**
 * A draw of the band (R15.5, DEC-183). The state gets the size and the renderer of the band,
 * for the keys of a dialog in the band (R16.8). While the person has collapsed the band, a tree
 * of the mod is not on the screen. A survey that holds the band acts as a collapse (agent's
 * choice 62). So a dialog in the band closes then, as Esc does: the pill that owns it has the
 * focus again, and no dialog that does not show takes the keys. While the band stays so, a
 * dialog opens in the pane (`openDialog`). A dialog in the pane stays open through a change of
 * the band. It gives true when the dialog closed, so that the site draws again.
 */
export function noteBand(state: FocusState, band: BandFacts): boolean {
  const { columns, maxRows, isFullscreen } = band;
  state.band = { columns, maxRows, isFullscreen };
  state.bandHidden = band.isCollapsed || band.hasSurvey;
  if (!state.bandHidden || state.dialog === undefined || state.dialogInPane) {
    return false;
  }
  closeDialog(state, state.dialog);
  return true;
}

/**
 * The person closed the pane of the dialogs (R15.5): with its ✕ mark, or with Esc in a pane that
 * has the keys. Claude Code closes the pane, so the mod makes no close call. The dialog in the
 * pane closes as Esc does, so no dialog that does not show takes the keys. It gives true when the
 * dialog closed, so that the site draws again.
 */
export function notePaneClosed(state: FocusState): boolean {
  state.paneOpen = false;
  if (state.dialog === undefined || !state.dialogInPane) {
    return false;
  }
  closeDialog(state, state.dialog);
  return true;
}

/**
 * The pane call that the focus state needs now (R15.5), or `undefined` while the pane is as the
 * state needs it. The pane is open while a dialog is open in the pane, and for no longer. A key
 * gives this call with its actions (`focusKey`). `focus-hooks.ts` asks here where a dialog can
 * close with no key: after the command of the focus, and at a draw of the pane with no dialog.
 */
export function paneAction(state: FocusState): Action | undefined {
  const { dialog, facts } = state;
  const pane =
    dialog === undefined || facts === undefined || !state.dialogInPane
      ? undefined
      : dialogPane(dialog, facts);
  if ((pane !== undefined) === state.paneOpen) {
    return undefined;
  }
  state.paneOpen = pane !== undefined;
  return pane === undefined ? { call: "ui.close", id: DIALOG_PANE } : { call: "ui.open", pane };
}

/**
 * Claude Code did not draw the pane of a dialog (R15.5, DEC-200): `$.ui.open` answered that the
 * pane is not placed, or it rejected. The dialog in the pane closes as Esc does, so no dialog
 * that does not show takes the keys. It gives the call that closes the pane, as Esc does: a pane
 * that is not placed is open in Claude Code and not drawn. `undefined` when the dialog closed
 * before the answer came.
 */
export function notePaneNotDrawn(state: FocusState): Action | undefined {
  if (state.dialog !== undefined && state.dialogInPane) {
    closeDialog(state, state.dialog);
  }
  return paneAction(state);
}

/**
 * The command `statusline-focus` (R15.1): it starts the focus on the directory pill, and a second
 * run ends the focus. While the mod does not draw it does nothing (agent's choice 41). It gives
 * true when the focus changed, so that the site draws again.
 */
export function toggleFocus(state: FocusState): boolean {
  if (state.stop !== undefined) {
    state.stop = undefined;
    // The end of the focus also closes an open dialog, as in the prototype.
    state.dialog = undefined;
    return true;
  }
  if (!state.draws) {
    return false;
  }
  state.stop = "directory";
  return true;
}

/** What the mod does with a key at the prompt (R15.3). */
export type KeyResult = {
  /** The mod takes the key: it does not go on to the prompt. */
  readonly taken: boolean;
  /** The focus changed, so the site draws again. */
  readonly changed: boolean;
  /**
   * The actions of a hint key or of an applied dialog (R15.6, R15.7), which `runActions` runs in
   * this order, each one after the one before ended. A key that opens a dialog in the pane, or
   * closes a dialog there, has the call of the pane as its first action (R15.5). Absent for each
   * other key.
   */
  readonly actions?: readonly Action[];
};

/**
 * The focus stop beside `stop` in the stops that the last draw showed: Right gives the next one
 * and Left the one before, and each goes round. While a draw showed no focus stop, both count.
 */
function stopBeside(state: FocusState, stop: FocusStop, step: 1 | -1): FocusStop {
  const stops = state.shown.length > 0 ? state.shown : focusStops;
  const at = stops.indexOf(stop) + step;
  return stops[(at + stops.length) % stops.length] ?? stop;
}

/**
 * The keys that the mod takes and that leave the focus where it is: Enter, and the hint keys of
 * the focused pill (RES-303, "Keys, actions and hint words"). The mod takes a hint key also while
 * its hint does not show, as the prototype does.
 */
const keptKeys: Readonly<Record<FocusStop, readonly string[]>> = {
  directory: ["return", "c", "t"],
  model: ["return", "f"],
};

/**
 * Whether the key `f` of the model pill can act, so that its hint shows (R15.4, R15.7): a person
 * can change fast mode now (`canChangeFastMode`), and the session model is not Haiku.
 */
function canSwitchFastMode(facts: FocusFacts): boolean {
  return canChangeFastMode(facts) && !isHaiku(facts.modelId);
}

/**
 * The action of a hint key of the focused pill (RES-303, "Keys, actions and hint words"), or
 * `undefined` for a key that does nothing now.
 * - `c` on the directory pill copies the path of the directory (R15.6).
 * - `t` on the directory pill turns the fixed cut of the directory name off or on for this
 *   session only (R15.6). As in the prototype, it acts also while the name is not long, so that
 *   its hint does not show. With the fixed cut off in the options it does nothing (DEC-207).
 * - `f` on the model pill turns fast mode on or off (R15.7). It follows its hint: it does nothing
 *   while its hint does not show.
 */
function hintKeyAction(stop: FocusStop, key: string, facts: FocusFacts): Action | undefined {
  if (stop === "directory" && key === "c") {
    return { call: "ui.copy", text: facts.directory };
  }
  if (stop === "directory" && key === "t" && facts.directoryCutOptionOn) {
    return {
      call: "state.set",
      key: "statuslineSessionDirectoryCut",
      value: facts.directoryCutOn ? "off" : "on",
    };
  }
  if (stop === "model" && key === "f" && canSwitchFastMode(facts)) {
    return { call: "config.set", key: "fast", value: facts.fastRow !== true };
  }
  return undefined;
}

/**
 * The focus stop that a draw shows as focused (R15.2, agent's choice 61): the focus stop of the
 * state, or, while the rows do not show its pill, the first focus stop that they show. The draw
 * and the keys both read it, so a key acts on the pill that shows the focus. `undefined` while
 * the focus is off, and while the rows show no focus stop.
 */
function shownStop(state: Readonly<FocusState>): FocusStop | undefined {
  if (state.stop === undefined) {
    return undefined;
  }
  return state.shown.includes(state.stop) ? state.stop : state.shown[0];
}

/**
 * A key that opens a dialog on a focused pill: Enter opens the one dialog of that pill (R15.5),
 * and the pill is its owner. It gives false for a key that opens no dialog there. A dialog reads
 * the facts of a draw, and the focus is on only after a draw. While the band cannot show a
 * dialog, the dialog opens in the pane (DEC-183).
 */
function openDialog(state: FocusState, stop: FocusStop, name: string): boolean {
  const dialog = state.facts === undefined ? undefined : dialogOf(stop, name, state.facts);
  if (dialog === undefined) {
    return false;
  }
  state.stop = stop;
  state.dialog = dialog;
  state.dialogInPane = state.bandHidden;
  return true;
}

/**
 * The band as the site of the open dialog, by the size and the renderer that its last draw wrote
 * (R16.8). `undefined` before that write, and for a dialog in the pane.
 */
function bandSiteOf(state: Readonly<FocusState>): DialogSite | undefined {
  return state.dialogInPane || state.band === undefined
    ? undefined
    : { place: "band", ...state.band };
}

/**
 * A key while a dialog is open (R15.5): the dialog takes each key, so none goes on to the prompt.
 * - Enter applies the dialog and closes it. The focus ends, so the prompt has the keys again,
 *   and the actions of the dialog run.
 * - Esc closes the dialog, and the pill that owns it has the focus again.
 * - Each other key stays in the dialog. The site draws again when the key changed the dialog.
 *   The body of a dialog in the band scrolls to the control or the item of the key, by the size
 *   and the renderer of the band that its last draw wrote (R15.5, R16.8). So the key reads no
 *   second value. Before that write, and for a dialog in the pane, no row moves.
 */
function openDialogKey(
  state: FocusState,
  dialog: DialogState,
  name: string,
  facts: FocusFacts,
): KeyResult {
  const result = dialogKey(dialog, name, facts, bandSiteOf(state));
  if ("dialog" in result) {
    state.dialog = result.dialog;
    return { taken: true, changed: result.dialog !== dialog };
  }
  if (result.closed === "back-to-pill") {
    closeDialog(state, dialog);
    return { taken: true, changed: true };
  }
  state.dialog = undefined;
  state.stop = undefined;
  return { taken: true, changed: true, actions: result.actions };
}

/**
 * A wheel tick over the band (`ui.scroll`, R15.5, R16.14): the body of the open dialog moves 2
 * rows by the sign of `by`, and a move ends (`scrolledByWheel`). It gives true when the mod takes
 * the event: a dialog is open in the band, and the wheel moves its body. It gives false, and
 * changes nothing, with no dialog in the band and for a dialog that the wheel does not move.
 * The tick reads the size and the renderer of the band that its last draw wrote, as a key does.
 */
export function wheelTick(state: FocusState, by: number): boolean {
  const { dialog, facts } = state;
  const site = bandSiteOf(state);
  if (dialog === undefined || facts === undefined || site === undefined) {
    return false;
  }
  const scrolled = scrolledByWheel(dialog, by, facts, site);
  if (scrolled === undefined) {
    return false;
  }
  state.dialog = scrolled;
  return true;
}

/**
 * True while the body of the open dialog moves to a target row (R15.5): the timer of a move runs
 * for it (R16.11).
 */
export function isBodyMoving(state: Readonly<FocusState>): boolean {
  return state.dialog?.bodyTarget !== undefined;
}

/**
 * A tick of the timer of a move (R16.11): the body of the open dialog moves 1 row to its target
 * row. It gives true while the move goes on after this tick. It gives false at the target row,
 * and when it finds no move: Enter, Esc, the wheel or a closed dialog ended it.
 */
export function stepMove(state: FocusState): boolean {
  if (state.dialog !== undefined) {
    state.dialog = movedToTarget(state.dialog, 1);
  }
  return isBodyMoving(state);
}

/**
 * A move with no timer ends (R16.8, agent's choice 128): the body of the open dialog is at its
 * target row at once. A new copy of the mod calls it at its start: a reload stopped the timer of
 * the copy before it.
 */
export function endMove(state: FocusState): void {
  if (state.dialog !== undefined) {
    state.dialog = movedToTarget(state.dialog);
  }
}

/**
 * The modifier keys that the mod reads of a key at the prompt, as `ui.key` gives them: each one
 * is there only when the person held it with the key. Ctrl+F is the key `f` with `ctrl` (RES-301).
 */
export type Modifiers = { readonly ctrl?: true; readonly meta?: true };

/**
 * A key at the prompt, as `ui.key` names it (R15.3). While the focus is on, Left and Right move
 * the focus between the focus stops (R15.2), and Esc ends the focus. The mod also takes Enter and
 * the hint keys of the focused pill, so the prompt does not get them; a hint key gives its
 * action. Each other key ends the focus and goes on to the prompt. The focused pill is the one
 * that the draw shows as focused (agent's choice 61). Enter opens the dialog of a pill that has
 * one, and while a dialog is open it gets each key (R15.5). The prototype reads a key in lower
 * case, and so does this function.
 * A key with Ctrl or Meta is no key of a pill and no key of a dialog (DEC-205): it ends the
 * focus, which closes an open dialog, and it goes on to Claude Code. The prototype does not read
 * the modifier keys, so there Ctrl+F acts as `f`.
 */
function keyAtFocus(state: FocusState, key: string, modifiers: Modifiers): KeyResult {
  // While the rows show no focus stop, the keys read the focus stop of the state.
  const stop = shownStop(state) ?? state.stop;
  if (stop === undefined) {
    return { taken: false, changed: false };
  }
  if (modifiers.ctrl === true || modifiers.meta === true) {
    state.stop = undefined;
    state.dialog = undefined;
    return { taken: false, changed: true };
  }
  const name = key.toLowerCase();
  if (state.dialog !== undefined && state.facts !== undefined) {
    return openDialogKey(state, state.dialog, name, state.facts);
  }
  if (name === "left" || name === "right") {
    state.stop = stopBeside(state, stop, name === "right" ? 1 : -1);
    return { taken: true, changed: true };
  }
  if (openDialog(state, stop, name)) {
    return { taken: true, changed: true };
  }
  if (keptKeys[stop].includes(name)) {
    const action = state.facts === undefined ? undefined : hintKeyAction(stop, name, state.facts);
    return { taken: true, changed: false, ...(action === undefined ? {} : { actions: [action] }) };
  }
  state.stop = undefined;
  return { taken: name === "escape", changed: true };
}

/**
 * A key at the prompt, as `ui.key` names it (R15.3): what the mod does with it (`keyAtFocus`).
 * A key can open a dialog in the pane, or close a dialog that is there (R15.5). The call that
 * opens or closes the pane is then the first of the actions, so the pane does not wait for a
 * call of the dialog, such as the effort command, which waits until the session is idle.
 * `modifiers` are the modifier keys of the event; a key with none is a plain key.
 */
export function focusKey(state: FocusState, key: string, modifiers: Modifiers = {}): KeyResult {
  const result = keyAtFocus(state, key, modifiers);
  const pane = paneAction(state);
  return pane === undefined ? result : { ...result, actions: [pane, ...(result.actions ?? [])] };
}

// A dim pill: each of its colors moves 60 % of the way to the background of the terminal
// (RES-303, "Pill focus"; the prototype's `DIM_TOWARD_BG` and `TERMINAL_BG`).
const BACKGROUND: Color = "#23252a";
const DIM_SHARE = 0.6;

/** A color moved toward the background, each of its three channels rounded as the prototype does. */
function dimColor(color: Color): Color {
  const channels = [1, 3, 5].map((at) => {
    const from = Number.parseInt(color.slice(at, at + 2), 16);
    const to = Number.parseInt(BACKGROUND.slice(at, at + 2), 16);
    return Math.round(from + (to - from) * DIM_SHARE)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/** A cell with dim colors. A cell with no color, such as a cell of a gap, does not change. */
function dimCell(cell: Cell): Cell {
  return {
    ...cell,
    ...(cell.fg === undefined ? {} : { fg: dimColor(cell.fg) }),
    ...(cell.bg === undefined ? {} : { bg: dimColor(cell.bg) }),
  };
}

/**
 * A draw of the site that does not draw the rows of the mod: a gate of R1.2 fails. The focus
 * ends, so the mod takes no key while no pill shows the focus.
 */
export function noteNoDraw(state: FocusState): void {
  state.draws = false;
  state.shown = [];
  state.facts = undefined;
  state.stop = undefined;
  state.dialog = undefined;
}

/** A draw of the site with the rows of the mod: the focus stops that the rows show. */
export function noteDraw(state: FocusState, rows: readonly (readonly Cell[])[]): void {
  state.draws = true;
  state.shown = focusStops.filter((stop) =>
    rows.some((row) => row.some((cell) => cell.pill === stop)),
  );
}

/**
 * The hints of a focused pill that show now (R15.4; RES-303, "Keys, actions and hint words"). The
 * table of `Hints` gives their order.
 */
function pillHints(stop: FocusStop, facts: FocusFacts): HintName[] {
  const hints: HintName[] = ["open", "close", "toggle"];
  if (stop === "directory") {
    hints.push("copy");
    if (facts.directoryCutOptionOn && facts.directoryNameIsLong) {
      hints.push("truncate");
    }
    if (facts.testDialog) {
      hints.push("test");
    }
  } else if (canSwitchFastMode(facts)) {
    hints.push("fastMode");
  }
  return hints;
}

/** The row between two rows of the statusline: one spacer, which Claude Code does not trim. */
const emptyRow = (): Cell[] => [{ char: "\u{2800}" }];

/** A row with no pill and no hint (the prototype's `isSpacer`). */
function isEmptyRow(row: readonly Cell[]): boolean {
  return row.every(
    (cell) => (cell.char === " " || cell.char === "\u{2800}") && cell.pill === undefined,
  );
}

/**
 * The rows with the hint row after the pill row at `at`. In the roomy form an empty row lies
 * between the two; in the tight form the hint row takes the place of that empty row. An empty row
 * follows the hint row in both forms.
 */
function withHintRow(
  rows: readonly Cell[][],
  at: number,
  hintRow: Cell[],
  form: "roomy" | "tight",
): Cell[][] {
  const next = rows[at + 1];
  const emptyFollows = next !== undefined && isEmptyRow(next);
  const rest = rows.slice(at + 1 + (emptyFollows ? 1 : 0));
  return [
    ...rows.slice(0, at + 1),
    ...(form === "roomy" ? [emptyRow()] : []),
    hintRow,
    emptyRow(),
    ...rest,
  ];
}

/** What the `StatusLine` site permits at a draw: `e.props.maxRows` and `e.props.columns`. */
export type FocusSite = { readonly maxRows: number; readonly columns: number };

/**
 * The rows of a draw with the focus (R15.2, R15.4), after `noteDraw`. While the focus is off, the
 * rows stay as they are.
 * - The focused pill keeps its colors, and each other cell with a color is dim. No outline marks
 *   the focus. When the rows do not show the focused pill, the first focus stop that shows is
 *   drawn as the focused one; when they show no focus stop, no pill is dim.
 * - The hint row of the focused pill comes after the last pill row (DEC-203): an empty row, the
 *   hint row from the left edge, and an empty row. An empty row at the end goes while the rows
 *   are more than `maxRows`. When that is not enough, the hint row takes the place of the empty
 *   row above it. When that is not enough either, no hint row shows. While a dialog is open, no
 *   hint row shows.
 * The prototype's `drawFocus` and `focusRows` hold each case of one pill row. With two pill rows
 * the prototype puts the hint row after the first one.
 */
export function focusRows(state: Readonly<FocusState>, rows: Cell[][], site: FocusSite): Cell[][] {
  const focus = shownStop(state);
  if (focus === undefined) {
    return rows;
  }
  const dim = rows.map((row) => row.map((cell) => (cell.pill === focus ? cell : dimCell(cell))));
  const showsFocus = dim.some((row) => row.some((cell) => cell.pill === focus));
  // While a dialog is open, the pill hints can do nothing: the dialog has the keys and its own
  // hint row, so the hint row of the pill does not show (R15.4).
  if (state.dialog !== undefined || state.facts === undefined || !showsFocus) {
    return dim;
  }
  const hints = hintCells({ hints: pillHints(focus, state.facts) });
  const hintRow: Cell[] = hints.slice(0, site.columns);
  const lastPillRow = dim.findLastIndex((row) => !isEmptyRow(row));
  for (const form of ["roomy", "tight"] as const) {
    const withHints = withHintRow(dim, lastPillRow, hintRow, form);
    // The pill row of the focus is never an empty row, so the rows always keep a last row.
    while (withHints.length > site.maxRows && isEmptyRow(withHints.at(-1) ?? [])) {
      withHints.pop();
    }
    if (withHints.length <= site.maxRows) {
      return withHints;
    }
  }
  return dim;
}
