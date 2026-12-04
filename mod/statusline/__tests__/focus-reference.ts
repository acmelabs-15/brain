// The sessions, the screens and the steps of the focus reference (SPEC-010 R15.11, DEC-185), for
// the tests at seam 2 (Testing Strategy): the replay of the golden states in
// `focus-golden.test.ts`, and the tests of the dialogs in `dialogs.test.ts`. A session draws with
// the stand-in for the mods API, and the stand-in of the focus reference records each call of an
// action. The two stand-ins are on one stand-in host, which holds the focus value with the rules
// of Claude Code (R16.13). This file is a helper, not a test file.
import { loadFocusState, loadReferenceState } from "../../../scripts/statusline/golden/focus-file";
import type { FocusCell } from "../../../scripts/statusline/golden/focus-file";
import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import type { FocusStandIn, RecordedCall } from "../../../scripts/statusline/golden/focus-stand-in";
import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import type { StandInHost, StandInSite } from "../../../scripts/statusline/golden/state-stand-in";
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
import type { DrawState, SiteProps } from "../draw";
import { focusStateOf } from "../focus";
import type { FocusState } from "../focus";
import {
  drawBand,
  drawPane,
  paneClosed,
  runFocusCommand,
  scrollBand,
  takeKey,
} from "../focus-hooks";
import type { AfterAction, KeyCalls } from "../focus-hooks";
import { readSession } from "../session-read";
import { draw, readValues, standIn, typicalFacts, working } from "./draw-stand-in";
import type { Node, StandIn, StandInCalls } from "./draw-stand-in";

/** The folder that holds the directory of a session: a state of the reference has the name only. */
export const ROOT = "/work";

/**
 * A session as the runs of the focus reference have it: a git repo with no remote, Opus 5.5 with
 * no effort level from a source, the `fast` row, an empty context of 1M tokens and no login.
 */
function session(
  directory: string,
  branch: string,
  change: Partial<StandInCalls>,
  host: StandInHost<unknown>,
): StandIn {
  const project = `${ROOT}/${directory}`;
  return standIn(
    {
      cwd: () => Promise.resolve(project),
      model: () => Promise.resolve("claude-opus-5-5"),
      modelLabel: () => Promise.resolve("Opus 5.5"),
      savedSettings: () => Promise.resolve({}),
      usage: () => Promise.resolve({ context: { tokens: 0, window: 1_000_000 }, rateLimits: [] }),
      detect: () =>
        Promise.resolve({ ...working, root: project, mainRoot: project, branch, remote: null }),
      kind: (file) => Promise.resolve(file === `${project}/.git` ? "dir" : undefined),
      ...change,
    },
    typicalFacts,
    host,
  );
}

/** The session of a run of the reference: its directory, and the calls that differ from `main`. */
type RunSession = {
  readonly directory: string;
  readonly branch: string;
  readonly calls?: Partial<StandInCalls>;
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
  readonly calls?: Partial<StandInCalls>;
  /** The calls of the actions that answer in another way than the recorder. */
  readonly actions?: Partial<ActionCalls>;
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
 * The band has the renderer of its screen, as `isFullscreen` of the viewport of its draw gives it
 * in a session (R15.11, DEC-209).
 */
export const SCREENS: Readonly<
  Record<string, { statusline: SiteProps; band: DialogSite; pane: DialogSite }>
> = {
  "full-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { place: "band", columns: 205, maxRows: 23, isFullscreen: true },
    pane: { place: "pane", columns: 89, maxRows: 40 },
  },
  "full-160x44": {
    statusline: { text: null, isManaged: false, columns: 156, maxRows: 5 },
    band: { place: "band", columns: 155, maxRows: 15, isFullscreen: true },
    pane: { place: "pane", columns: 71, maxRows: 40 },
  },
  "classic-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { place: "band", columns: 205, maxRows: 60, isFullscreen: false },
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
 * each draw of the band (`isCollapsed` and `hasSurvey` of `AbovePrompt`). A test changes the site
 * for a window of another height.
 */
type Band = { site: DialogSite; isCollapsed: boolean; hasSurvey: boolean };

/**
 * One session of a test: one copy of the mod on a stand-in host, at a screen of the reference.
 * The host holds the focus value. Each of the three sites draws with the function that its hook
 * of `api.ts` calls in a session.
 */
export type Mod = {
  /** The stand-in for Claude Code. Its memory is the memory of the copy of the mod that runs. */
  readonly host: StandInHost<DrawState>;
  /** The calls of the draws: of the statusline, of the writer, and the read of the focus value. */
  readonly calls: StandIn;
  /** The calls of the actions. It records each one. */
  readonly recorder: FocusStandIn;
  /** The calls of a hook that changes the focus and runs actions: `calls` with `recorder`. */
  readonly hooks: KeyCalls;
  /** The band of the terminal: a test changes what its site tells the mod. */
  readonly band: Band;
  /** The props of the `StatusLine` site at its next draw: a test changes them to close a gate. */
  statuslineProps: SiteProps;
  /**
   * What follows the actions of a key, as `api.ts` gives it in a session: `readSession` starts
   * the session read, which follows a `$.config.set` of the mod (SPEC-010 R16.1).
   */
  readonly after: AfterAction;
  readonly sites: {
    readonly statusline: StandInSite<Node>;
    /** `undefined` where the hook gives `next(e)`. */
    readonly band: StandInSite<UiNode | undefined>;
    /** `undefined` where the hook gives `next(e)`. Claude Code draws it only while it is open. */
    readonly pane: StandInSite<UiNode | undefined>;
  };
};

/**
 * A session of a run of the reference at a screen, before its first read and its first draw: the
 * band is not collapsed and has no survey, and no state value is there.
 */
export function newMod(screen = "full-210x60", change: Session = {}): Mod {
  const { statusline, band: bandSite, pane } = SCREENS[screen] as (typeof SCREENS)[string];
  const run: RunSession = RUNS[change.run ?? "main"];
  const host = standInHost({ memory: newDrawState });
  const calls = session(run.directory, run.branch, { ...run.calls, ...change.calls }, host);
  const recorder: FocusStandIn = {
    ...focusStandIn({ model: "opus", fastRow: true, directory: `${ROOT}/${run.directory}` }, host),
    ...change.actions,
  };
  const band: Band = { site: bandSite, isCollapsed: false, hasSurvey: false };
  const hooks = { ...calls, ...recorder };
  const mod: Mod = {
    host,
    calls,
    recorder,
    hooks,
    band,
    statuslineProps: statusline,
    after: {
      readSession: () => {
        void readSession(host.memory, calls, REFERENCE_OPTIONS);
      },
    },
    sites: {
      statusline: host.site(() => draw(calls, REFERENCE_OPTIONS, mod.statuslineProps, host.memory)),
      band: host.site(() => {
        const { columns, maxRows } = band.site;
        const { isCollapsed, hasSurvey } = band;
        // The stand-in for the viewport of the draw: the renderer of the screen (R16.13).
        const isFullscreen = band.site.isFullscreen === true;
        const size = { columns, maxRows, isFullscreen };
        const props = { surface: "terminal", isCollapsed, hasSurvey, ...size };
        return drawBand(host.memory, calls, props, () => uiElements);
      }),
      pane: host.site(() => drawPane(host.memory, hooks, pane, uiElements)),
    },
  };
  return mod;
}

/**
 * A session after its start: the session read and the gate read wrote their state values, as at
 * `session.start`, and the statusline drew one time, with the write that follows that draw.
 */
export async function startedMod(screen?: string, change?: Session): Promise<Mod> {
  const mod = newMod(screen, change);
  await readValues(mod.calls, mod.host.memory, REFERENCE_OPTIONS);
  await mod.sites.statusline.draw();
  await mod.host.settle();
  return mod;
}

/** The focus value that the host holds now, as a focus state. */
export async function focusNow(mod: Mod): Promise<FocusState> {
  const { value } = await mod.calls.readFocus();
  return focusStateOf(value);
}

/**
 * The tree of the mod that shows in the band of the terminal, from a draw of the band, or
 * `undefined` while nothing of the mod shows there. The draw tells the mod of a collapse and of
 * a survey, as the `AbovePrompt` hook does (`drawBand`).
 * A collapsed band shows nothing of the mod: Claude Code does not put the tree of the hook on
 * the screen then, so the tree is dropped here. While the focus is on, that tree is the one row
 * that lets the band expand (DEC-192). The row that shows, "plugin panel hidden", is a row of
 * Claude Code, and the reference holds no cell of Claude Code.
 */
async function drawnBand(mod: Mod): Promise<UiNode | undefined> {
  const tree = await mod.sites.band.draw();
  return mod.band.isCollapsed ? undefined : tree;
}

/**
 * The steps of a person on a session that drew. Each step calls the function of `focus-hooks.ts`
 * that the hook of `api.ts` calls in a session, with the calls of `hooks`: `runFocusCommand`
 * for the command of the focus, `takeKey` for a key, and `paneClosed` for a close of the pane.
 * After each step Claude Code draws the band and the statusline again, so the mod hears of a
 * collapse and of a survey. Then each write after a draw lands, and each site that read the
 * focus value draws again, until no write is left (`settle`). Then the timer of a move runs to
 * its end, tick by tick. It gives which keys the mod took: a key that it did not take went on to
 * the prompt.
 */
export async function take(
  mod: Mod,
  steps: readonly Step[],
): Promise<Pick<Drawn, "lastKeyTaken" | "passedKeys">> {
  const { host, hooks, band, after } = mod;
  let lastKeyTaken: boolean | undefined;
  const passedKeys: Step[] = [];
  for (const step of steps) {
    if (step === "statusline-focus") {
      await runFocusCommand(host.memory, hooks);
    } else if (step === "pane-close") {
      // Claude Code closes the pane and raises `ui.close` with the origin `person`.
      const close = { id: DIALOG_PANE, origin: { kind: "person" } };
      await paneClosed(host.memory, hooks, close);
    } else if (step === "band-toggle") {
      // In the runs of the reference the key collapsed the band with the dialog (state 33), and
      // the same key did not expand the band, which then had no tree of the prototype (state
      // 36): the mod got no `isCollapsed: false`, and the dialog of state 37 is in the pane. The
      // step does the same, so the replay keeps its band collapsed as the runs of the reference
      // do. In a session the mod gives a collapsed band one row while the focus is on, and the
      // key expands the band (DEC-192): `band-expand` is that case.
      if (dialogTree(await focusNow(mod), band.site, uiElements) !== undefined) {
        band.isCollapsed = !band.isCollapsed;
      }
    } else if (step === "band-expand") {
      band.isCollapsed = false;
    } else if (step === "survey") {
      band.hasSurvey = true;
    } else {
      const { taken, done } = await takeKey(host.memory, hooks, after, step);
      lastKeyTaken = taken;
      if (!taken) {
        passedKeys.push(step);
      }
      // The next step of a test comes after each action of the key ended.
      await done;
    }
    await mod.sites.band.draw();
    await mod.sites.statusline.draw();
    await host.settle();
    // A move of the body of a dialog gets to its end before the next step (R15.11): each tick of
    // its timer writes the focus value, and the sites draw again.
    while (await host.tick()) {
      await host.settle();
    }
  }
  return { lastKeyTaken, passedKeys };
}

/**
 * A wheel tick of a person over a site, as Claude Code raises `ui.scroll` for it: `by` is negative
 * toward the top. It calls the function of `focus-hooks.ts` that the hook of `api.ts` calls in a
 * session, and it gives true when the mod takes the event: the hook then does not pass it on.
 * Then each site that read the focus value draws again.
 */
export async function wheel(mod: Mod, by: number, component = "AbovePrompt"): Promise<boolean> {
  const taken = await scrollBand(mod.host.memory, mod.hooks, { component, by });
  await mod.host.settle();
  return taken;
}

/**
 * What the mod draws at a screen after the steps, from the first draw of a session. Each action
 * of a key runs with the stand-in of the focus reference, which records its call. The band and
 * the statusline draw again after each step, as they do in a session.
 */
export async function drawnAfter(screen: string, steps: readonly Step[], change: Session = {}) {
  const { statusline, band } = SCREENS[screen] as (typeof SCREENS)[string];
  const mod = await startedMod(screen, change);
  const taken = await take(mod, steps);
  const tree = await drawnBand(mod);
  const paneTree = await mod.sites.pane.draw();
  const { dialog, facts } = await focusNow(mod);
  const drawn: Drawn = {
    // Read only where a test compares it: the cells of the reference have no picture but the
    // corners of the panel, and the item at the cursor of a multi select is a picture.
    get band() {
      return tree === undefined ? undefined : dialogCellsOf(tree);
    },
    get pane() {
      return paneTree === undefined ? undefined : dialogCellsOf(paneTree);
    },
    statusline: statuslineRowsOf(await mod.sites.statusline.draw(), statusline.columns),
    calls: mod.recorder.calls,
    bandRows: tree === undefined ? 0 : rowNodes(tree).length,
    dialog:
      dialog === undefined || facts === undefined ? undefined : dialogProps(dialog, facts, band),
    ...taken,
  };
  return drawn;
}

/** The rows of the mod at the three sites in a state of the reference, as `drawnAfter` gives them. */
export function reference(id: string): Pick<Drawn, "band" | "pane" | "statusline"> {
  const { blocks } = loadReferenceState(id);
  const rows = blocks.find((block) => block.site === "statusline")?.rows ?? [];
  return {
    band: blocks.some((block) => block.site === "band") ? goldenDialogCells(id, "band") : undefined,
    pane: blocks.some((block) => block.site === "pane") ? goldenDialogCells(id, "pane") : undefined,
    // The cells of Claude Code at each side of the statusline are not compared.
    statusline: rows.map((row) => row.filter((cell) => cell !== null)),
  };
}
