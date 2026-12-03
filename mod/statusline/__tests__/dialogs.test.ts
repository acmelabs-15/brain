import { describe, expect, test } from "bun:test";

import type { RecordedCall } from "../../../scripts/statusline/golden/focus-stand-in";
import { elements as uiElements } from "../../ui/__tests__/stand-in";
import type { DialogProps, DialogSegmentControl } from "../../ui/dialog";
import { dialogKey, dialogProps, dialogTree } from "../dialogs";
import { atTurnStep } from "../session-events";
import { NOW } from "./draw-stand-in";
import {
  REFERENCE_OPTIONS,
  SCREENS,
  drawnAfter,
  focusNow,
  reference,
  startedMod,
  take,
} from "./focus-reference";
import type { Drawn, Mod, Session, Step } from "./focus-reference";

// SPEC-010 R15.5 to R15.7: the Directory dialog and the Model dialog in the band above the
// prompt, their keys and their actions. The rows are the rows that the mod returns with the
// stand-in for the mods API (Testing Strategy, seam 2): the tree of the dialog at the
// `AbovePrompt` site, and the rows of the `StatusLine` site under it. An action is plain data; the
// stand-in of the focus reference records its call. No test opens Finder or Cursor, writes the
// clipboard, or changes the model, the effort level or fast mode of a session (R15.11).
//
// The replay of `focus-golden.test.ts` holds each state of the focus reference: the cells of both
// dialogs in the band and in the pane, their keys and their calls. The tests here hold the rules
// that no state of the reference has.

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

/** The pane of a dialog, as `$.ui.open` and `$.ui.close` get it (R15.5). */
const PANE_ID = "brain-statusline-dialog";

describe("the collapse of the band where the reference has no state (R15.5, DEC-183)", () => {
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

describe("the rows that the pane of a dialog asks for (R15.5, DEC-199, agent's choice 89)", () => {
  test("the Directory dialog takes 20 rows, fewer than the 24 rows of the prototype: its pane asks for 24 rows", async () => {
    // The replay holds the Model dialog, which takes 26 rows and asks for 26.
    const { pane, calls } = await drawnAfter("classic-210x60", [...OPEN, "band-toggle", "return"]);

    expect(pane).toHaveLength(20);
    expect(calls).toEqual([
      {
        call: "ui.open",
        args: [
          {
            id: PANE_ID,
            title: "Directory",
            rows: 24,
            focus: true,
            closeOnEscape: true,
            holdToasts: true,
          },
        ],
      },
    ]);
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

describe("the effort level that the Model dialog opens with (R15.7, R16.9)", () => {
  // The dialog keeps no effort level of its own: it opens with the effort level of the model
  // pill. The model pill learns a new effort level from a note of Claude Code, and the stand-in
  // changes no session: no note follows the effort call of the dialog here.
  const { band } = SCREENS["full-210x60"] as (typeof SCREENS)[string];
  // In the Model dialog: EFFORT from medium to max, then Enter.
  const SET_MAX: readonly Step[] = [...OPEN_MODEL, "down", "right", "right", "right", "return"];

  /** The value of EFFORT that the Model dialog opens with now. */
  async function effortAtOpen(mod: Mod) {
    await take(mod, OPEN_MODEL);
    const { dialog, facts } = await focusNow(mod);
    const props =
      dialog === undefined || facts === undefined ? undefined : dialogProps(dialog, facts, band);
    await take(mod, ["escape", "escape"]);
    return chosenValues(props).Effort;
  }

  test("after its own effort call the dialog opens with the effort level of the model pill, and with the new one after the next note", async () => {
    const mod = await startedMod();

    await take(mod, SET_MAX);
    const afterTheCall = await effortAtOpen(mod);
    // The next turn started with the effort level `low`.
    atTurnStep(mod.host.memory, mod.calls, REFERENCE_OPTIONS, { effort: "low" });
    await mod.host.settle();
    const afterTheStep = await effortAtOpen(mod);

    expect({ afterTheCall, afterTheStep }).toEqual({ afterTheCall: "medium", afterTheStep: "low" });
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
      directoryCutOptionOn: false,
      directoryCutOn: false,
      fastRow: false,
      modelId: "claude-opus-5-5",
      effort: "medium",
      testDialog: false,
      reducedMotion: false,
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

  test("while fast mode is on, FAST MODE is not disabled, and Enter with off chosen records the one call (DEC-193)", async () => {
    const fastModeOn: Session = {
      calls: { ...NO_CREDITS_LEFT.calls, fastMode: () => Promise.resolve(true) },
    };
    // Down, Down moves the focus to FAST MODE, and Right changes its value from on to off.
    const keys: Step[] = [...OPEN_MODEL, "down", "down", "right"];

    const open = await drawnAfter("full-210x60", keys, fastModeOn);
    const applied = await drawnAfter("full-210x60", [...keys, "return"], fastModeOn);

    expect(segmentControls(open.dialog).at(-1)).toMatchObject({
      label: "Fast mode",
      values: ["on", "off"],
      chosen: 1,
      focused: true,
      disabled: false,
    });
    expect(applied.calls).toEqual([{ call: "config.set", args: [{ key: "fast", value: false }] }]);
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
    const mod = await startedMod();
    await take(mod, OPEN);
    const open = dialogTree(await focusNow(mod), band, uiElements);

    // A `statusLine` command that prints nothing gives the text "": a gate of R1.2 fails.
    mod.statuslineProps = { ...statusline, text: "" };
    await mod.sites.statusline.draw();
    await mod.host.settle();
    mod.statuslineProps = statusline;
    await mod.sites.statusline.draw();
    await mod.host.settle();

    expect(open).toBeDefined();
    expect(dialogTree(await focusNow(mod), band, uiElements)).toBeUndefined();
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
      directoryCutOptionOn: true,
      directoryCutOn: true,
      accountCanRunFastMode: true,
      testDialog: false,
      reducedMotion: false,
    };
    const dialog = { kind: "directory", pill: "directory", chosen: 0 } as const;

    expect(dialogProps(dialog, facts, { columns: 205, maxRows: 23 }).description).toBe(
      "The directory pro[2Jj of this session: open it or copy its path.",
    );
  });
});

/** The arguments of the program that Open in Finder starts for a directory, on macOS. */
function openInFinder(directory: string): unknown {
  const dialog = { kind: "directory", pill: "directory", chosen: 0 } as const;
  const result = dialogKey(dialog, "return", {
    directory,
    directoryNameIsLong: false,
    directoryCutOptionOn: false,
    directoryCutOn: false,
    accountCanRunFastMode: true,
    testDialog: false,
    reducedMotion: false,
  });
  const [action] = "actions" in result ? result.actions : [];
  return action?.call === "process.run" ? action.argv : action;
}

/** The description of the item Open in Finder of the Directory dialog for a directory, on macOS. */
function finderDescription(directory: string): string | undefined {
  const dialog = { kind: "directory", pill: "directory", chosen: 0 } as const;
  const facts = {
    directory,
    directoryNameIsLong: false,
    directoryCutOptionOn: false,
    directoryCutOn: false,
    accountCanRunFastMode: true,
    testDialog: false,
    reducedMotion: false,
  };
  const [select] = dialogProps(dialog, facts, { columns: 205, maxRows: 23 }).children;
  return select?.type === "select" ? select.items[0]?.description : undefined;
}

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

  test("Open in Finder selects a directory whose name has an ending in its parent folder, and opens each other directory (DEC-194)", () => {
    // macOS starts a package directory, such as `x.app`, when `open` gets it with no `-R`.
    expect(openInFinder("/work/x.app")).toEqual(["/usr/bin/open", "-R", "/work/x.app"]);
    // A dot that is the first character of the name is no ending.
    expect(openInFinder("/work/.config")).toEqual(["/usr/bin/open", "/work/.config"]);
    expect(openInFinder("/work/proj")).toEqual(["/usr/bin/open", "/work/proj"]);
  });

  test("the description of Open in Finder says what Finder shows: the parent folder for a name with an ending, else a new window (agent's choice 87)", () => {
    expect(finderDescription("/work/x.app")).toBe("Shows the directory in its parent folder.");
    expect(finderDescription("/work/proj")).toBe("Shows the directory in a new Finder window.");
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
      // The band of this screen is in fullscreen rendering (DEC-209).
      fullscreenBand: true,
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

describe("the Model dialog in the band in fullscreen rendering, in a band of 15 rows (R15.5, R15.7, DEC-209)", () => {
  // The screen of 160 by 44: the dialog of 20 rows does not fit the band. The reference has the
  // one-row form there, in 8 rows.
  const SCREEN = "full-160x44";
  /** The row of the values of MODEL, and the row of the values of EFFORT and of FAST MODE. */
  const MODEL_VALUES = /Haiku 5\.5.+Sonnet 5\.5.+Opus 5\.5.+Fable 5\.2/u;
  const EFFORT_AND_FAST_MODE_VALUES = /low.+medium.+high.+xhigh.+max.+on.+off/u;
  /**
   * The row of the dialog that holds the values of EFFORT and of FAST MODE while the body shows
   * the two controls whole: the header is the rows 0 to 4, and the values are the fourth of the
   * 6 rows of a segment control.
   */
  const VALUES_ROW = 8;

  test("the band draws the dialog in its full form: 14 rows and one blank row, with the title in its 1.5x cells and MODEL in the body", async () => {
    const drawn = await drawnAfter(SCREEN, OPEN_MODEL);
    const rows = bandText(drawn).split("\n");

    expect(rows).toHaveLength(15);
    expect(drawn.band?.at(-1)).toEqual([{ char: "\u{2800}" }]);
    // A form with no 1.5x title has the title as text.
    expect(rows.some((row) => row.includes("Model"))).toBe(false);
    expect(rows.filter((row) => MODEL_VALUES.test(row))).toHaveLength(1);
    expect(rows.some((row) => row.includes("xhigh"))).toBe(false);
  });

  test("Down on MODEL shows EFFORT and FAST MODE whole, side by side: the body moves 6 rows", async () => {
    const drawn = await drawnAfter(SCREEN, [...OPEN_MODEL, "down"]);
    const rows = bandText(drawn).split("\n");

    expect(drawn.dialog?.bodyRow).toBe(6);
    expect(rows).toHaveLength(15);
    expect(rows.findIndex((row) => EFFORT_AND_FAST_MODE_VALUES.test(row))).toBe(VALUES_ROW);
    expect(rows.some((row) => MODEL_VALUES.test(row))).toBe(false);
  });

  /** The control with the focus, and the first body row, as the props of the dialog have them. */
  const focusOf = (drawn: Drawn) => ({
    focused: segmentControls(drawn.dialog).find((control) => control.focused === true)?.label,
    bodyRow: drawn.dialog?.bodyRow,
  });

  test("Down on EFFORT moves the focus sideways to FAST MODE, and moves no row of the body", async () => {
    const onEffort = await drawnAfter(SCREEN, [...OPEN_MODEL, "down"]);
    const onFastMode = await drawnAfter(SCREEN, [...OPEN_MODEL, "down", "down"]);

    expect(focusOf(onEffort)).toEqual({ focused: "Effort", bodyRow: 6 });
    expect(focusOf(onFastMode)).toEqual({ focused: "Fast mode", bodyRow: 6 });
    // The rows hold the same texts: only the color of the two outlines differs.
    expect(bandText(onFastMode)).toBe(bandText(onEffort));
  });

  test("with Haiku 5.5 chosen, FAST MODE keeps its place with the disabled look, and Down on EFFORT leaves the focus on EFFORT", async () => {
    const drawn = await drawnAfter(SCREEN, [...OPEN_MODEL, "down", "down"], { run: "haiku" });
    const valuesRow = (drawn.band?.[VALUES_ROW] ?? []).filter((cell) => "char" in cell);
    const text = valuesRow.map((cell) => cell.char).join("");

    expect(focusOf(drawn)).toEqual({ focused: "Effort", bodyRow: 6 });
    expect(text).toMatch(EFFORT_AND_FAST_MODE_VALUES);
    // The values of a disabled control are in the dim gray (RES-303, "SegmentControl").
    const fastModeLetters = valuesRow
      .slice(text.indexOf("max") + "max".length)
      .filter((cell) => /[a-z]/u.test(cell.char));
    expect(fastModeLetters.map((cell) => cell.char).join("")).toBe("onoff");
    expect(new Set(fastModeLetters.map((cell) => cell.fg))).toEqual(new Set(["#7f848e"]));
  });
});
