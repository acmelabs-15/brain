import { describe, expect, test } from "bun:test";

import { loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type { FocusCell } from "../../../scripts/statusline/golden/focus-file";
import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import type { RecordedCall } from "../../../scripts/statusline/golden/focus-stand-in";
import {
  dialogCellsOf,
  goldenDialogCells,
  elements as uiElements,
} from "../../ui/__tests__/stand-in";
import type { PictureCell } from "../../ui/__tests__/stand-in";
import { runAction } from "../actions";
import { dialogProps, dialogTree } from "../dialogs";
import type { DialogSite } from "../dialogs";
import { newDrawState } from "../draw";
import type { DrawCalls, SiteProps } from "../draw";
import { focusKey, toggleFocus } from "../focus";
import { draw, standIn, working } from "./draw-stand-in";
import type { Node } from "./draw-stand-in";

// SPEC-010 R15.5 and R15.6: the Directory dialog in the band above the prompt, its keys and its
// actions. The rows are the rows that the mod returns with the stand-in for the mods API (Testing
// Strategy, seam 2): the tree of the dialog at the `AbovePrompt` site, and the rows of the
// `StatusLine` site under it. An action is plain data; the stand-in of the focus reference
// records its call, and no test opens Finder or Cursor or writes the clipboard (R15.11).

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

/** The session of each run of the reference that has the Directory dialog. */
const RUNS = {
  main: { directory: "proj", branch: "feat/statusline-focus" },
  longname: { directory: "a-directory-with-a-long-name", branch: "main" },
} as const;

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
 * The two sites at each screen of the reference: the props of `StatusLine`, and `bodyColumns` and
 * `maxRows` of `AbovePrompt` while no hint row shows. A state does not hold them: they are from
 * the run logs of the prototype (agent's choice 53).
 */
const SCREENS: Readonly<Record<string, { statusline: SiteProps; band: DialogSite }>> = {
  "full-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { columns: 205, maxRows: 23 },
  },
  "full-160x44": {
    statusline: { text: null, isManaged: false, columns: 156, maxRows: 5 },
    band: { columns: 155, maxRows: 15 },
  },
  "classic-210x60": {
    statusline: { text: null, isManaged: false, columns: 206, maxRows: 5 },
    band: { columns: 205, maxRows: 60 },
  },
};

/** A step of a person at the prompt: the command of the focus, or a key as `ui.key` names it. */
type Step = "statusline-focus" | "return" | "escape" | "up" | "down";

/** What the mod draws at the two sites, and each call that its actions made. */
type Drawn = {
  /** The rows of the dialog in the band, or `undefined` while the mod draws nothing there. */
  readonly band: (FocusCell | PictureCell)[][] | undefined;
  /** The rows of the statusline, each as wide as its site. */
  readonly statusline: FocusCell[][];
  readonly calls: readonly RecordedCall[];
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
 * What the mod draws at a screen after the steps, from the first draw of a session. Each action
 * of a key runs with the stand-in of the focus reference, which records its call.
 */
async function drawnAfter(screen: string, steps: readonly Step[], change: Session = {}) {
  const { statusline, band } = SCREENS[screen] as (typeof SCREENS)[string];
  const { directory, branch } = RUNS[change.run ?? "main"];
  const calls = session(directory, branch, change.calls);
  const recorder = focusStandIn({
    model: "opus",
    fastRow: true,
    directory: `${ROOT}/${directory}`,
  });
  const state = newDrawState();
  await draw(calls, REFERENCE_OPTIONS, statusline, state);
  for (const step of steps) {
    if (step === "statusline-focus") {
      toggleFocus(state.focus);
    } else {
      for (const action of focusKey(state.focus, step).actions ?? []) {
        await runAction(recorder, action);
      }
    }
  }
  const tree = dialogTree(state.focus, band, uiElements);
  const drawn: Drawn = {
    band: tree === undefined ? undefined : dialogCellsOf(tree),
    statusline: statuslineRowsOf(
      await draw(calls, REFERENCE_OPTIONS, statusline, state),
      statusline.columns,
    ),
    calls: recorder.calls,
  };
  return drawn;
}

/** The rows of the mod at the two sites in a state of the reference, as `drawnAfter` gives them. */
function reference(id: string): Omit<Drawn, "calls"> {
  const { blocks } = loadFocusState(id);
  const rows = blocks.find((block) => block.site === "statusline")?.rows ?? [];
  return {
    band: blocks.some((block) => block.site === "band") ? goldenDialogCells(id, "band") : undefined,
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
