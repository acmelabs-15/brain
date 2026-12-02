import { describe, expect, test } from "bun:test";

import { loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type { FocusCell } from "../../../scripts/statusline/golden/focus-file";
import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import type { RecordedCall } from "../../../scripts/statusline/golden/focus-stand-in";
import {
  dialogCellsOf,
  goldenDialogCells,
  rowNodes,
  elements as uiElements,
} from "../../ui/__tests__/stand-in";
import type { PictureCell } from "../../ui/__tests__/stand-in";
import type { DialogProps, DialogSegmentControl } from "../../ui/dialog";
import { runAction } from "../actions";
import type { ActionCalls } from "../actions";
import { dialogKey, dialogProps, dialogTree } from "../dialogs";
import type { DialogSite } from "../dialogs";
import { newDrawState, noteTurnStep } from "../draw";
import type { DrawCalls, DrawState, SiteProps } from "../draw";
import {
  focusKey,
  noteActionDone,
  noteBand,
  notePaneClosed,
  paneAction,
  toggleFocus,
} from "../focus";
import { NOW, draw, standIn, working } from "./draw-stand-in";
import type { Node } from "./draw-stand-in";

// SPEC-010 R15.5 to R15.7: the Directory dialog and the Model dialog in the band above the
// prompt, their keys and their actions. The rows are the rows that the mod returns with the
// stand-in for the mods API (Testing Strategy, seam 2): the tree of the dialog at the
// `AbovePrompt` site, and the rows of the `StatusLine` site under it. An action is plain data; the
// stand-in of the focus reference records its call. No test opens Finder or Cursor, writes the
// clipboard, or changes the model, the effort level or fast mode of a session (R15.11).

/** The folder that holds the directory of a session: a state of the reference has the name only. */
const ROOT = "/work";

/**
 * A session as the runs of the focus reference have it: a git repo with no remote, Opus 5.5 with
 * no effort level from a source, the `fast` row, an empty context of 1M tokens and no login.
 */
function session(directory: string, branch: string, change: Partial<DrawCalls> = {}): DrawCalls {
  const project = `${ROOT}/${directory}`;
  return standIn({
    cwd: () => Promise.resolve(project),
    model: () => Promise.resolve("claude-opus-5-5"),
    modelLabel: () => Promise.resolve("Opus 5.5"),
    savedSettings: () => Promise.resolve({}),
    usage: () => Promise.resolve({ context: { tokens: 0, window: 1_000_000 }, rateLimits: [] }),
    detect: () =>
      Promise.resolve({ ...working, root: project, mainRoot: project, branch, remote: null }),
    kind: (file) => Promise.resolve(file === `${project}/.git` ? "dir" : undefined),
    ...change,
  });
}

/** The session of a run of the reference: its directory, and the calls that differ from `main`. */
type RunSession = {
  readonly directory: string;
  readonly branch: string;
  readonly calls?: Partial<DrawCalls>;
};

/** A session whose `$.config.list()` has no `fast` row: the answer has no value. */
const NO_FAST_ROW: { readonly value?: boolean } = {};

/** The session of each run of the reference. */
const RUNS = {
  main: { directory: "proj", branch: "feat/statusline-focus" },
  longname: { directory: "a-directory-with-a-long-name", branch: "main" },
  // `$.config.list()` has no `fast` row.
  nofast: {
    directory: "proj",
    branch: "feat/statusline-focus",
    calls: { fastMode: () => Promise.resolve(NO_FAST_ROW.value) },
  },
  // The session model is Haiku 5.5.
  haiku: {
    directory: "proj",
    branch: "feat/statusline-focus",
    calls: {
      model: () => Promise.resolve("claude-haiku-5-5"),
      modelLabel: () => Promise.resolve("Haiku 5.5"),
    },
  },
} as const satisfies Record<string, RunSession>;

type Run = keyof typeof RUNS;

/** What a test changes in the session of the run `main`. */
type Session = {
  readonly run?: Run;
  /** The calls of the draw that answer in another way than in the reference. */
  readonly calls?: Partial<DrawCalls>;
};

// The pill rows of the reference have no fixed cut, so the three cut switches are `off`
// (R15.11, agent's choice 35).
const REFERENCE_OPTIONS = {
  statusline: "on",
  statuslineDirectoryCut: "off",
  statuslineRepoCut: "off",
  statuslineRepoBranchCut: "off",
};

/**
 * The three sites at each screen of the reference: the props of `StatusLine`, `bodyColumns` and
 * `maxRows` of `AbovePrompt` while no hint row shows, and `bodyColumns` of the `Pane`. A state
 * does not hold them: they are from the run logs of the prototype (agent's choice 53). A pane has
 * no `maxRows`: the prototype gave its dialog 40 rows there. The pane docks beside the transcript
 * in fullscreen rendering, and it is inline above the prompt in the classic renderer.
 */
const SCREENS: Readonly<
  Record<string, { statusline: SiteProps; band: DialogSite; pane: DialogSite }>
> = {
  "full-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { place: "band", columns: 205, maxRows: 23 },
    pane: { place: "pane", columns: 89, maxRows: 40 },
  },
  "full-160x44": {
    statusline: { text: null, isManaged: false, columns: 156, maxRows: 5 },
    band: { place: "band", columns: 155, maxRows: 15 },
    pane: { place: "pane", columns: 71, maxRows: 40 },
  },
  "classic-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { place: "band", columns: 205, maxRows: 60 },
    pane: { place: "pane", columns: 206, maxRows: 40 },
  },
};

/**
 * A step at the prompt: the command of the focus, or a key as `ui.key` names it. Four steps are
 * for Claude Code, and the mod gets no key for them: `band-toggle` is Ctrl+X Ctrl+A as it acted
 * in the runs of the reference, `band-expand` is a band that the person expands again, `survey`
 * is a survey of Claude Code that takes the band, and `pane-close` is a click on the ✕ mark of
 * the pane.
 */
type Step =
  | "statusline-focus"
  | "band-toggle"
  | "band-expand"
  | "survey"
  | "pane-close"
  | "return"
  | "escape"
  | "up"
  | "down"
  | "left"
  | "right"
  | "space"
  | "c"
  | "f"
  | "g"
  | "Y"
  | "X";

/** The keys of the reference that `ui.key` names in another way. */
const KEY_NAMES: Readonly<Record<string, Step>> = { enter: "return", esc: "escape" };

/**
 * The steps of a state of the reference: each key from the start of its run. The first key is
 * the text `hello` in the prompt, before the focus. Ctrl+X S is the command of the focus (R15.1),
 * and Ctrl+X Ctrl+A is the key of Claude Code for the band (R15.5).
 */
function stepsOf(id: string): Step[] {
  const keys = loadFocusState(id).keys.slice(1);
  const steps: Step[] = [];
  for (let at = 0; at < keys.length; at += 1) {
    const key = keys[at] ?? "";
    if (key === "ctrl+x") {
      steps.push(keys[at + 1] === "ctrl+a" ? "band-toggle" : "statusline-focus");
      at += 1;
    } else {
      steps.push(KEY_NAMES[key] ?? (key as Step));
    }
  }
  return steps;
}

/** What the mod draws at the three sites, and each call that its actions made. */
type Drawn = {
  /** The rows of the dialog in the band, or `undefined` while the mod draws nothing there. */
  readonly band: (FocusCell | PictureCell)[][] | undefined;
  /** The rows of the dialog in the pane, or `undefined` while the mod draws nothing there. */
  readonly pane: (FocusCell | PictureCell)[][] | undefined;
  /** The rows of the statusline, each as wide as its site. */
  readonly statusline: FocusCell[][];
  readonly calls: readonly RecordedCall[];
  /** The rows that the mod draws in the band: 0 while it draws nothing there. */
  readonly bandRows: number;
  /** The props of the open dialog for `Dialog` of `mod/ui`, or `undefined` with no dialog. */
  readonly dialog: DialogProps | undefined;
  /** The mod took the key of the last step, so that it did not go on to the prompt. */
  readonly lastKeyTaken: boolean | undefined;
};

/** The cells of each row of the statusline tree, as the reference holds a cell. */
function statuslineRowsOf(tree: Node, columns: number): FocusCell[][] {
  return (tree.props.children as Node[]).map((row) => {
    const cells = (row.props.children as Node[]).flatMap((text) => {
      const { color, backgroundColor, children } = text.props;
      return [...(children as string)].map((char): FocusCell => ({
        char,
        ...(typeof color === "string" ? { fg: color } : {}),
        ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
      }));
    });
    // The screen has a blank cell where a row of the mod ends before the width of the site.
    return [...cells, ...Array.from({ length: columns - cells.length }, () => ({ char: " " }))];
  });
}

/**
 * The band above the prompt in a test: its site, and what the props of the site tell the mod at
 * each draw of the band (`isCollapsed` and `hasSurvey` of `AbovePrompt`).
 */
type Band = { readonly site: DialogSite; isCollapsed: boolean; hasSurvey: boolean };

/** The band of a screen of the reference at the start of a session: not collapsed, no survey. */
function bandAt(screen: string): Band {
  const { band } = SCREENS[screen] as (typeof SCREENS)[string];
  return { site: band, isCollapsed: false, hasSurvey: false };
}

/**
 * The steps of a person on a session that drew. Each action of a key runs as `api.ts` runs it:
 * with the calls of `recorder`, and the focus hears each action whose call worked. After each
 * step Claude Code draws the band again, so the mod hears of a collapse and of a survey as
 * `drawStatuslineBand` of `api.ts` does. It gives whether the mod took the last key, so that it
 * did not go on to the prompt.
 */
async function take(
  state: DrawState,
  steps: readonly Step[],
  recorder: ActionCalls,
  band: Band = bandAt("full-210x60"),
): Promise<boolean | undefined> {
  let lastKeyTaken: boolean | undefined;
  for (const step of steps) {
    if (step === "statusline-focus") {
      toggleFocus(state.focus);
      // The pane follows the focus state, as after the command in `api.ts`.
      const pane = paneAction(state.focus);
      if (pane !== undefined) {
        await runAction(recorder, pane);
      }
    } else if (step === "pane-close") {
      // Claude Code closes the pane and raises `ui.close` with the origin `person`.
      notePaneClosed(state.focus);
    } else if (step === "band-toggle") {
      // In the runs of the reference the key collapsed the band with the dialog (state 33), and
      // the same key did not expand the band, which then had no tree of the mod (state 36): the
      // mod got no `isCollapsed: false`, and the dialog of state 37 is in the pane. The step
      // does the same. `band-expand` is the case where the band expands.
      if (dialogTree(state.focus, band.site, uiElements) !== undefined) {
        band.isCollapsed = !band.isCollapsed;
      }
    } else if (step === "band-expand") {
      band.isCollapsed = false;
    } else if (step === "survey") {
      band.hasSurvey = true;
    } else {
      const { taken, actions = [] } = focusKey(state.focus, step);
      lastKeyTaken = taken;
      for (const action of actions) {
        if (await runAction(recorder, action)) {
          noteActionDone(state.focus, action);
        }
      }
    }
    noteBand(state.focus, band);
  }
  return lastKeyTaken;
}

/**
 * What the mod draws at a screen after the steps, from the first draw of a session. Each action
 * of a key runs with the stand-in of the focus reference, which records its call.
 */
async function drawnAfter(screen: string, steps: readonly Step[], change: Session = {}) {
  const { statusline, band, pane } = SCREENS[screen] as (typeof SCREENS)[string];
  const run: RunSession = RUNS[change.run ?? "main"];
  const { directory, branch } = run;
  const calls = session(directory, branch, { ...run.calls, ...change.calls });
  const recorder = focusStandIn({
    model: "opus",
    fastRow: true,
    directory: `${ROOT}/${directory}`,
  });
  const state = newDrawState();
  await draw(calls, REFERENCE_OPTIONS, statusline, state);
  const lastKeyTaken = await take(state, steps, recorder, bandAt(screen));
  const tree = dialogTree(state.focus, band, uiElements);
  const paneTree = dialogTree(state.focus, pane, uiElements);
  const { dialog, facts } = state.focus;
  const drawn: Drawn = {
    // Read only where a test compares it: the cells of the reference have no picture but the
    // corners of the panel, and the item at the cursor of a multi select is a picture.
    get band() {
      return tree === undefined ? undefined : dialogCellsOf(tree);
    },
    get pane() {
      return paneTree === undefined ? undefined : dialogCellsOf(paneTree);
    },
    statusline: statuslineRowsOf(
      await draw(calls, REFERENCE_OPTIONS, statusline, state),
      statusline.columns,
    ),
    calls: recorder.calls,
    bandRows: tree === undefined ? 0 : rowNodes(tree).length,
    dialog:
      dialog === undefined || facts === undefined ? undefined : dialogProps(dialog, facts, band),
    lastKeyTaken,
  };
  return drawn;
}

/** The color that Claude Code paints under the body of a docked pane in fullscreen rendering. */
const PANE_COLOR = "#262626";

/**
 * The rows of the dialog in the pane of a state of the reference. A row of a dialog ends with
 * one cell that has no colors. In a docked pane that cell shows the color of the pane, which
 * Claude Code paints: the background of that one cell is not compared.
 */
function referencePane(id: string): (FocusCell | PictureCell)[][] {
  return goldenDialogCells(id, "pane").map((row) =>
    row.map((cell, at) => {
      if (at < row.length - 1 || !("char" in cell) || cell.bg !== PANE_COLOR) {
        return cell;
      }
      const { bg: _paneColor, ...own } = cell;
      return own;
    }),
  );
}

/** The rows of the mod at the three sites in a state of the reference, as `drawnAfter` gives them. */
function reference(id: string): Pick<Drawn, "band" | "pane" | "statusline"> {
  const { blocks } = loadFocusState(id);
  const rows = blocks.find((block) => block.site === "statusline")?.rows ?? [];
  return {
    band: blocks.some((block) => block.site === "band") ? goldenDialogCells(id, "band") : undefined,
    pane: blocks.some((block) => block.site === "pane") ? referencePane(id) : undefined,
    // The cells of Claude Code at each side of the statusline are not compared.
    statusline: rows.map((row) => row.filter((cell) => cell !== null)),
  };
}

/** The text of the rows of the dialog in the band, with a space for each cell of a picture. */
function bandText(drawn: Drawn): string {
  return (drawn.band ?? [])
    .map((row) => row.map((cell) => ("char" in cell ? cell.char : " ")).join(""))
    .join("\n");
}

/** The text of the rows of the statusline. */
function statuslineText(drawn: Drawn): string {
  return drawn.statusline.map((row) => row.map((cell) => cell.char).join("")).join("\n");
}

/** The steps that open the Directory dialog: the focus starts on the directory pill. */
const OPEN: readonly Step[] = ["statusline-focus", "return"];

/** The steps of the reference up to its applied Directory dialog, with Open in Cursor chosen. */
const APPLIED: readonly Step[] = [...OPEN, "down", "down", "down", "up", "return"];

describe("the Directory dialog in the focus reference (R15.5, R15.6, R15.11, DEC-185)", () => {
  for (const screen of Object.keys(SCREENS)) {
    test(`at ${screen}: Enter on the directory pill opens the dialog in the band, and the hint row of the pill does not show`, async () => {
      const { band, statusline } = await drawnAfter(screen, OPEN);

      expect({ band, statusline }).toEqual(reference(`main-${screen}-23-directory-dialog`));
    });

    test(`at ${screen}: the description names the directory, also with a long name`, async () => {
      const { band, statusline } = await drawnAfter(screen, OPEN, { run: "longname" });

      expect({ band, statusline }).toEqual(
        reference(`longname-${screen}-04-directory-dialog-longname`),
      );
    });

    test(`at ${screen}: Down and Up move the chosen item, and Down stops at the last item`, async () => {
      // Each step is one more key, with the state of the reference that it gives.
      const steps: readonly (readonly [Step, string])[] = [
        ["down", "24-directory-down-cursor"],
        ["down", "25-directory-down-copy"],
        ["down", "26-directory-down-stays"],
        ["up", "27-directory-up-cursor"],
      ];
      const keys = [...OPEN];
      for (const [key, state] of steps) {
        keys.push(key);
        const { band, statusline } = await drawnAfter(screen, keys);

        expect({ state, band, statusline }).toEqual({
          state,
          ...reference(`main-${screen}-${state}`),
        });
      }
    });

    test(`at ${screen}: Enter applies the chosen item with no confirmation, closes the dialog and ends the focus`, async () => {
      const { band, statusline, calls } = await drawnAfter(screen, APPLIED);

      expect({ band, statusline }).toEqual(reference(`main-${screen}-28-directory-enter-applied`));
      expect(calls).toEqual([
        { call: "process.run", args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]] },
      ]);
    });

    test(`at ${screen}: the dialog opens again with its first item chosen, and Esc closes it with the focus on the directory pill`, async () => {
      const again = await drawnAfter(screen, [...APPLIED, ...OPEN]);
      const closed = await drawnAfter(screen, [...APPLIED, ...OPEN, "escape"]);

      expect({ band: again.band, statusline: again.statusline }).toEqual(
        reference(`main-${screen}-29-directory-dialog-again`),
      );
      // The hint row of the directory pill shows again, and Esc ran no action.
      expect({ band: closed.band, statusline: closed.statusline }).toEqual(
        reference(`main-${screen}-30-directory-esc-focus`),
      );
      expect(closed.calls).toEqual(again.calls);
    });
  }
});

/** The states of the Model dialog in the reference: the run, the state, and what it shows. */
const MODEL_STATES: readonly (readonly [run: Run, state: string, shows: string])[] = [
  [
    "main",
    "06-model-dialog",
    "Enter on the model pill opens the dialog with the focus on MODEL, and with Opus 5.5, medium and off chosen",
  ],
  ["main", "07-model-right-fable", "Right chooses the next model, Fable 5.2"],
  ["main", "08-model-right-wrap-haiku", "Right on the last model goes round to Haiku 5.5"],
  ["main", "09-model-down-effort", "Down moves the focus to EFFORT"],
  ["main", "10-effort-right-high", "Right chooses the next effort level, high"],
  ["main", "11-effort-right-max", "two more Rights choose max"],
  ["main", "12-effort-right-wrap-low", "Right on the last effort level goes round to low"],
  ["main", "13-effort-left-wrap-max", "Left on the first effort level goes round to max"],
  [
    "main",
    "14-down-skips-disabled-fast",
    "with Haiku 5.5 chosen FAST MODE is disabled, and Down stays on EFFORT",
  ],
  ["main", "15-up-model", "Up moves the focus to MODEL"],
  ["main", "16-model-left-wrap-fable", "Left on the first model goes round to Fable 5.2"],
  ["main", "17-model-left-opus", "Left chooses Opus 5.5, and FAST MODE is not disabled"],
  ["main", "18-down-down-fast", "two Downs move the focus to FAST MODE"],
  ["main", "19-fast-right-wrap-on", "Right on off goes round to on"],
  ["main", "20-fast-right-off", "Right chooses off"],
  ["nofast", "04-model-dialog", "with no fast row the dialog has no FAST MODE control"],
  ["nofast", "05-model-down", "Down moves the focus to EFFORT"],
  ["nofast", "06-model-down-2", "Down on the last control, EFFORT, stays there"],
  ["nofast", "07-close-all", "Esc closes the dialog, and a second Esc ends the focus"],
  [
    "haiku",
    "04-model-dialog",
    "with Haiku 5.5 as the session model, Haiku 5.5 is chosen and FAST MODE is disabled",
  ],
  ["haiku", "05-model-down", "Down moves the focus to EFFORT"],
  ["haiku", "06-model-down-2", "Down skips the disabled FAST MODE and stays on EFFORT"],
  ["haiku", "07-close-all", "Esc closes the dialog, and a second Esc ends the focus"],
];

describe("the Model dialog in the focus reference (R15.5, R15.7, R15.11, DEC-185)", () => {
  for (const screen of Object.keys(SCREENS)) {
    for (const [run, state, shows] of MODEL_STATES) {
      test(`at ${screen}, ${run} ${state}: ${shows}`, async () => {
        const id = `${run}-${screen}-${state}`;
        const { band, statusline } = await drawnAfter(screen, stepsOf(id), { run });

        expect({ band, statusline }).toEqual(reference(id));
      });
    }

    test(`at ${screen}, main 21-model-enter-applied and 22-prompt-takes-key: Enter applies the dialog with no confirmation, closes it and ends the focus, and the next key goes on to the prompt`, async () => {
      const applied = await drawnAfter(screen, stepsOf(`main-${screen}-21-model-enter-applied`));
      const next = await drawnAfter(screen, stepsOf(`main-${screen}-22-prompt-takes-key`));

      expect({ band: applied.band, statusline: applied.statusline }).toEqual(
        reference(`main-${screen}-21-model-enter-applied`),
      );
      // Before the dialog, the run has `c` on the directory pill and `f` on the model pill. In
      // the dialog only the effort level differs from the level of the session: medium to max.
      expect(applied.calls).toEqual([
        { call: "ui.copy", args: [{ text: "/work/proj" }] },
        { call: "config.set", args: [{ key: "fast", value: true }] },
        { call: "command.run", args: [{ command: "effort", args: "max" }] },
      ]);
      expect({
        band: next.band,
        statusline: next.statusline,
        taken: next.lastKeyTaken,
        calls: next.calls,
      }).toEqual({
        ...reference(`main-${screen}-22-prompt-takes-key`),
        taken: false,
        calls: applied.calls,
      });
    });

    test(`at ${screen}, main 32-model-dialog-for-collapse: the dialog opens again with max chosen, the effort level that it set, while the model pill shows the level of its own sources`, async () => {
      const id = `main-${screen}-32-model-dialog-for-collapse`;
      const { band, statusline, calls } = await drawnAfter(screen, stepsOf(id));

      expect({ band, statusline }).toEqual(reference(id));
      // The calls of the run up to this state. The open dialog made no call.
      expect(calls).toEqual([
        { call: "ui.copy", args: [{ text: "/work/proj" }] },
        { call: "config.set", args: [{ key: "fast", value: true }] },
        { call: "command.run", args: [{ command: "effort", args: "max" }] },
        { call: "process.run", args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]] },
      ]);
    });
  }
});

/** The steps that open the Model dialog: Right moves the focus to the model pill. */
const OPEN_MODEL: readonly Step[] = ["statusline-focus", "right", "return"];

/** The segment controls of a dialog, top to bottom, as `SegmentControl` of `mod/ui` gets them. */
function segmentControls(dialog: DialogProps | undefined): DialogSegmentControl[] {
  return (dialog?.children ?? [])
    .flatMap((child) => (child.type === "sideBySide" ? child.children : [child]))
    .filter((child) => child.type === "segmentControl");
}

/** The chosen value of each segment control of a dialog, by the name of the control. */
function chosenValues(dialog: DialogProps | undefined): Record<string, string | undefined> {
  return Object.fromEntries(
    segmentControls(dialog).map((control) => [control.label, control.values[control.chosen]]),
  );
}

/**
 * The states of the reference from the collapse of the band on, in the run `main`: the state, and
 * what it shows. The names of the states 36 and 37 say that the band is expanded again. The
 * captures show another thing: Ctrl+X Ctrl+A did not expand the band, which had no dialog, and
 * the dialog of state 37 is in the pane at each of the three screens.
 */
const COLLAPSE_STATES: readonly (readonly [state: string, shows: string])[] = [
  [
    "33-band-collapsed",
    "a collapse of the band closes the dialog as Esc does, so the model pill has the focus and its hint row shows",
  ],
  ["34-pane-fallback", "while the band stays collapsed, Enter opens the Model dialog in the pane"],
  ["35-pane-esc", "Esc closes the dialog in the pane, and the focus stays on the model pill"],
  ["36-band-expanded", "Ctrl+X Ctrl+A on a band with no dialog changes no row of the mod"],
  ["37-band-dialog-again", "Enter opens the Model dialog again, in the pane"],
  ["38-close-all", "Esc closes the dialog, and a second Esc ends the focus"],
  ["39-prompt-takes-key-2", "the next key goes on to the prompt"],
];

/** The pane of a dialog, as `$.ui.open` and `$.ui.close` get it (R15.5). */
const PANE_ID = "brain-statusline-dialog";

describe("the collapse of the band and the pane in the focus reference (R15.5, R15.11, DEC-183)", () => {
  for (const screen of Object.keys(SCREENS)) {
    for (const [state, shows] of COLLAPSE_STATES) {
      test(`at ${screen}, main ${state}: ${shows}`, async () => {
        const id = `main-${screen}-${state}`;
        const golden = reference(id);
        const { band, pane, statusline } = await drawnAfter(screen, stepsOf(id));

        // The inline pane of the classic renderer shows the first 24 rows of the dialog. The
        // rows that Claude Code did not draw are not compared.
        const shown = pane?.slice(0, golden.pane?.length);
        expect({ band, pane: shown, statusline }).toEqual(golden);
      });
    }
  }

  test("Enter opens the pane with $.ui.open (focus, closeOnEscape, holdToasts, rows: 24), Esc closes it, and the next key goes on to the prompt", async () => {
    const open = await drawnAfter("full-210x60", stepsOf("main-full-210x60-34-pane-fallback"));
    const closed = await drawnAfter("full-210x60", stepsOf("main-full-210x60-35-pane-esc"));
    const last = await drawnAfter("full-210x60", stepsOf("main-full-210x60-39-prompt-takes-key-2"));

    // The calls of the run before the collapse. The collapse made no call.
    const before: readonly RecordedCall[] = [
      { call: "ui.copy", args: [{ text: "/work/proj" }] },
      { call: "config.set", args: [{ key: "fast", value: true }] },
      { call: "command.run", args: [{ command: "effort", args: "max" }] },
      { call: "process.run", args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]] },
    ];
    const openPane: RecordedCall = {
      call: "ui.open",
      args: [
        {
          id: PANE_ID,
          title: "Model",
          rows: 24,
          focus: true,
          closeOnEscape: true,
          holdToasts: true,
        },
      ],
    };
    const closePane: RecordedCall = { call: "ui.close", args: [{ id: PANE_ID }] };
    expect(open.calls).toEqual([...before, openPane]);
    expect(closed.calls).toEqual([...before, openPane, closePane]);
    // The states 37 and 38 open and close the pane one more time.
    expect({ calls: last.calls, taken: last.lastKeyTaken }).toEqual({
      calls: [...before, openPane, closePane, openPane, closePane],
      taken: false,
    });
  });

  test("when the person expands the band again, Enter opens the dialog in the band again", async () => {
    // No state of the reference has this case: its band stays collapsed. Run h82 of RES-303
    // (version 4.18) has it.
    const { band, pane, calls } = await drawnAfter("full-210x60", [
      ...OPEN_MODEL,
      "band-toggle",
      "band-expand",
      "return",
    ]);

    // The Model dialog as it opens in the band, and no call for a pane.
    expect({ band, pane, calls }).toEqual({
      band: reference("main-full-210x60-06-model-dialog").band,
      pane: undefined,
      calls: [],
    });
  });

  test("a survey that holds the band acts as a collapse: the dialog closes as Esc does, and Enter opens the dialog in the pane (agent's choice 62)", async () => {
    const survey = await drawnAfter("full-210x60", [...OPEN_MODEL, "survey"]);
    const again = await drawnAfter("full-210x60", [...OPEN_MODEL, "survey", "return"]);

    // The rows of the collapse: no dialog in the band, and the hint row of the model pill.
    expect({ band: survey.band, pane: survey.pane, statusline: survey.statusline }).toEqual(
      reference("main-full-210x60-33-band-collapsed"),
    );
    expect({ band: again.band, paneRows: again.pane?.length, calls: again.calls }).toEqual({
      band: undefined,
      paneRows: 26,
      calls: [{ call: "ui.open", args: [expect.objectContaining({ id: PANE_ID })] }],
    });
  });
});

describe("a dialog in the pane when it closes in another way than with a key (R15.1, R15.5)", () => {
  /** The steps that open the Model dialog in the pane: the band collapses first. */
  const OPEN_IN_PANE: readonly Step[] = [...OPEN_MODEL, "band-toggle", "return"];
  const openPane: RecordedCall = {
    call: "ui.open",
    args: [expect.objectContaining({ id: PANE_ID })],
  };

  test("the command of the focus closes the dialog, and the mod closes the pane", async () => {
    const { pane, statusline, calls } = await drawnAfter("full-210x60", [
      ...OPEN_IN_PANE,
      "statusline-focus",
    ]);

    // A pane that stays open with no dialog is a frame with no content.
    expect({ pane, statusline }).toEqual(reference("main-full-210x60-31-focus-esc-idle"));
    expect(calls).toEqual([openPane, { call: "ui.close", args: [{ id: PANE_ID }] }]);
  });

  test("the ✕ mark of the pane closes the dialog as Esc does: the model pill has the focus, and the mod makes no close call", async () => {
    const { pane, statusline, calls } = await drawnAfter("full-210x60", [
      ...OPEN_IN_PANE,
      "pane-close",
    ]);

    // Without this rule the dialog stays open with no site that shows it, and takes each key.
    expect({ pane, statusline }).toEqual(reference("main-full-210x60-35-pane-esc"));
    expect(calls).toEqual([openPane]);
  });
});

describe("the values that the Model dialog opens with (R15.7)", () => {
  test("the model, the effort level and fast mode of the session are chosen", async () => {
    const { dialog } = await drawnAfter("full-210x60", OPEN_MODEL, {
      calls: {
        model: () => Promise.resolve("claude-sonnet-5-5"),
        // The saved effort level of the model: the source of the model pill before a turn (R2.3).
        savedSettings: () => Promise.resolve({ "claude-sonnet-5-5": { effortLevel: "xhigh" } }),
        fastMode: () => Promise.resolve(true),
      },
    });

    expect(chosenValues(dialog)).toEqual({
      Model: "Sonnet 5.5",
      Effort: "xhigh",
      "Fast mode": "on",
    });
  });

  test("a session model that is none of the four opens with Opus 5.5 chosen", async () => {
    const { dialog } = await drawnAfter("full-210x60", OPEN_MODEL, {
      calls: { model: () => Promise.resolve("claude-3-instant") },
    });

    expect(chosenValues(dialog)).toMatchObject({ Model: "Opus 5.5" });
  });
});

describe('the calls of the Model dialog (R15.7, DEC-189; RES-303, "The calls each action makes")', () => {
  /** The calls that Enter records after the keys in the Model dialog of the run `main`. */
  async function callsAfter(keys: readonly Step[], change: Session = {}) {
    const { calls } = await drawnAfter("full-210x60", [...OPEN_MODEL, ...keys, "return"], change);
    return calls;
  }

  const MODEL_FABLE: RecordedCall = {
    call: "config.set",
    args: [{ key: "model", value: "fable" }],
  };
  const EFFORT_HIGH: RecordedCall = {
    call: "command.run",
    args: [{ command: "effort", args: "high" }],
  };
  const FAST_ON: RecordedCall = { call: "config.set", args: [{ key: "fast", value: true }] };

  test("Enter records the calls in the order model, effort level, fast mode", async () => {
    // Fast mode off to on, then medium to high, then Opus 5.5 to Fable 5.2.
    const keys: Step[] = ["down", "down", "right", "up", "right", "up", "right"];

    expect(await callsAfter(keys)).toEqual([MODEL_FABLE, EFFORT_HIGH, FAST_ON]);
  });

  test("Enter records a call only for a value that differs from the value of the session", async () => {
    expect(await callsAfter([])).toEqual([]);
    // A value that goes away and comes back is the value of the session again.
    expect(await callsAfter(["right", "left", "down", "right", "left"])).toEqual([]);
    expect(await callsAfter(["right"])).toEqual([MODEL_FABLE]);
    expect(await callsAfter(["down", "right"])).toEqual([EFFORT_HIGH]);
    expect(await callsAfter(["down", "down", "right"])).toEqual([FAST_ON]);
    // In a session with fast mode on, the value off is the changed one.
    const fastOn: Session = { calls: { fastMode: () => Promise.resolve(true) } };
    expect(await callsAfter(["down", "down", "left"], fastOn)).toEqual([
      { call: "config.set", args: [{ key: "fast", value: false }] },
    ]);
  });

  test("no fast mode call goes while Haiku 5.5 is chosen", async () => {
    // Fast mode off to on, then Opus 5.5 to Haiku 5.5: Right goes round past Fable 5.2.
    const keys: Step[] = ["down", "down", "right", "up", "up", "right", "right"];

    expect(await callsAfter(keys)).toEqual([
      { call: "config.set", args: [{ key: "model", value: "haiku" }] },
    ]);
  });
});

describe("the effort level that the Model dialog set (R15.7, R2.3)", () => {
  // The model pill learns a new effort level only at the next `turn.step`. Until then the dialog
  // opens with the level that its own effort call set: with the old level chosen, Enter makes no
  // call for it, and the person cannot set the old level again.
  const { statusline, band } = SCREENS["full-210x60"] as (typeof SCREENS)[string];
  // In the Model dialog: EFFORT from medium to max, then Enter.
  const SET_MAX: readonly Step[] = [...OPEN_MODEL, "down", "right", "right", "right", "return"];

  /** A session after its first draw, and the recorder of its action calls. */
  async function firstDraw() {
    const calls = session(RUNS.main.directory, RUNS.main.branch);
    const state = newDrawState();
    await draw(calls, REFERENCE_OPTIONS, statusline, state);
    return { calls, state };
  }

  /** The value of EFFORT that the Model dialog opens with now. */
  async function effortAtOpen(state: DrawState, recorder: ActionCalls) {
    await take(state, OPEN_MODEL, recorder);
    const { dialog, facts } = state.focus;
    const props =
      dialog === undefined || facts === undefined ? undefined : dialogProps(dialog, facts, band);
    await take(state, ["escape", "escape"], recorder);
    return chosenValues(props).Effort;
  }

  test("the dialog opens with that level until the next turn.step, which gives the level of the session", async () => {
    const { calls, state } = await firstDraw();
    const recorder = focusStandIn({ model: "opus", fastRow: true, directory: "/work/proj" });

    await take(state, SET_MAX, recorder);
    const afterTheCall = await effortAtOpen(state, recorder);
    // A draw between two keys keeps the level.
    await draw(calls, REFERENCE_OPTIONS, statusline, state);
    const afterADraw = await effortAtOpen(state, recorder);
    // The person typed `/effort low`, and the next turn started.
    noteTurnStep(state, { effort: "low" });
    await draw(calls, REFERENCE_OPTIONS, statusline, state);
    const afterTheStep = await effortAtOpen(state, recorder);

    expect({ afterTheCall, afterADraw, afterTheStep }).toEqual({
      afterTheCall: "max",
      afterADraw: "max",
      afterTheStep: "low",
    });
  });

  test("an effort call that failed sets no level: the dialog opens with the level of the session", async () => {
    const { state } = await firstDraw();
    const recorder: ActionCalls = {
      ...focusStandIn({ model: "opus", fastRow: true, directory: "/work/proj" }),
      runEffortCommand: () => Promise.reject(new Error("no command effort")),
    };

    await take(state, SET_MAX, recorder);

    expect(await effortAtOpen(state, recorder)).toBe("medium");
  });
});

describe("the Model dialog while the account cannot run fast mode (R15.7, DEC-190)", () => {
  // An account with a login whose usage credits are all used.
  const NO_CREDITS_LEFT: Session = {
    calls: {
      hasLogin: () => Promise.resolve(true),
      accountData: () =>
        Promise.resolve({ usage: {}, credits: { answeredAt: NOW, figures: { leftUsd: 0 } } }),
    },
  };

  test("FAST MODE is disabled, and Down from EFFORT stays on EFFORT", async () => {
    const usable = await drawnAfter("full-210x60", [...OPEN_MODEL, "down", "down"]);
    const notUsable = await drawnAfter(
      "full-210x60",
      [...OPEN_MODEL, "down", "down"],
      NO_CREDITS_LEFT,
    );
    const focusOf = (drawn: Drawn) =>
      segmentControls(drawn.dialog).map(({ label, focused, disabled }) => ({
        label,
        focused,
        disabled,
      }));

    expect(focusOf(usable)).toEqual([
      { label: "Model", focused: false, disabled: false },
      { label: "Effort", focused: false, disabled: false },
      { label: "Fast mode", focused: true, disabled: false },
    ]);
    expect(focusOf(notUsable)).toEqual([
      { label: "Model", focused: false, disabled: false },
      { label: "Effort", focused: true, disabled: false },
      { label: "Fast mode", focused: false, disabled: true },
    ]);
  });

  test("no fast mode call goes, also for a value that differs from the value of the session", () => {
    // The account data can change while the dialog is open with the value on chosen.
    const dialog = {
      kind: "model",
      pill: "model",
      focused: "fastMode",
      chosen: { model: 2, effort: 1, fastMode: 0 },
    } as const;
    const facts = {
      directory: "/work/proj",
      directoryNameIsLong: false,
      directoryCutOn: false,
      fastRow: false,
      modelId: "claude-opus-5-5",
      effort: "medium",
      testDialog: false,
    };

    expect(dialogKey(dialog, "return", { ...facts, accountCanRunFastMode: true })).toEqual({
      closed: "applied",
      actions: [{ call: "config.set", key: "fast", value: true }],
    });
    expect(dialogKey(dialog, "return", { ...facts, accountCanRunFastMode: false })).toEqual({
      closed: "applied",
      actions: [],
    });
  });
});

describe("an open dialog when the focus ends in another way (R15.1, R15.5)", () => {
  // A dialog that stays in the band with no focus is a panel that no key can close.
  test("the command of the focus closes the dialog and ends the focus", async () => {
    const { band, statusline } = await drawnAfter("full-210x60", [...OPEN, "statusline-focus"]);

    expect({ band, statusline }).toEqual(reference("main-full-210x60-31-focus-esc-idle"));
  });

  test("a draw that gives next(e) closes the dialog, also for the draws after it", async () => {
    const { statusline, band } = SCREENS["full-210x60"] as (typeof SCREENS)[string];
    const calls = session(RUNS.main.directory, RUNS.main.branch);
    const state = newDrawState();
    await draw(calls, REFERENCE_OPTIONS, statusline, state);
    toggleFocus(state.focus);
    focusKey(state.focus, "return");
    const open = dialogTree(state.focus, band, uiElements);

    // A `statusLine` command that prints nothing gives the text "": a gate of R1.2 fails.
    await draw(calls, REFERENCE_OPTIONS, { ...statusline, text: "" }, state);
    await draw(calls, REFERENCE_OPTIONS, statusline, state);

    expect(open).toBeDefined();
    expect(dialogTree(state.focus, band, uiElements)).toBeUndefined();
  });
});

describe("the Directory dialog on Linux (R15.6, agent's choice 32)", () => {
  /** A session on a stand-in Linux platform, as `$.session.info()` names it. */
  const LINUX: Session = { calls: { platform: () => Promise.resolve("linux") } };

  test("each item records the Linux call: xdg-open, cursor and the copy of the path", async () => {
    const fileManager = await drawnAfter("full-210x60", [...OPEN, "return"], LINUX);
    const cursor = await drawnAfter("full-210x60", [...OPEN, "down", "return"], LINUX);
    const copy = await drawnAfter("full-210x60", [...OPEN, "down", "down", "return"], LINUX);

    expect(fileManager.calls).toEqual([
      { call: "process.run", args: [["xdg-open", "/work/proj"]] },
    ]);
    expect(cursor.calls).toEqual([{ call: "process.run", args: [["cursor", "/work/proj"]] }]);
    expect(copy.calls).toEqual([{ call: "ui.copy", args: [{ text: "/work/proj" }] }]);
  });

  test("the first item names the file manager, not Finder", async () => {
    const text = bandText(await drawnAfter("full-210x60", OPEN, LINUX));

    expect(text).toContain(" Open in file manager ");
    expect(text).toContain(" Shows the directory in the file manager. ");
    expect(text).not.toContain("Finder");
  });
});

describe("the description of the Directory dialog (R15.6)", () => {
  test("names the directory with no character that acts on the terminal", () => {
    // A directory name can hold an escape sequence: this one clears the screen.
    const facts = {
      directory: "/work/pro\u{1B}[2Jj",
      directoryNameIsLong: false,
      directoryCutOn: true,
      accountCanRunFastMode: true,
      testDialog: false,
    };
    const dialog = { kind: "directory", pill: "directory", chosen: 0 } as const;

    expect(dialogProps(dialog, facts, { columns: 205, maxRows: 23 }).description).toBe(
      "The directory pro[2Jj of this session: open it or copy its path.",
    );
  });
});

describe('the actions of the Directory dialog (R15.6; RES-303, "The calls each action makes")', () => {
  test("Enter records the call of the chosen item: Open in Finder, Open in Cursor and Copy path", async () => {
    const finder = await drawnAfter("full-210x60", [...OPEN, "return"]);
    const cursor = await drawnAfter("full-210x60", [...OPEN, "down", "return"]);
    const copy = await drawnAfter("full-210x60", [...OPEN, "down", "down", "return"]);

    expect(finder.calls).toEqual([
      { call: "process.run", args: [["/usr/bin/open", "/work/proj"]] },
    ]);
    expect(cursor.calls).toEqual([
      { call: "process.run", args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]] },
    ]);
    expect(copy.calls).toEqual([{ call: "ui.copy", args: [{ text: "/work/proj" }] }]);
  });
});

describe("the test dialog of the multi select (R15.8, agent's choice 44)", () => {
  /** A session of Claude Code that started with `BRAIN_STATUSLINE_TEST_DIALOG=1`. */
  const TEST_DIALOG: Session = { calls: { testDialogVariable: () => Promise.resolve("1") } };

  // The hint of the key `g` with its word "test" (RES-303, "Hints"): the key letter U+2C47
  // between the two ends of its outline, a blank cell, and the small letters of the word.
  const G_HINT = "\u{16D4}\u{2C47}\u{16D5}\u{2800}\u{101274}\u{101265}\u{101273}\u{101274}";

  /** The multi select of the test dialog after the keys, as `Select` of `mod/ui` gets it. */
  async function selectAfter(...keys: readonly Step[]): Promise<unknown> {
    const steps: readonly Step[] = ["statusline-focus", "g", ...keys];
    const { dialog } = await drawnAfter("full-210x60", steps, TEST_DIALOG);
    return dialog?.children[0];
  }

  test("with the variable, the hint g shows on the focused directory pill, and g opens the dialog with the three items of the Directory dialog", async () => {
    const focused = await drawnAfter("full-210x60", ["statusline-focus"], TEST_DIALOG);
    const open = await drawnAfter("full-210x60", ["statusline-focus", "g"], TEST_DIALOG);

    expect(statuslineText(focused)).toContain(G_HINT);
    expect(open.lastKeyTaken).toBe(true);
    // The band draws the dialog: the panel 2 rows, the plain title 1, the description 1, the
    // three items 12, the hint row 1, and the two blank rows.
    expect(open.bandRows).toBe(19);
    // While the dialog is open, the hint row of the pill does not show.
    expect(statuslineText(open)).not.toContain(G_HINT);
    expect(open.dialog).toEqual({
      title: "Test: multi select",
      description: "A test of the multi select: Enter runs no action.",
      hints: ["move", "select", "apply", "close"],
      columns: 205,
      maxRows: 23,
      children: [
        {
          type: "select",
          form: "multi",
          // As the multi select of prototype version 4.21 opened: a chosen item with the cursor,
          // an item that is not chosen, and a chosen item.
          chosen: [0, 2],
          cursor: 0,
          items: [
            { title: "Open in Finder", description: "Shows the directory in a new Finder window." },
            { title: "Open in Cursor", description: "Opens the directory as a project in Cursor." },
            {
              title: "Copy path",
              description: "Puts the full path of the directory on the clipboard.",
            },
          ],
        },
      ],
    });
  });

  test("Down and Up move the cursor and stop at the ends, and Space turns the choice of the item at the cursor on or off", async () => {
    expect(await selectAfter("down")).toMatchObject({ chosen: [0, 2], cursor: 1 });
    expect(await selectAfter("down", "down", "down")).toMatchObject({ cursor: 2 });
    expect(await selectAfter("down", "up", "up")).toMatchObject({ cursor: 0 });
    expect(await selectAfter("space")).toMatchObject({ chosen: [2], cursor: 0 });
    expect(await selectAfter("down", "space")).toMatchObject({ chosen: [0, 1, 2], cursor: 1 });
  });

  test("Enter closes the dialog, ends the focus and runs no action; Esc gives the directory pill the focus again", async () => {
    const applied = await drawnAfter(
      "full-210x60",
      ["statusline-focus", "g", "down", "space", "return"],
      TEST_DIALOG,
    );
    const closed = await drawnAfter(
      "full-210x60",
      ["statusline-focus", "g", "escape"],
      TEST_DIALOG,
    );

    expect({ dialog: applied.dialog, calls: applied.calls }).toEqual({
      dialog: undefined,
      calls: [],
    });
    expect(statuslineText(applied)).not.toContain(G_HINT);
    expect(closed.dialog).toBeUndefined();
    expect(statuslineText(closed)).toContain(G_HINT);
  });

  test("without the variable there is no g key and no g hint", async () => {
    const focused = await drawnAfter("full-210x60", ["statusline-focus"]);
    const afterG = await drawnAfter("full-210x60", ["statusline-focus", "g"]);

    expect(statuslineText(focused)).not.toContain(G_HINT);
    // `g` is a key as each other: it ends the focus and goes on to the prompt.
    expect({ taken: afterG.lastKeyTaken, dialog: afterG.dialog }).toEqual({
      taken: false,
      dialog: undefined,
    });
  });
});
