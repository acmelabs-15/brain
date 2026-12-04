// The dialogs of the statusline (SPEC-010 R15.5 to R15.8; DEC-183, DEC-186, DEC-187): the dialog
// that is open with the pill that owns it, its keys, its actions as plain data, and its props for
// `Dialog` of `mod/ui`. The frozen prototype is the reference for each rule here (DEC-185;
// RES-303, "Dialog", "SegmentControl", "Select" and "Keys, actions and hint words").
//
// One dialog is open at most. `focus.ts` keeps it in the focus state, opens it with a key on a
// focused pill, and gives it each key while it is open. `api.ts` draws its tree at the
// `AbovePrompt` site, or at the `Pane` site while the band cannot show it, and runs its actions.
//
// A dialog is one member of `DialogState`. Four functions read its kind: `dialogOf` (the dialog as
// it opens), `changedDialog` (the keys that change it), `appliedActions` (the calls of Enter) and
// `dialogContent` (what it draws).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Elements } from "../ui/cells";
import { Dialog, dialogLayout } from "../ui/dialog";
import type { DialogProps, DialogSegmentControl } from "../ui/dialog";
import { bodyRowAfterKey, bodyRowAfterWheel } from "../ui/dialog-body";
import { valueAfter } from "../ui/segment-control";
import { itemAfter, toggled } from "../ui/select";
import type { SelectItem } from "../ui/select";
import type { Action, DialogPane } from "./actions";
import { limitNoCellRuns, printable } from "./cut";
import { canChangeFastMode } from "./fast-mode";
import type { FocusFacts, FocusStop } from "./focus";
import { lastName } from "./pills-left";

/** The controls of the Model dialog, top to bottom: MODEL, EFFORT and FAST MODE (R15.7). */
export type ModelControl = "model" | "effort" | "fastMode";

/** What each open dialog holds of its body (R15.5, R16.8, agent's choice 127). */
type DialogBodyState = {
  /**
   * The first body row of the dialog in the band in fullscreen rendering: the first row of its
   * controls that the body shows, counted from 0. A key in the dialog and a tick of the timer of
   * a move write it. Absent: 0.
   */
  readonly bodyRow?: number;
  /**
   * The row that the body moves to, row by row, only while a move runs (R15.5, R16.11). A key
   * that leaves its control or its item outside the body writes it, and the tick that gets to it
   * removes it. A draw does not read it.
   */
  readonly bodyTarget?: number;
};

/** What an open dialog of each kind holds, with the pill that owns it. */
type DialogOfKind =
  /** The Directory dialog (R15.6): one single select with three items. */
  | {
      readonly kind: "directory";
      readonly pill: "directory";
      /** The index of the chosen item. */
      readonly chosen: number;
    }
  /**
   * The test dialog of the multi select (R15.8, agent's choice 44): the three items of the
   * Directory dialog in a multi select. It runs no action.
   */
  | {
      readonly kind: "multiSelectTest";
      readonly pill: "directory";
      /** The index of each chosen item, in the order of the items. */
      readonly chosen: readonly number[];
      /** The index of the item at the cursor. */
      readonly cursor: number;
    }
  /** The Model dialog (R15.7): three segment controls, FAST MODE only with the `fast` row. */
  | {
      readonly kind: "model";
      readonly pill: "model";
      /** The control that has the focus of the dialog: Left and Right change its value. */
      readonly focused: ModelControl;
      /**
       * The index of the chosen value of each control, in `MODELS`, `EFFORT_LEVELS` and
       * `FAST_MODE_VALUES`. `fastMode` has a value also while FAST MODE does not show.
       */
      readonly chosen: Readonly<Record<ModelControl, number>>;
    };

/**
 * The dialog that is open, with the pill that owns it: Esc closes the dialog, and that pill has
 * the focus again (R15.5).
 */
export type DialogState = DialogOfKind & DialogBodyState;

/** The Model dialog, as a member of `DialogState`. */
type ModelDialog = Extract<DialogState, { kind: "model" }>;

/**
 * The values of the MODEL control, each with the alias that the `model` row of `/config` takes
 * (RES-302 point 2; RES-303, "SegmentControl").
 */
const MODELS = [
  { name: "Haiku 5.5", alias: "haiku" },
  { name: "Sonnet 5.5", alias: "sonnet" },
  { name: "Opus 5.5", alias: "opus" },
  { name: "Fable 5.2", alias: "fable" },
] as const;
/** The values of the EFFORT control: the levels that `/effort` takes (RES-302 point 3). */
const EFFORT_LEVELS = ["low", "medium", "high", "xhigh", "max"];
/** The values of the FAST MODE control, in the words of `/fast on` of Claude Code. */
const FAST_MODE_VALUES = ["on", "off"];

/** Haiku 5.5 in `MODELS`: fast mode does not run on it (R15.7). */
const HAIKU = 0;
/** Opus 5.5 in `MODELS`: the chosen value for a session model that is none of the four. */
const OPUS = 2;
/** `medium` in `EFFORT_LEVELS`: the chosen value for a session with no level of the five. */
const MEDIUM = 1;
const FAST_MODE_ON = 0;
const FAST_MODE_OFF = 1;

/**
 * The values of the session in the three controls (R15.7): the dialog opens with them chosen, and
 * Enter makes a call only for a value that differs from them (DEC-189).
 * - The model: the first alias that the id of the session model holds, as the prototype reads
 *   it. A session model that is none of the four counts as Opus 5.5 (`proto.tsx` lines 1770 to
 *   1772).
 * - The effort level: the level of the model pill (R2.3). With no level, such as on a model with
 *   no effort level, and with a level that is none of the five, it counts as `medium`.
 * - Fast mode: the value of the `fast` row; `off` with no row.
 */
function sessionValues(facts: FocusFacts): Record<ModelControl, number> {
  const modelId = facts.modelId?.toLowerCase() ?? "";
  const model = MODELS.findIndex(({ alias }) => modelId.includes(alias));
  const effort = facts.effort === undefined ? -1 : EFFORT_LEVELS.indexOf(facts.effort);
  return {
    model: model === -1 ? OPUS : model,
    effort: effort === -1 ? MEDIUM : effort,
    fastMode: facts.fastRow === true ? FAST_MODE_ON : FAST_MODE_OFF,
  };
}

/** One control of the Model dialog as it is now. */
type ModelControlNow = {
  readonly id: ModelControl;
  /** The name of the control; `SegmentControl` draws it in capitals. */
  readonly label: string;
  readonly values: readonly string[];
  /** The control cannot change now: Up and Down skip it, and it makes no call. */
  readonly disabled: boolean;
};

/**
 * The controls that the Model dialog shows now, top to bottom (R15.7).
 * - FAST MODE shows only while `$.config.list()` has the `fast` row.
 * - FAST MODE is disabled while Haiku 5.5 is chosen in the dialog, and while a person cannot
 *   change fast mode (`canChangeFastMode`): the account cannot run fast mode, and fast mode is
 *   off (DEC-190). While fast mode is on, the control stays usable for the change to off
 *   (DEC-193).
 */
function modelControls(dialog: ModelDialog, facts: FocusFacts): ModelControlNow[] {
  const controls: ModelControlNow[] = [
    { id: "model", label: "Model", values: MODELS.map(({ name }) => name), disabled: false },
    { id: "effort", label: "Effort", values: EFFORT_LEVELS, disabled: false },
  ];
  if (facts.fastRow !== undefined) {
    controls.push({
      id: "fastMode",
      label: "Fast mode",
      values: FAST_MODE_VALUES,
      disabled: dialog.chosen.model === HAIKU || !canChangeFastMode(facts),
    });
  }
  return controls;
}

/**
 * The dialog that a key opens on a focused pill, as it opens, or `undefined` for a key that opens
 * none there.
 * - Enter on the directory pill opens the Directory dialog, with its first item chosen (R15.5).
 * - Enter on the model pill opens the Model dialog, with the focus on MODEL and with the model,
 *   the effort level and fast mode of the session chosen (R15.7).
 * - `g` on the directory pill opens the test dialog of the multi select, only in a session with
 *   `BRAIN_STATUSLINE_TEST_DIALOG=1` (agent's choice 44). It opens as the multi select of
 *   prototype version 4.21 did: a chosen item with the cursor, an item that is not chosen, and a
 *   chosen item.
 */
export function dialogOf(pill: FocusStop, key: string, facts: FocusFacts): DialogState | undefined {
  if (pill === "model") {
    return key === "return"
      ? { kind: "model", pill, focused: "model", chosen: sessionValues(facts) }
      : undefined;
  }
  if (key === "return") {
    return { kind: "directory", pill, chosen: 0 };
  }
  return key === "g" && facts.testDialog
    ? { kind: "multiSelectTest", pill, chosen: [0, 2], cursor: 0 }
    : undefined;
}

/** One item of the Directory dialog: its texts, and the action that Enter runs for it. */
type DirectoryItem = SelectItem & { readonly action: Action };

/** The platforms where the Directory dialog has its Linux items; `wsl` is Linux under Windows. */
const LINUX_PLATFORMS: ReadonlySet<string | undefined> = new Set(["linux", "wsl"]);

/**
 * Whether the name of a directory has an ending (DEC-194): its last path part holds a dot that is
 * not its first and not its last character. `tool.app` and `example.com` have one; `.config`,
 * `proj` and `v1.` have none.
 */
function hasNameEnding(directory: string): boolean {
  return lastName(directory).slice(1, -1).includes(".");
}

/**
 * The item Open in Finder on macOS (R15.6, DEC-194). `open <directory>` gives the directory to
 * Launch Services, which starts a package directory, such as `tool.app`, as a program. A
 * directory is a package by the ending of its name. So for a name with an ending the call has
 * `-R`, which shows the directory selected in its parent folder and never starts it. Each other
 * directory opens in a Finder window. The description says what Finder shows (agent's choice 87).
 */
function openInFinder(directory: string): DirectoryItem {
  const selectsOnly = hasNameEnding(directory);
  return {
    title: "Open in Finder",
    description: selectsOnly
      ? "Shows the directory in its parent folder."
      : "Shows the directory in a new Finder window.",
    action: {
      call: "process.run",
      argv: selectsOnly ? ["/usr/bin/open", "-R", directory] : ["/usr/bin/open", directory],
    },
  };
}

/**
 * The items of the Directory dialog with their actions (R15.6; RES-303, "Select" and "The calls
 * each action makes"). No shell runs: each program gets the path of the directory as one argument.
 * On Linux the first item names the file manager and runs `xdg-open`, and Open in Cursor runs
 * `cursor` (agent's choice 32). Each other platform gets the items of macOS, the reference.
 */
function directoryItems(facts: FocusFacts): readonly DirectoryItem[] {
  const { directory, platform } = facts;
  const isLinux = LINUX_PLATFORMS.has(platform);
  return [
    isLinux
      ? {
          title: "Open in file manager",
          description: "Shows the directory in the file manager.",
          action: { call: "process.run", argv: ["xdg-open", directory] },
        }
      : openInFinder(directory),
    {
      title: "Open in Cursor",
      description: "Opens the directory as a project in Cursor.",
      action: {
        call: "process.run",
        argv: isLinux ? ["cursor", directory] : ["/usr/bin/open", "-a", "Cursor", directory],
      },
    },
    {
      title: "Copy path",
      description: "Puts the full path of the directory on the clipboard.",
      action: { call: "ui.copy", text: directory },
    },
  ];
}

/** The texts of the items of the Directory dialog, as `Select` of `mod/ui` takes them. */
function directoryItemTexts(facts: FocusFacts): SelectItem[] {
  return directoryItems(facts).map(({ title, description }) => ({ title, description }));
}

/** What a key does in an open dialog (R15.5). The dialog takes each key. */
export type DialogKeyResult =
  /** The dialog stays open. `dialog` is the same object when the key changed nothing. */
  | { readonly dialog: DialogState }
  /** Esc closed the dialog: the pill that owns it has the focus again. */
  | { readonly closed: "back-to-pill" }
  /**
   * Enter applied the dialog and closed it: the focus ends, and the prompt has the keys again.
   * `actions` are the calls of the dialog in their order, which `runActions` runs.
   */
  | { readonly closed: "applied"; readonly actions: readonly Action[] };

/**
 * The actions of an applied Model dialog (R15.7, DEC-189; RES-303, "The calls each action
 * makes"): one call for each value that differs from the value of the session, the model first,
 * then the effort level, then fast mode. A value that the person did not change makes no call, so
 * Enter saves no default again and adds no line to the transcript.
 * - The model: `$.config.set` of the `model` row with the alias. `/model` opens a question.
 * - The effort level: the command `/effort <level>`.
 * - Fast mode: `$.config.set` of the `fast` row, the call of the key `f` of the model pill. No
 *   call goes while FAST MODE is disabled or does not show (`modelControls`): with Haiku 5.5
 *   chosen, while a person cannot change fast mode (DEC-190, DEC-193), and with no `fast` row.
 */
function modelActions(dialog: ModelDialog, facts: FocusFacts): Action[] {
  const { chosen } = dialog;
  const session = sessionValues(facts);
  const actions: Action[] = [];
  const model = MODELS[chosen.model];
  if (model !== undefined && chosen.model !== session.model) {
    actions.push({ call: "config.set", key: "model", value: model.alias });
  }
  const effort = EFFORT_LEVELS[chosen.effort];
  if (effort !== undefined && chosen.effort !== session.effort) {
    actions.push({ call: "command.run", command: "effort", args: effort });
  }
  const fastMode = modelControls(dialog, facts).find(({ id }) => id === "fastMode");
  if (fastMode?.disabled === false && chosen.fastMode !== session.fastMode) {
    actions.push({ call: "config.set", key: "fast", value: chosen.fastMode === FAST_MODE_ON });
  }
  return actions;
}

/**
 * The actions of an applied dialog, in the order of their calls (R15.6, R15.7; RES-303, "The
 * calls each action makes"). The Directory dialog gives the one action of its chosen item. The
 * Model dialog gives one for each changed value. The test dialog gives none (agent's choice 44).
 */
function appliedActions(dialog: DialogState, facts: FocusFacts): Action[] {
  switch (dialog.kind) {
    case "directory": {
      const item = directoryItems(facts)[dialog.chosen];
      return item === undefined ? [] : [item.action];
    }
    case "model": {
      return modelActions(dialog, facts);
    }
    default: {
      return [];
    }
  }
}

/**
 * The Model dialog after a key (R15.7; RES-303, "Keys, actions and hint words"): the same object
 * when the key changed nothing.
 * - Up and Down move the focus to the control before or after. They skip a disabled control and
 *   stop at the ends.
 * - Left and Right choose the value before or after in the control with the focus, and go round.
 *   A control that is disabled or does not show keeps its value.
 */
function changedModelDialog(dialog: ModelDialog, key: string, facts: FocusFacts): ModelDialog {
  const controls = modelControls(dialog, facts);
  const at = controls.findIndex(({ id }) => id === dialog.focused);
  if (key === "up" || key === "down") {
    const step = key === "down" ? 1 : -1;
    let next = at + step;
    while (controls[next]?.disabled === true) {
      next += step;
    }
    const control = controls[next];
    return control === undefined ? dialog : { ...dialog, focused: control.id };
  }
  const control = controls[at];
  if ((key !== "left" && key !== "right") || control === undefined || control.disabled) {
    return dialog;
  }
  const value = valueAfter(dialog.chosen[control.id], control.values.length, key);
  return { ...dialog, chosen: { ...dialog.chosen, [control.id]: value } };
}

/**
 * The dialog after a key that is not Enter and not Esc: the same object when the key changed
 * nothing.
 * - The Directory dialog: Up and Down move the chosen item and stop at the ends (R15.6).
 * - The Model dialog: `changedModelDialog`.
 * - The test dialog: Up and Down move the cursor and stop at the ends (agent's choice 59), and
 *   Space turns the choice of the item at the cursor on or off (R15.8).
 */
function changedDialog(dialog: DialogState, key: string, facts: FocusFacts): DialogState {
  const move = key === "up" || key === "down" ? key : undefined;
  const count = directoryItems(facts).length;
  switch (dialog.kind) {
    case "directory": {
      const chosen = move === undefined ? dialog.chosen : itemAfter(dialog.chosen, count, move);
      return chosen === dialog.chosen ? dialog : { ...dialog, chosen };
    }
    case "model": {
      return changedModelDialog(dialog, key, facts);
    }
    default: {
      if (key === "space") {
        return { ...dialog, chosen: toggled(dialog.chosen, dialog.cursor) };
      }
      const cursor = move === undefined ? dialog.cursor : itemAfter(dialog.cursor, count, move);
      return cursor === dialog.cursor ? dialog : { ...dialog, cursor };
    }
  }
}

/**
 * The pane of the dialogs (R15.5, DEC-183): the id that `$.ui.open` and `$.ui.close` get, and the
 * `requestId` of its `Pane` site. The statusline has one pane, because one dialog is open at
 * most. Claude Code has one pane for each id over all plugins, so the id names the plugin.
 */
export const DIALOG_PANE = "brain-statusline-dialog";

/**
 * The rows that a dialog can take in a pane. The `Pane` site has no `maxRows`. The prototype gave
 * 40, so a dialog in a pane takes its roomiest form (`proto.tsx` line 1857).
 */
export const PANE_MAX_ROWS = 40;

/**
 * The fewest rows that an inline pane asks for: `rows` of `$.ui.open` (R15.5). The prototype
 * asked for them for each dialog. A docked pane has no rows of its own.
 */
const PANE_ROWS = 24;

/**
 * The columns of the pane where `dialogPane` counts the rows of a dialog (agent's choice 89).
 * The mod asks for the pane before Claude Code gives its width, and an inline pane is as wide as
 * the terminal. At this width the description of the Model dialog takes one line.
 */
const PANE_COUNT_COLUMNS = 80;

/**
 * Where a dialog draws (R15.5): the band above the prompt (`AbovePrompt`), or the pane, while
 * the band is collapsed or a survey holds it.
 */
export type DialogPlace = "band" | "pane";

/**
 * The site where a dialog draws: its place, and its size. The band gives `bodyColumns` and
 * `maxRows`; the pane gives `bodyColumns` and takes `PANE_MAX_ROWS` (R15.5).
 */
export type DialogSite = {
  readonly place: DialogPlace;
  readonly columns: number;
  readonly maxRows: number;
  /**
   * The site is in fullscreen rendering: `isFullscreen` of the viewport of its draw is `true`.
   * Only the band reads it (R15.5, agent's choice 117).
   */
  readonly isFullscreen?: boolean;
};

/** The title, the description, the hints and the children of a dialog: the props with no site. */
type DialogContent = Omit<DialogProps, "columns" | "maxRows">;

/**
 * What the Model dialog draws (R15.7; RES-303, "Description" and "SegmentControl"): MODEL, then
 * EFFORT and FAST MODE, which `Dialog` sets side by side in a form that says so. With no `fast`
 * row the dialog has no FAST MODE control, and its description does not name fast mode.
 */
function modelDialogContent(dialog: ModelDialog, facts: FocusFacts): DialogContent {
  const [model, effort, fastMode] = modelControls(dialog, facts).map(
    ({ id, label, values, disabled }): DialogSegmentControl => ({
      type: "segmentControl",
      label,
      values,
      chosen: dialog.chosen[id],
      focused: dialog.focused === id,
      disabled,
    }),
  );
  const pair =
    effort === undefined || fastMode === undefined
      ? undefined
      : ({ type: "sideBySide", children: [effort, fastMode] } as const);
  return {
    title: "Model",
    description:
      pair === undefined
        ? "The model and its effort, from the next turn on."
        : "The model, its effort and fast mode, from the next turn on.",
    hints: ["move", "change", "apply", "close"],
    children: [model, pair ?? effort].filter((child) => child !== undefined),
  };
}

/**
 * What a dialog draws (R15.6 to R15.8; RES-303, "Description", "SegmentControl" and "Select").
 * The name of the directory in the description has no character that acts on the terminal.
 */
function dialogContent(dialog: DialogState, facts: FocusFacts): DialogContent {
  switch (dialog.kind) {
    case "directory": {
      const name = printable(limitNoCellRuns(lastName(facts.directory)));
      return {
        title: "Directory",
        description: `The directory ${name} of this session: open it or copy its path.`,
        hints: ["move", "apply", "close"],
        children: [
          {
            type: "select",
            form: "single",
            chosen: dialog.chosen,
            items: directoryItemTexts(facts),
          },
        ],
      };
    }
    case "model": {
      return modelDialogContent(dialog, facts);
    }
    default: {
      return {
        title: "Test: multi select",
        description: "A test of the multi select: Enter runs no action.",
        hints: ["move", "select", "apply", "close"],
        children: [
          {
            type: "select",
            form: "multi",
            chosen: dialog.chosen,
            cursor: dialog.cursor,
            items: directoryItemTexts(facts),
          },
        ],
      };
    }
  }
}

/**
 * The props of a dialog for `Dialog` of `mod/ui` at a site of a size (R15.5). The band in
 * fullscreen rendering gets the full form at each `maxRows` (DEC-209). Each other site, and a
 * site with no place, gets the first form that fits it.
 */
export function dialogProps(
  dialog: DialogState,
  facts: FocusFacts,
  site: Pick<DialogSite, "columns" | "maxRows"> & Partial<DialogSite>,
): DialogProps {
  return {
    ...dialogContent(dialog, facts),
    columns: site.columns,
    maxRows: site.maxRows,
    fullscreenBand: site.place === "band" && site.isFullscreen === true,
    bodyRow: dialog.bodyRow,
  };
}

/**
 * The keys that bring their control or their item back into the body of a dialog (R15.5, agent's
 * choice 121): Up and Down, which move the focus, the chosen item or the cursor, and Left, Right
 * and Space, which change a value there.
 */
const BODY_KEYS: ReadonlySet<string> = new Set(["up", "down", "left", "right", "space"]);

/**
 * A dialog with its body on the way from its first body row to the row `target` (R15.5, agent's
 * choice 120): the body moves `rows` rows nearer, and not past the target. The dialog holds the
 * target row only while its body is not there, so a body at its target has no move. It gives
 * the same object when nothing changes. A value is JSON, so a field that is `undefined` is absent.
 */
function movedToward(dialog: DialogState, target: number, rows: number): DialogState {
  const { bodyRow = 0 } = dialog;
  const distance = target - bodyRow;
  const next = bodyRow + Math.sign(distance) * Math.min(rows, Math.abs(distance));
  const bodyTarget = next === target ? undefined : target;
  return next === bodyRow && bodyTarget === dialog.bodyTarget
    ? dialog
    : { ...dialog, bodyRow: next, bodyTarget };
}

/**
 * A dialog whose body moved `rows` rows to its target row, and at the target row the move ends.
 * A tick of the timer of a move is 1 row (R16.11). With no `rows` the body is at its target row
 * at once: the end of a move with no timer (R16.8, agent's choice 128). A dialog with no move
 * stays as it is.
 */
export function movedToTarget(dialog: DialogState, rows = Number.POSITIVE_INFINITY): DialogState {
  return dialog.bodyTarget === undefined ? dialog : movedToward(dialog, dialog.bodyTarget, rows);
}

/**
 * A dialog with its body after a key at a site (R15.5, DEC-209). When the control or the item of
 * the key does not show whole, the body scrolls to it, by the fewest rows that show it whole.
 * - The body moves row by row: 1 row with the key, and the dialog holds the target row for the
 *   timer of a move. A key in a move gives a new target row, and the body goes on from the row
 *   where it is. A key whose control or item shows whole ends a move.
 * - With reduced motion the body jumps to the target row in one step.
 * The key and the draw work the rows out with the same plain functions of `mod/ui` (R16.8). At a
 * site where the dialog shows whole, the row stays 0. It gives the same object when nothing
 * changes, for a key that is no key of the body, and for a caller that does not know the site.
 */
function scrolledToKey(
  dialog: DialogState,
  key: string,
  facts: FocusFacts,
  site: DialogSite | undefined,
): DialogState {
  if (site === undefined || !BODY_KEYS.has(key)) {
    return dialog;
  }
  const { body } = dialogLayout(dialogProps(dialog, facts, site));
  const target = bodyRowAfterKey(body, dialog.bodyRow ?? 0);
  return movedToward(dialog, target, facts.reducedMotion ? Number.POSITIVE_INFINITY : 1);
}

/**
 * A dialog with its body after a wheel tick at a site (R15.5, DEC-209): 2 rows up or down by the
 * sign of `by`, inside the rows that the body can show. A move ends: the dialog holds no target
 * row. The focus, the chosen item and the cursor stay. It gives the same object when nothing
 * changes, and `undefined` at a site where the wheel does not move the body: a dialog that shows
 * whole, a dialog at its exact minimum height, and a dialog that is taller than the band.
 */
export function scrolledByWheel(
  dialog: DialogState,
  by: number,
  facts: FocusFacts,
  site: DialogSite,
): DialogState | undefined {
  const { body, wheel } = dialogLayout(dialogProps(dialog, facts, site));
  if (!wheel) {
    return undefined;
  }
  const bodyRow = bodyRowAfterWheel(body, dialog.bodyRow ?? 0, by);
  return movedToward(dialog, bodyRow, Number.POSITIVE_INFINITY);
}

/**
 * A key in an open dialog, as `ui.key` names it, in lower case (R15.5; RES-303, "Keys, actions
 * and hint words"). Enter applies the dialog with no confirmation, and Esc closes it. Each other
 * key stays in the dialog, also a key that does nothing there: the dialog takes each key while
 * it is open.
 * `site` is the site where the dialog draws, when the caller knows it: the body of a dialog in
 * the band in fullscreen rendering scrolls to the control or the item of the key (`scrolledToKey`).
 */
export function dialogKey(
  dialog: DialogState,
  key: string,
  facts: FocusFacts,
  site?: DialogSite,
): DialogKeyResult {
  if (key === "escape") {
    return { closed: "back-to-pill" };
  }
  if (key === "return") {
    return { closed: "applied", actions: appliedActions(dialog, facts) };
  }
  return { dialog: scrolledToKey(changedDialog(dialog, key, facts), key, facts, site) };
}

/**
 * The pane of a dialog, as `$.ui.open` gets it (R15.5, DEC-183): the options of the prototype
 * (`proto.tsx` line 295), with the title of the dialog. Claude Code draws the title only while
 * more than one pane is open.
 * The pane asks for the rows that the dialog needs (DEC-199, agent's choice 89): the rows that
 * the dialog takes in a pane of `PANE_COUNT_COLUMNS` columns, 26 for the Model dialog with its
 * three controls. The prototype asked for 24 rows, and its inline pane cut the last 2 rows of
 * that dialog. A dialog that needs fewer rows asks for the 24 rows of the prototype.
 */
export function dialogPane(dialog: DialogState, facts: FocusFacts): DialogPane {
  const props = dialogProps(dialog, facts, { columns: PANE_COUNT_COLUMNS, maxRows: PANE_MAX_ROWS });
  return {
    id: DIALOG_PANE,
    title: props.title,
    rows: Math.max(PANE_ROWS, dialogLayout(props).rows.length),
    focus: true,
    closeOnEscape: true,
    holdToasts: true,
  };
}

/**
 * The tree of the open dialog at a site, in the form of that site (R15.5, `dialogProps`), or
 * `undefined` while that site does not draw it: while no dialog is open, and at the site that is
 * not the place of the dialog. The band and the pane both draw the dialog with this function;
 * `focus` is the focus state of the mod.
 */
export function dialogTree<Tree>(
  focus: {
    readonly dialog?: DialogState;
    readonly facts?: FocusFacts;
    readonly dialogInPane: boolean;
  },
  site: DialogSite,
  elements: Elements<Tree>,
): Tree | undefined {
  const { dialog, facts } = focus;
  const place: DialogPlace = focus.dialogInPane ? "pane" : "band";
  return dialog === undefined || facts === undefined || site.place !== place
    ? undefined
    : Dialog(dialogProps(dialog, facts, site), elements);
}
