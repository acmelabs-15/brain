// The sessions, the screens and the steps of the focus reference (SPEC-010 R15.11, DEC-185), for
// the tests at seam 2 (Testing Strategy): the replay of the golden states in
// `focus-golden.test.ts`, and the tests of the dialogs in `dialogs.test.ts`. A session draws with
// the stand-in for the mods API, and the stand-in of the focus reference records each call of an
// action. This file is a helper, not a test file.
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
import type { PictureCell, Node as UiNode } from "../../ui/__tests__/stand-in";
import type { DialogProps } from "../../ui/dialog";
import type { ActionCalls } from "../actions";
import { DIALOG_PANE, dialogProps, dialogTree } from "../dialogs";
import type { DialogSite } from "../dialogs";
import { newDrawState } from "../draw";
import type { DrawCalls, DrawState, SiteProps } from "../draw";
import { drawBand, paneClosed, runFocusCommand, takeKey } from "../focus-hooks";
import { draw, standIn, working } from "./draw-stand-in";
import type { Node } from "./draw-stand-in";

/** The folder that holds the directory of a session: a state of the reference has the name only. */
export const ROOT = "/work";

/**
 * A session as the runs of the focus reference have it: a git repo with no remote, Opus 5.5 with
 * no effort level from a source, the `fast` row, an empty context of 1M tokens and no login.
 */
export function session(
  directory: string,
  branch: string,
  change: Partial<DrawCalls> = {},
): DrawCalls {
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
export const RUNS = {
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

export type Run = keyof typeof RUNS;

/** What a test changes in the session of the run `main`. */
export type Session = {
  readonly run?: Run;
  /** The calls of the draw that answer in another way than in the reference. */
  readonly calls?: Partial<DrawCalls>;
};

// The pill rows of the reference have no fixed cut, so the three cut switches are `off`
// (R15.11, agent's choice 35).
export const REFERENCE_OPTIONS = {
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
export const SCREENS: Readonly<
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
export type Step =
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
export function stepsOf(id: string): Step[] {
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
export type Drawn = {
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
  /** Each key that the mod did not take, in the order of the steps: it went on to the prompt. */
  readonly passedKeys: readonly Step[];
};

/** The cells of each row of the statusline tree, as the reference holds a cell. */
function statuslineRowsOf(tree: Node, columns: number): FocusCell[][] {
  return (tree.props.children as Node[]).map((row) => {
    const cells = (row.props.children as Node[]).flatMap((text) => {
      const { color, backgroundColor, dimColor, children } = text.props;
      return [...(children as string)].map((char): FocusCell => ({
        char,
        ...(typeof color === "string" ? { fg: color } : {}),
        ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
        ...(dimColor === true ? { dim: true } : {}),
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
 * A session has a site to draw again after a change of the focus. A test has none: `take` draws
 * the statusline again after each step.
 */
export function noRepaint(): void {
  // Nothing to draw again.
}

/**
 * A draw of the band of the terminal: the tree of the mod that shows in the band, or `undefined`
 * while nothing of the mod shows there. The draw tells the mod of a collapse and of a survey, as
 * the `AbovePrompt` hook does (`drawBand`).
 * A collapsed band shows nothing of the mod: Claude Code does not put the tree of the hook on
 * the screen then, so the tree is dropped here. While the focus is on, that tree is the one row
 * that lets the band expand (DEC-192). The row that shows, "plugin panel hidden", is a row of
 * Claude Code, and the reference holds no cell of Claude Code.
 */
function drawnBand(state: DrawState, band: Band): UiNode | undefined {
  const { columns, maxRows } = band.site;
  const { isCollapsed, hasSurvey } = band;
  const tree = drawBand(
    state.focus,
    noRepaint,
    { surface: "terminal", isCollapsed, hasSurvey, columns, maxRows },
    () => uiElements,
  );
  return isCollapsed ? undefined : tree;
}

/**
 * The steps of a person on a session that drew. Each step calls the function of `focus-hooks.ts`
 * that the hook of `api.ts` calls in a session, with the calls of `recorder`: `runFocusCommand`
 * for the command of the focus, `takeKey` for a key, and `paneClosed` for a close of the pane.
 * After each step Claude Code draws the band again (`drawBand`), so the mod hears of a collapse
 * and of a survey. Then `drawAgain` runs, for the draw of the statusline that follows a step in
 * a session. It gives which keys the mod took: a key that it did not take went on to the prompt.
 */
export async function take(
  state: DrawState,
  steps: readonly Step[],
  recorder: ActionCalls,
  band: Band = bandAt("full-210x60"),
  drawAgain: () => Promise<unknown> = () => Promise.resolve(),
): Promise<Pick<Drawn, "lastKeyTaken" | "passedKeys">> {
  let lastKeyTaken: boolean | undefined;
  const passedKeys: Step[] = [];
  for (const step of steps) {
    if (step === "statusline-focus") {
      await runFocusCommand(state.focus, recorder, noRepaint);
    } else if (step === "pane-close") {
      // Claude Code closes the pane and raises `ui.close` with the origin `person`.
      paneClosed(state.focus, noRepaint, { id: DIALOG_PANE, origin: { kind: "person" } });
    } else if (step === "band-toggle") {
      // In the runs of the reference the key collapsed the band with the dialog (state 33), and
      // the same key did not expand the band, which then had no tree of the prototype (state
      // 36): the mod got no `isCollapsed: false`, and the dialog of state 37 is in the pane. The
      // step does the same, so the replay keeps its band collapsed as the runs of the reference
      // do. In a session the mod gives a collapsed band one row while the focus is on, and the
      // key expands the band (DEC-192): `band-expand` is that case.
      if (dialogTree(state.focus, band.site, uiElements) !== undefined) {
        band.isCollapsed = !band.isCollapsed;
      }
    } else if (step === "band-expand") {
      band.isCollapsed = false;
    } else if (step === "survey") {
      band.hasSurvey = true;
    } else {
      const { taken, done } = takeKey(state.focus, recorder, noRepaint, step);
      lastKeyTaken = taken;
      if (!taken) {
        passedKeys.push(step);
      }
      // The next step of a test comes after each action of the key ended.
      await done;
    }
    drawnBand(state, band);
    await drawAgain();
  }
  return { lastKeyTaken, passedKeys };
}

/**
 * What the mod draws at a screen after the steps, from the first draw of a session. Each action
 * of a key runs with the stand-in of the focus reference, which records its call. The statusline
 * draws again after each step, as it does in a session.
 */
export async function drawnAfter(screen: string, steps: readonly Step[], change: Session = {}) {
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
  const bandNow = bandAt(screen);
  const taken = await take(state, steps, recorder, bandNow, () =>
    draw(calls, REFERENCE_OPTIONS, statusline, state),
  );
  const tree = drawnBand(state, bandNow);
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
    ...taken,
  };
  return drawn;
}

/** The rows of the mod at the three sites in a state of the reference, as `drawnAfter` gives them. */
export function reference(id: string): Pick<Drawn, "band" | "pane" | "statusline"> {
  const { blocks } = loadFocusState(id);
  const rows = blocks.find((block) => block.site === "statusline")?.rows ?? [];
  return {
    band: blocks.some((block) => block.site === "band") ? goldenDialogCells(id, "band") : undefined,
    pane: blocks.some((block) => block.site === "pane") ? goldenDialogCells(id, "pane") : undefined,
    // The cells of Claude Code at each side of the statusline are not compared.
    statusline: rows.map((row) => row.filter((cell) => cell !== null)),
  };
}
