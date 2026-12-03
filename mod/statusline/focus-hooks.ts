// What each hook of the keyboard focus does with the focus state (SPEC-010 R15.1, R15.3, R15.5 to
// R15.7, R16.8; "Code Style"): the run of the actions, a key, a wheel tick, the command of the
// focus, the start of a copy of the mod, a draw of the band, a draw of the pane, a close of the
// pane, and the write of the facts that a read of the session made. It also holds the cut that the key `t` turned
// off and that the timer puts back (R15.6, DEC-206).
// The focus state is the state value `statuslineFocus` (DEC-195). A key, the command, a close of
// the pane and a write of the facts read the value, change it and write it with `ifVersion`. A
// draw reads the value and writes nothing in the draw: what it learned goes through the writer
// after the draw, with `ifVersion` too (R16.4).
// `api.ts` gives the memory of this copy of the mod and the mods API calls. The replay of the
// focus reference gives a stand-in that records each call (R15.11), so it runs the code of a
// session.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { columnTree } from "../ui/cells";
import type { Elements } from "../ui/cells";
import { BLANK } from "../ui/glyphs";
import { runAction } from "./actions";
import type { Action, ActionCalls, CutSwitch } from "./actions";
import { isSameValue, writeState, writeStateAfterDraw } from "./atoms";
import type { StateRead, StateWriter, WriterCalls } from "./atoms";
import { DIALOG_PANE, dialogTree } from "./dialogs";
import type { DialogSite } from "./dialogs";
import {
  endMove,
  focusKey,
  focusStateOf,
  focusValueOf,
  isBodyMoving,
  noteBand,
  noteFacts,
  notePaneClosed,
  notePaneNotDrawn,
  paneAction,
  stepMove,
  toggleFocus,
  wheelTick,
} from "./focus";
import type { BandFacts, FocusMemory, FocusState, Modifiers, ValueFacts } from "./focus";
import { settled } from "./settled";
import { fixedCutOf } from "./values";
import type { OptionValues } from "./values";

/**
 * What follows the actions of the mod, as `api.ts` gives it. It does not throw. No action and no
 * change of the focus asks for a draw (`$.ui.invalidate`): a write of a state value draws each
 * site that read the value (R16.1).
 */
export type AfterAction = {
  /**
   * Starts the session read, and does not wait for it. After its own `$.config.set` the mod reads
   * the value again: its `config.set` hook does not hear the mod's own call (R16.1; RES-308, run
   * a1). The write of the read draws the site.
   */
  readonly readSession: () => void;
};

/** What the hooks and the draws of the focus use of the memory of one copy of the mod. */
export type ModMemory = {
  /** The writer of the state values of this copy of the mod (R16.4). */
  readonly writer: StateWriter;
  readonly focus: FocusMemory;
};

/**
 * The mods API calls of the focus value, each as `api.ts` spells it: its read, and the calls of
 * the writer of the state values, which has its write (`setState.statuslineFocus`). Each write
 * of the focus value names the version of a read as `ifVersion`, so the read is a `$.state.get`,
 * which `read` of `claude-code` also makes for a reference.
 */
export type FocusCalls = WriterCalls & {
  /**
   * `$.state.get` of the state value `statuslineFocus`: absent at version 0 while not written. In
   * a draw the call subscribes the site of the draw.
   */
  readonly readFocus: () => Promise<StateRead<"statuslineFocus">>;
};

/**
 * One read of the focus value, a change of it, and one write with `ifVersion` (R16.8). A change
 * that leaves the value as it is writes nothing, because each write draws each site again. It
 * gives what `change` gave for the value that Claude Code holds now, or `undefined` when another
 * write came between the read and the write: nothing changed then. It rejects when a call fails.
 * The writer's copy gets the value that Claude Code holds, also in a new copy of the mod after
 * a reload, for the write of each value again after `/clear` (R16.5).
 */
async function changeFocusOnce<Result>(
  writer: StateWriter,
  calls: FocusCalls,
  change: (state: FocusState) => Result,
): Promise<{ readonly result: Result } | undefined> {
  const { value, version } = await calls.readFocus();
  const state = focusStateOf(value);
  const result = change(state);
  const next = focusValueOf(state);
  // Claude Code holds `next`: the change left the value as it is, or the write landed.
  let isSet = isSameValue(next, value);
  if (!isSet) {
    ({ isSet } = await calls.setState.statuslineFocus(next, { ifVersion: version }));
  }
  if (!isSet) {
    return undefined;
  }
  writer.copy.statuslineFocus = next;
  return { result };
}

/**
 * A change of the focus by a key, by the command of the focus or by a close of the pane (R16.8,
 * agent's choice 79): one read of the focus value, the change, and one write with `ifVersion`
 * (`changeFocusOnce`). When another write came between the two, it reads and writes one more
 * time. It gives what `change` gave for the value that Claude Code holds now, or `undefined`
 * when the write missed two times or a call failed; one line then goes to the debug log. It
 * never rejects.
 */
async function changeFocus<Result>(
  writer: StateWriter,
  calls: FocusCalls,
  change: (state: FocusState) => Result,
): Promise<Result | undefined> {
  try {
    for (let tries = 0; tries < 2; tries += 1) {
      const changed = await changeFocusOnce(writer, calls, change);
      if (changed !== undefined) {
        return changed.result;
      }
    }
    calls.log("statusline focus: not written, another write came first two times");
  } catch (error) {
    calls.log(`statusline focus: ${String(error)}`);
  }
  return undefined;
}

/**
 * Claude Code did not draw the pane of a dialog (R15.5, DEC-200): `$.ui.open` answered that the
 * pane is not placed, or it rejected, and `runAction` wrote the line to the debug log. The
 * dialog closes as Esc does, with the same change of the focus value: its pill has the focus, and
 * the mod asks Claude Code to close the pane. It never rejects.
 */
async function closeDialogNotDrawn(
  memory: ModMemory,
  calls: ActionCalls & FocusCalls,
): Promise<void> {
  const close = await changeFocus(memory.writer, calls, notePaneNotDrawn);
  if (close !== undefined) {
    await runAction(calls, close);
  }
}

/** The mods API call of the timer of a move, as `api.ts` spells it. */
export type MoveTimerCalls = {
  /**
   * `$.clock.every(30, fn)`: the timer of a move, which calls `fn` each 30 ms until its
   * `cancel()`. The body of a dialog moves 1 row each 30 ms (R15.5, agent's choice 120; DEC-213).
   */
  readonly everyMoveTick: (fn: () => void) => { readonly cancel: () => void };
};

/** Stops the timer of a move, when one runs (R16.11). */
function stopMoveTimer(memory: ModMemory): void {
  memory.focus.moveTimer?.cancel();
  memory.focus.moveTimer = undefined;
}

/**
 * A tick of the timer of a move (R16.11, agent's choice 128): one read and one write of the focus
 * value, which moves the body of the open dialog 1 row to its target row (`stepMove`). That write
 * draws the band, so the tick makes no other call. The tick that gets to the target row stops
 * the timer, and so does a tick that finds no move. A tick whose write does not land, because
 * another write came first, moves nothing, and the next tick tries again. It never rejects: a
 * call that fails writes one line to the debug log and stops the timer, and the next key of the
 * dialog starts it again.
 */
async function tickMove(memory: ModMemory, calls: FocusCalls): Promise<void> {
  try {
    const stepped = await changeFocusOnce(memory.writer, calls, stepMove);
    if (stepped?.result === false) {
      stopMoveTimer(memory);
    }
  } catch (error) {
    stopMoveTimer(memory);
    calls.log(`statusline move: ${String(error)}`);
  }
}

/**
 * Starts the timer of a move when none runs (R16.11): a key left the body of the open dialog on
 * its way to a target row (R15.5). The timer runs only while a move runs.
 */
function startMoveTimer(memory: ModMemory, calls: FocusCalls & MoveTimerCalls): void {
  memory.focus.moveTimer ??= calls.everyMoveTick(() => {
    // The tick never rejects, and the timer does not wait for it.
    void tickMove(memory, calls);
  });
}

/**
 * The mods API calls of a key: the calls of its actions and of the focus value, the timer of a
 * move, and the clock.
 */
export type KeyCalls = ActionCalls &
  FocusCalls &
  MoveTimerCalls & {
    /** `$.clock.now()`: the moment at which the key `t` turned the fixed cut off (DEC-206). */
    readonly now: () => Promise<number>;
  };

/**
 * The time for which the key `t` turns the fixed cut of the directory name off (DEC-206). The
 * timer puts the cut back at its first tick after this time, so 15 to 20 seconds after the key.
 */
const CUT_OFF_MS = 15_000;

/**
 * The key `t` set the fixed cut of the directory name (R15.6). A cut that it turned off comes
 * back by itself (DEC-206), so the memory keeps the moment of the key, by the clock of Claude
 * Code. A cut that it turned on has no such moment: a second `t` puts the cut back at once, and
 * no tick of the timer changes it again.
 */
async function noteCutSet(memory: ModMemory, calls: KeyCalls, value: CutSwitch): Promise<void> {
  memory.focus.cutOffAt = value === "off" ? await settled(calls.now, Date.now()) : undefined;
}

/**
 * True while the key `t` holds the fixed cut of the directory name off (R15.6, DEC-206): the
 * writer's copy has the value `off` of the session, and the option `statuslineDirectoryCut` has
 * the cut on. The key holds the cut off for a short time only. With the option off there is no
 * cut to put back: the value `off` is then what the option says, and it stays.
 */
export function isCutHeldOff(writer: StateWriter, options: OptionValues): boolean {
  return (
    writer.copy.statuslineSessionDirectoryCut === "off" &&
    fixedCutOf(options, "statuslineDirectoryCut").on
  );
}

/**
 * Puts the fixed cut of the directory name back where the key `t` holds it off (`isCutHeldOff`):
 * the value of the session is `on` again, and that write draws the statusline. The memory keeps
 * no moment of the key then. The timer calls it (`putCutBackWhenDue`), and so does the start of
 * a copy of the mod: a reload keeps the value `off`, and the new copy has no moment for it, so
 * the cut is on at once (R16.5). It never rejects.
 */
export async function putCutBack(
  memory: ModMemory,
  calls: WriterCalls,
  options: OptionValues,
): Promise<void> {
  memory.focus.cutOffAt = undefined;
  if (isCutHeldOff(memory.writer, options)) {
    await writeState(memory.writer, calls, "statuslineSessionDirectoryCut", "on");
  }
}

/**
 * A tick of the timer, at the clock time `now` (R16.11): when the key `t` turned the fixed cut of
 * the directory name off 15 seconds ago or more, the cut comes back (R15.6, DEC-206,
 * `putCutBack`). The focus can be on or off. It never rejects.
 */
export async function putCutBackWhenDue(
  memory: ModMemory,
  calls: WriterCalls,
  options: OptionValues,
  now: number,
): Promise<void> {
  const { cutOffAt } = memory.focus;
  if (cutOffAt !== undefined && now - cutOffAt >= CUT_OFF_MS) {
    await putCutBack(memory, calls, options);
  }
}

/**
 * Runs the actions of a key or of a dialog in their order (R15.6, R15.7): each call ends before
 * the next one starts (DEC-189). A failed action draws nothing and writes one line to the debug
 * log (agent's choice 33), and the next action runs. The first call starts before this function
 * gives its promise. It never rejects.
 * When the call that opens the pane of a dialog fails, the dialog closes (`closeDialogNotDrawn`).
 * When a `config.set` call of fast mode or of the model resolved, the session read starts: the
 * mod shows the new value only after Claude Code gave it (R16.1). The mod keeps no effort level
 * of an effort call: the model pill and the Model dialog show the new one when a note of Claude
 * Code gives it (R16.9).
 * When the key `t` set the fixed cut of the directory name, the memory notes it for the timer
 * (`noteCutSet`).
 */
export async function runActions(
  memory: ModMemory,
  calls: KeyCalls,
  after: AfterAction,
  actions: readonly Action[],
): Promise<void> {
  try {
    for (const action of actions) {
      const isDone = await runAction(calls, action);
      if (isDone && action.call === "config.set") {
        after.readSession();
      } else if (isDone && action.call === "state.set") {
        await noteCutSet(memory, calls, action.value);
      } else if (!isDone && action.call === "ui.open") {
        await closeDialogNotDrawn(memory, calls);
      }
    }
  } catch (error) {
    calls.log(`statusline action: ${String(error)}`);
  }
}

/** What the mod does with a key at the prompt. */
export type KeyTaken = {
  /** The mod takes the key, so that it does not go on to the prompt. */
  readonly taken: boolean;
  /** Ends when each action of the key ended. It never rejects. */
  readonly done: Promise<void>;
};

/**
 * A key at the prompt (`ui.key`, R15.3): `taken` is true when the mod takes the key. While the
 * focus is off the mod takes no key. While a dialog is open, it gets each key (R15.5).
 * The key makes one read and one write of the focus value before it answers, and no other call:
 * the hook must answer in 50 ms (R16.8, `changeFocus`). The actions of a hint key or of an
 * applied dialog run beside the hook; their first call starts before the key answers, so the
 * calls keep the order of the keys. A key whose write did not land is not taken.
 * A key that leaves the body of the open dialog on its way to a target row starts the timer of
 * a move when none runs (R15.5, R16.11): the body then moves 1 row at each tick.
 * `modifiers` are the modifier keys of the event: a key with Ctrl or Meta ends the focus and is
 * not taken, as each key that is no key of the focus (DEC-205, `focusKey`).
 */
export async function takeKey(
  memory: ModMemory,
  calls: KeyCalls,
  after: AfterAction,
  key: string,
  modifiers?: Modifiers,
): Promise<KeyTaken> {
  const changed = await changeFocus(memory.writer, calls, (state) => ({
    result: focusKey(state, key, modifiers),
    isMoving: isBodyMoving(state),
  }));
  if (changed?.isMoving === true) {
    startMoveTimer(memory, calls);
  }
  const result = changed?.result;
  const done =
    result?.actions === undefined
      ? Promise.resolve()
      : runActions(memory, calls, after, result.actions);
  return { taken: result?.taken === true, done };
}

/** A move of the window of a site, as `ui.scroll` tells it: the site, and the rows of the move. */
export type SiteScroll = {
  /** `Pane` or `AbovePrompt` (`e.component`). */
  readonly component: string;
  /** The rows that the move asks for, negative toward the top (`e.by`). */
  readonly by: number;
};

/**
 * A move of the window of a site (`ui.scroll`, R15.5, R16.14): true when the mod takes the event,
 * so that the hook does not pass it on, and Claude Code does not scroll the band. The mod takes
 * each event of the band while the wheel moves the body of its open dialog (`wheelTick`).
 * - The tick makes one read and one write of the focus value, as a key does (R16.8). That write
 *   draws the band, so the tick makes no other call. A tick at an end of the body writes
 *   nothing. A tick whose write does not land moves nothing; the mod takes the event also then.
 * - The mod passes each other event on, and writes nothing: an event of a pane, of a band with no
 *   such dialog, and of a dialog that is taller than the band (agent's choice 129). In that low
 *   window the wheel scrolls the band of Claude Code.
 * It never rejects: a call that fails writes one line to the debug log.
 */
export async function scrollBand(
  memory: ModMemory,
  calls: FocusCalls,
  scroll: SiteScroll,
): Promise<boolean> {
  if (scroll.component !== "AbovePrompt") {
    return false;
  }
  let taken = false;
  try {
    await changeFocusOnce(memory.writer, calls, (state) => {
      taken = wheelTick(state, scroll.by);
    });
  } catch (error) {
    calls.log(`statusline scroll: ${String(error)}`);
  }
  return taken;
}

/**
 * A run of the command of the keyboard focus (R15.1): the focus starts on the directory pill, or
 * ends. While the mod does not draw, nothing changes (agent's choice 41). When the focus starts,
 * the command writes the facts that the memory holds into the value, for the keys and the
 * dialogs (R16.8, `noteFacts`). The end of the focus closes an open dialog, and so the pane of a
 * dialog: the pane follows the focus state after a change that is no key (R15.5). The promise
 * ends when the call of the pane ended. It never rejects.
 */
export async function runFocusCommand(
  memory: ModMemory,
  calls: ActionCalls & FocusCalls,
): Promise<void> {
  const pane = await changeFocus(memory.writer, calls, (state) => {
    const isChanged = toggleFocus(state);
    noteFacts(state, memory.focus);
    return isChanged ? paneAction(state) : undefined;
  });
  if (pane !== undefined) {
    await runAction(calls, pane);
  }
}

/**
 * A read changed its part of the facts in the memory (R16.8). While the focus is on, the facts of
 * the focus value are written again, so a key and a dialog read no second value. With the focus
 * off nothing is written: the value has no facts then, and the command of the focus writes them
 * when the focus starts. Before the first draw of this copy of the mod the facts of a draw are
 * absent, and the write waits for that draw. It never rejects.
 */
async function writeFactsOfMemory(memory: ModMemory, calls: FocusCalls): Promise<void> {
  if (memory.focus.drawFacts !== undefined) {
    await changeFocus(memory.writer, calls, (state) => {
      noteFacts(state, memory.focus);
    });
  }
}

/**
 * The session read or the gate read made the facts of its two state values (R16.8). At a change
 * of them, the facts of the focus value are written again (`writeFactsOfMemory`). It never
 * rejects.
 */
export async function writeFocusFacts(
  memory: ModMemory,
  calls: FocusCalls,
  valueFacts: ValueFacts,
): Promise<void> {
  if (isSameValue(memory.focus.valueFacts, valueFacts)) {
    return;
  }
  memory.focus.valueFacts = valueFacts;
  await writeFactsOfMemory(memory, calls);
}

/**
 * The account read worked out whether the account can run fast mode (R15.7, R16.8). At a change
 * of that fact, the facts of the focus value are written again, as `writeFocusFacts` does for the
 * facts of the session read and of the gate read. It never rejects.
 */
export async function writeAccountFact(
  memory: ModMemory,
  calls: FocusCalls,
  accountCanRunFastMode: boolean,
): Promise<void> {
  if (memory.focus.accountCanRunFastMode === accountCanRunFastMode) {
    return;
  }
  memory.focus.accountCanRunFastMode = accountCanRunFastMode;
  await writeFactsOfMemory(memory, calls);
}

/**
 * The start of a copy of the mod (`session.start`, R16.8, agent's choice 80). The focus value
 * stays through a reload of the mod, so the focus and a dialog in the band stay, and the new copy
 * draws them. A dialog in the pane closes as Esc does, with the focus on its pill, and the mod
 * closes the pane: no run tested a pane through a reload. The read takes the value into the
 * writer's copy of the new copy of the mod (R16.5). In a new session the value is absent, and
 * the start writes the focus state of a new session. It never rejects.
 * A move of the body of a dialog in the band ends: the new copy has no timer, so it writes the
 * target row as the first body row (agent's choice 128).
 */
export async function startFocus(
  memory: ModMemory,
  calls: ActionCalls & FocusCalls,
): Promise<void> {
  const wasPaneOpen = await changeFocus(memory.writer, calls, (state) => {
    const { paneOpen } = state;
    notePaneClosed(state);
    endMove(state);
    return paneOpen;
  });
  if (wasPaneOpen === true) {
    await runAction(calls, { call: "ui.close", id: DIALOG_PANE });
  }
}

/** A close of a pane, as `ui.close` tells it: the id of the pane, and who closes it. */
export type PaneClose = { readonly id: string; readonly origin: { readonly kind: string } };

/**
 * A pane closes (`ui.close`). When the person closes the pane of the dialogs, with its ✕ mark or
 * with Esc in a pane that has the keys, the dialog closes as Esc does (R15.5). A close that the
 * mod asked for has the origin `plugin`: the focus state has it already, so it does not count.
 * It never rejects.
 */
export async function paneClosed(
  memory: ModMemory,
  calls: FocusCalls,
  close: PaneClose,
): Promise<void> {
  if (close.id === DIALOG_PANE && close.origin.kind === "person") {
    await changeFocus(memory.writer, calls, notePaneClosed);
  }
}

/** A draw of the band above the prompt: what the `AbovePrompt` site tells the mod. */
export type BandDraw = BandFacts & {
  /** The surface that draws the band (`e.surface`). */
  readonly surface: string;
};

/**
 * A draw of the band above the prompt (`AbovePrompt`, R15.5, DEC-183): the tree of the open
 * dialog, `columns` wide, or `undefined` where the hook gives `next(e)`: while no dialog is open,
 * and while the dialog is in the pane. In fullscreen rendering the dialog has its full form at
 * each `maxRows` (DEC-209); in the classic renderer it has the first form that fits `maxRows`.
 * - Claude Code raises `AbovePrompt` on each attached surface. Only the terminal has the
 *   statusline, its keys and `Image`, which draws the corners of the panel (R15.13). So only the
 *   band of the terminal counts: on each other surface the hook gives `next(e)` and reads no
 *   value, and the focus state stays as it is.
 * - Each draw of the band of the terminal learns a collapse and a survey (`isCollapsed` and
 *   `hasSurvey` of the site). A dialog in the band closes then: the pill has the focus, and its
 *   hint row shows. The draw uses that at once, and the write of it goes after the draw (R16.4).
 *   The draw also learns the size and the renderer of the band, and the same write holds them
 *   (R16.8).
 * - While the focus is on and the band is collapsed, the hook gives one row: one cell U+2800
 *   with no colors, the empty row of the statusline (DEC-192). Claude Code does not put it on the
 *   screen. It shows its own row "plugin panel hidden" then, and lets Ctrl+X Ctrl+A or a click
 *   expand the band, only while a mod gives a tree for the band (RES-306). With the focus off,
 *   and for a survey with no collapse, the hook gives `next(e)`.
 * `elements` gives the elements of the site; it is asked only for a tree.
 */
export async function drawBand<Tree>(
  memory: ModMemory,
  calls: FocusCalls,
  band: BandDraw,
  elements: () => Elements<Tree>,
): Promise<Tree | undefined> {
  if (band.surface !== "terminal") {
    return undefined;
  }
  const read = await calls.readFocus();
  const state = focusStateOf(read.value);
  noteBand(state, band);
  writeStateAfterDraw(memory.writer, calls, "statuslineFocus", focusValueOf(state), read);
  if (band.isCollapsed) {
    // No dialog is in a collapsed band. The focus is on while a focus stop has it.
    return state.stop === undefined ? undefined : columnTree([[{ char: BLANK }]], elements());
  }
  if (state.dialog === undefined) {
    return undefined;
  }
  const { columns, maxRows, isFullscreen } = band;
  return dialogTree(state, { place: "band", columns, maxRows, isFullscreen }, elements());
}

/**
 * A draw of the pane of the dialogs (`Pane`, R15.5, DEC-183): the tree of a dialog that opened
 * while the band could not show it, or `undefined` where the hook gives `next(e)`: while the pane
 * has no dialog to draw. The mod closes the pane then. A draw of the statusline that gives
 * `next(e)` ends the focus and closes the dialog, with no key and no command. The call of the
 * pane runs beside the draw, and the write of the focus value goes after the draw (R16.4).
 */
export async function drawPane<Tree>(
  memory: ModMemory,
  calls: ActionCalls & FocusCalls,
  site: DialogSite,
  elements: Elements<Tree>,
): Promise<Tree | undefined> {
  const read = await calls.readFocus();
  const state = focusStateOf(read.value);
  const tree = dialogTree(state, site, elements);
  const action = tree === undefined ? paneAction(state) : undefined;
  if (action !== undefined) {
    writeStateAfterDraw(memory.writer, calls, "statuslineFocus", focusValueOf(state), read);
    // The call of the pane never rejects.
    void runAction(calls, action);
  }
  return tree;
}
