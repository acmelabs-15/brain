// What each hook of the keyboard focus does with the focus state (SPEC-010 R15.1, R15.3, R15.5 to
// R15.7; "Code Style"): the run of the actions, a key, the command of the focus, a draw of the
// band, a draw of the pane with no dialog, and a close of the pane. Each function takes the focus
// state, the calls of the actions and a function that draws the site again. `api.ts` gives the
// state of this copy of the mod and the mods API calls. The replay of the focus reference gives
// its own state and a stand-in that records each call (R15.11), so it runs the code of a session.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { columnTree } from "../ui/cells";
import type { Elements } from "../ui/cells";
import { BLANK } from "../ui/glyphs";
import { runAction } from "./actions";
import type { Action, ActionCalls } from "./actions";
import { DIALOG_PANE, dialogTree } from "./dialogs";
import {
  focusKey,
  noteActionDone,
  noteBand,
  notePaneClosed,
  paneAction,
  toggleFocus,
} from "./focus";
import type { BandFacts, FocusState } from "./focus";

/** Draws the site again now, so that a change of the focus shows at once. It does not throw. */
export type Repaint = () => void;

/**
 * Runs the actions of a key or of a dialog in their order (R15.6, R15.7): each call ends before
 * the next one starts (DEC-189). Then it draws the site again, so that a new value shows at
 * once. A failed action draws nothing and writes one line to the debug log (agent's choice 33),
 * and the next action runs. The focus hears each action whose call worked. The first call starts
 * before this function gives its promise. It never rejects.
 */
export async function runActions(
  state: FocusState,
  calls: ActionCalls,
  repaint: Repaint,
  actions: readonly Action[],
): Promise<void> {
  try {
    for (const action of actions) {
      if (await runAction(calls, action)) {
        noteActionDone(state, action);
      }
    }
  } catch (error) {
    calls.log(`statusline action: ${String(error)}`);
  }
  repaint();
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
 * focus is off the mod takes no key. While a dialog is open, it gets each key (R15.5). The
 * actions of a hint key or of an applied dialog run beside the hook, so the key is taken at
 * once; their first call starts here, so the calls keep the order of the keys.
 */
export function takeKey(
  state: FocusState,
  calls: ActionCalls,
  repaint: Repaint,
  key: string,
): KeyTaken {
  const { taken, changed, actions } = focusKey(state, key);
  const done =
    actions === undefined ? Promise.resolve() : runActions(state, calls, repaint, actions);
  if (changed) {
    repaint();
  }
  return { taken, done };
}

/**
 * The pane of the dialogs follows the focus state after a change that is no key (R15.5): the mod
 * closes the pane when its dialog closed. A key gives the pane call with its own actions. The
 * promise ends when the call ended. It never throws and never rejects: an error goes to the debug
 * log.
 */
function followPane(state: FocusState, calls: ActionCalls, repaint: Repaint): Promise<void> {
  try {
    const action = paneAction(state);
    if (action !== undefined) {
      return runActions(state, calls, repaint, [action]);
    }
  } catch (error) {
    calls.log(`statusline dialog pane: ${String(error)}`);
  }
  return Promise.resolve();
}

/**
 * A run of the command of the keyboard focus (R15.1): the focus starts on the directory pill, or
 * ends. While the mod does not draw, nothing changes (agent's choice 41). The end of the focus
 * closes an open dialog, and so the pane of a dialog. The promise ends when the call of the pane
 * ended.
 */
export function runFocusCommand(
  state: FocusState,
  calls: ActionCalls,
  repaint: Repaint,
): Promise<void> {
  if (!toggleFocus(state)) {
    return Promise.resolve();
  }
  const done = followPane(state, calls, repaint);
  repaint();
  return done;
}

/**
 * A draw of the pane of the dialogs while the pane has no dialog to draw (R15.5): the mod closes
 * the pane. A draw of the statusline that gives `next(e)` ends the focus and closes the dialog,
 * with no key and no command. The promise ends when the call of the pane ended.
 */
export function paneDrawnWithNoDialog(
  state: FocusState,
  calls: ActionCalls,
  repaint: Repaint,
): Promise<void> {
  return followPane(state, calls, repaint);
}

/** A close of a pane, as `ui.close` tells it: the id of the pane, and who closes it. */
export type PaneClose = { readonly id: string; readonly origin: { readonly kind: string } };

/**
 * A pane closes (`ui.close`). When the person closes the pane of the dialogs, with its ✕ mark or
 * with Esc in a pane that has the keys, the dialog closes as Esc does (R15.5). A close that the
 * mod asked for has the origin `plugin`: the focus state has it already, so it does not count.
 */
export function paneClosed(state: FocusState, repaint: Repaint, close: PaneClose): void {
  if (close.id !== DIALOG_PANE || close.origin.kind !== "person") {
    return;
  }
  if (notePaneClosed(state)) {
    repaint();
  }
}

/** A draw of the band above the prompt: what the `AbovePrompt` site tells the mod. */
export type BandDraw = BandFacts & {
  /** The surface that draws the band (`e.surface`). */
  readonly surface: string;
  /** `bodyColumns` of the site. */
  readonly columns: number;
  /** `maxRows` of the site. */
  readonly maxRows: number;
};

/**
 * A draw of the band above the prompt (`AbovePrompt`, R15.5, DEC-183): the tree of the open
 * dialog, `columns` wide and in the first form that fits `maxRows`, or `undefined` where the hook
 * gives `next(e)`: while no dialog is open, and while the dialog is in the pane.
 * - Claude Code raises `AbovePrompt` on each attached surface. Only the terminal has the
 *   statusline, its keys and `Image`, which draws the corners of the panel (R15.13). So only the
 *   band of the terminal counts: on each other surface the hook gives `next(e)`, and the focus
 *   state stays as it is.
 * - Each draw of the band of the terminal tells the focus of a collapse and of a survey
 *   (`isCollapsed` and `hasSurvey` of the site). A dialog in the band closes then, and the site
 *   draws again: the pill has the focus, and its hint row shows.
 * - While the focus is on and the band is collapsed, the hook gives one row: one cell U+2800
 *   with no colors, the empty row of the statusline (DEC-192). Claude Code does not put it on the
 *   screen. It shows its own row "plugin panel hidden" then, and lets Ctrl+X Ctrl+A or a click
 *   expand the band, only while a mod gives a tree for the band (RES-306). With the focus off,
 *   and for a survey with no collapse, the hook gives `next(e)`.
 * `elements` gives the elements of the site; it is asked only for a tree.
 */
export function drawBand<Tree>(
  state: FocusState,
  repaint: Repaint,
  band: BandDraw,
  elements: () => Elements<Tree>,
): Tree | undefined {
  if (band.surface !== "terminal") {
    return undefined;
  }
  if (noteBand(state, band)) {
    repaint();
  }
  if (band.isCollapsed) {
    // No dialog is in a collapsed band. The focus is on while a focus stop has it.
    return state.stop === undefined ? undefined : columnTree([[{ char: BLANK }]], elements());
  }
  if (state.dialog === undefined) {
    return undefined;
  }
  const site = { place: "band", columns: band.columns, maxRows: band.maxRows } as const;
  return dialogTree(state, site, elements());
}
