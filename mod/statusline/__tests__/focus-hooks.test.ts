import { describe, expect, test } from "bun:test";

import { dialogCellsOf, rowsOf, elements as uiElements } from "../../ui/__tests__/stand-in";
import { readAccount } from "../account-facts";
import { focusAtom } from "../atoms";
import { dialogTree } from "../dialogs";
import { drawBand, runFocusCommand, scrollBand, startFocus, takeKey } from "../focus-hooks";
import type { BandDraw } from "../focus-hooks";
import { atTurnStep } from "../session-events";
import { readGates, readSession } from "../session-read";
import { draw, readValues } from "./draw-stand-in";
import type { SessionFacts } from "./draw-stand-in";
import {
  REFERENCE_OPTIONS,
  SCREENS,
  focusNow,
  newMod,
  reference,
  startedMod,
  take,
  wheel,
} from "./focus-reference";
import type { Mod, Session, Step } from "./focus-reference";

// SPEC-010 R15.5 and R16.8: what the hooks of the keyboard focus do with the focus value, where
// the focus reference has no state. The tests call the functions of `focus-hooks.ts` that the
// hooks of `api.ts` call in a session, with the stand-in for the mods API (Testing Strategy,
// seam 2). The replay of `focus-golden.test.ts` holds each state of the reference.

const { statusline, band, pane } = SCREENS["full-210x60"] as (typeof SCREENS)[string];

/** The steps that open the Model dialog: Right moves the focus to the model pill. */
const OPEN_MODEL: readonly Step[] = ["statusline-focus", "right", "return"];

/** The pane of a dialog, as `$.ui.open` gets it (R15.5). */
const PANE_ID = "brain-statusline-dialog";

/** A draw of the band of a surface, as the `AbovePrompt` site tells it. */
function bandOf(surface: string, isCollapsed: boolean): BandDraw {
  const { columns, maxRows } = band;
  return { surface, isCollapsed, hasSurvey: false, columns, maxRows, isFullscreen: true };
}

/**
 * What the `AbovePrompt` hook gives at a draw of the band of the terminal; `undefined` is
 * `next(e)`. Then the write after the draw lands.
 */
async function terminalBandDraw(mod: Mod, isCollapsed: boolean) {
  mod.band.isCollapsed = isCollapsed;
  const tree = await mod.sites.band.draw();
  await mod.host.settle();
  return tree;
}

/** The same for the band of another surface, such as the desktop app. */
async function desktopBandDraw(mod: Mod, isCollapsed: boolean) {
  const props = bandOf("desktop", isCollapsed);
  const tree = await drawBand(mod.host.memory, mod.calls, props, () => uiElements);
  await mod.host.settle();
  return tree;
}

/** The count of the writes of the focus value, by a hook and after a draw. */
function focusWrites(mod: Mod): number {
  return mod.calls.asked.filter((name) => name === "state.set statuslineFocus").length;
}

describe("the band of a surface that is not the terminal (R15.5)", () => {
  // `AbovePrompt` is raised on every attached surface, such as the desktop app. Only the terminal
  // has the statusline, its keys and its dialogs.
  test("its draw between a collapse of the terminal band and Enter leaves the dialog in the pane", async () => {
    const mod = await startedMod();
    await take(mod, OPEN_MODEL);
    await terminalBandDraw(mod, true);

    await desktopBandDraw(mod, false);
    const { done } = await takeKey(mod.host.memory, mod.hooks, mod.after, "return");
    await done;

    expect({
      paneHasDialog: dialogTree(await focusNow(mod), pane, uiElements) !== undefined,
      calls: mod.recorder.calls,
    }).toEqual({
      paneHasDialog: true,
      calls: [{ call: "ui.open", args: [expect.objectContaining({ id: PANE_ID })] }],
    });
  });

  test("its collapsed band does not close a dialog of the terminal band", async () => {
    const mod = await startedMod();
    await take(mod, OPEN_MODEL);

    const other = await desktopBandDraw(mod, true);
    const terminal = await terminalBandDraw(mod, false);

    // The hook gives `next(e)` on the other surface, and the terminal keeps its dialog.
    expect({ other, terminalHasDialog: terminal !== undefined }).toEqual({
      other: undefined,
      terminalHasDialog: true,
    });
  });
});

describe("the collapsed band of the terminal while the focus is on (R15.5, DEC-192)", () => {
  // Claude Code shows its row "plugin panel hidden", and lets Ctrl+X Ctrl+A or a click expand the
  // band, only while a mod gives a tree for the band (RES-306).
  test("the hook gives one empty row, and none with the focus off; after the band expands, Enter opens the dialog in the band", async () => {
    const mod = await startedMod();
    const focusOff = await terminalBandDraw(mod, true);
    await take(mod, ["statusline-focus", "right"]);
    const focusOn = await terminalBandDraw(mod, true);

    // The person expands the band, and presses Enter on the model pill.
    const expanded = await terminalBandDraw(mod, false);
    const { done } = await takeKey(mod.host.memory, mod.hooks, mod.after, "return");
    await done;
    const withDialog = await terminalBandDraw(mod, false);

    expect({
      focusOff,
      focusOn: focusOn === undefined ? undefined : rowsOf(focusOn),
      expanded,
      dialog: withDialog === undefined ? undefined : dialogCellsOf(withDialog),
      paneHasDialog: dialogTree(await focusNow(mod), pane, uiElements) !== undefined,
      calls: mod.recorder.calls,
    }).toEqual({
      focusOff: undefined,
      // One cell with no colors: the empty row of the statusline. It is not on the screen.
      focusOn: [[{ char: "\u{2800}" }]],
      expanded: undefined,
      // The Model dialog as it opens in the band, and no call for a pane.
      dialog: reference("main-full-210x60-06-model-dialog").band,
      paneHasDialog: false,
      calls: [],
    });
  });
});

/** The calls of a key, with the name of each read and each write of the focus value in `asked`. */
function countedCalls(mod: Mod, asked: string[]): Mod["hooks"] {
  const { readFocus, setState } = mod.hooks;
  return {
    ...mod.hooks,
    readFocus: async () => {
      const read = await readFocus();
      asked.push(`get, version ${read.version}`);
      return read;
    },
    setState: {
      ...setState,
      statuslineFocus: async (value, options) => {
        const result = await setState.statuslineFocus(value, options);
        asked.push(`set, ifVersion ${options?.ifVersion}: ${result.isSet ? "set" : "miss"}`);
        return result;
      },
    },
  };
}

describe("a key and the focus value (R16.8, agent's choice 79)", () => {
  test("a key makes one read and one write with ifVersion before it answers", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    const { version } = await mod.calls.readFocus();
    const asked: string[] = [];

    const { taken } = await takeKey(mod.host.memory, countedCalls(mod, asked), mod.after, "right");

    const { stop } = await focusNow(mod);
    expect({ taken, asked, stop }).toEqual({
      taken: true,
      asked: [`get, version ${version}`, `set, ifVersion ${version}: set`],
      stop: "model",
    });
  });

  test("when another write came between its read and its write, the key reads and writes one more time", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    const { version } = await mod.calls.readFocus();
    const asked: string[] = [];
    const counted = countedCalls(mod, asked);
    let isFirstRead = true;
    const calls = {
      ...counted,
      readFocus: async () => {
        const read = await counted.readFocus();
        if (isFirstRead && read.value !== undefined) {
          // A write after a draw lands here: the band is collapsed.
          isFirstRead = false;
          await mod.host.state.set(focusAtom.ref, { ...read.value, bandHidden: true });
        }
        return read;
      },
    };

    const { taken } = await takeKey(mod.host.memory, calls, mod.after, "right");

    const { stop, bandHidden } = await focusNow(mod);
    expect({ taken, asked, stop, bandHidden }).toEqual({
      taken: true,
      asked: [
        `get, version ${version}`,
        `set, ifVersion ${version}: miss`,
        `get, version ${version + 1}`,
        `set, ifVersion ${version + 1}: set`,
      ],
      // The key moved the focus, and the other write stays.
      stop: "model",
      bandHidden: true,
    });
  });

  test("the action of a key runs beside the hook: the key answers before the call ends", async () => {
    let isCopied = false;
    const mod = await startedMod("full-210x60", {
      actions: {
        copy: async () => {
          await Bun.sleep(1);
          isCopied = true;
          return { isCopied };
        },
      },
    });
    await take(mod, ["statusline-focus"]);

    const { taken, done } = await takeKey(mod.host.memory, mod.hooks, mod.after, "c");
    const copiedAtTheAnswer = isCopied;
    await done;

    expect({ taken, copiedAtTheAnswer, isCopied }).toEqual({
      taken: true,
      copiedAtTheAnswer: false,
      isCopied: true,
    });
  });
});

/**
 * The Model dialog in a band of 15 rows in fullscreen rendering, as it opens: the focus is on
 * MODEL, and the body shows the rows 0 to 5 of the 12 rows of its controls.
 */
async function modWithModelDialog(change?: Session): Promise<Mod> {
  const mod = await startedMod("full-160x44", change);
  await take(mod, OPEN_MODEL);
  return mod;
}

/** The first body row and the target row of the open dialog, as the focus value has them. */
async function bodyNow(mod: Mod) {
  const { dialog } = await focusNow(mod);
  return { bodyRow: dialog?.bodyRow, bodyTarget: dialog?.bodyTarget };
}

/** A key at the prompt, with each action of the key at its end. */
async function press(mod: Mod, key: string): Promise<void> {
  const { done } = await takeKey(mod.host.memory, mod.hooks, mod.after, key);
  await done;
}

/**
 * The frames of a move, with the timer of the stand-in: the body after the key, and after each
 * tick of the timer until the timer stops. Claude Code draws the band after each write.
 */
async function framesOf(mod: Mod) {
  await mod.host.settle();
  const frames = [await bodyNow(mod)];
  while (await mod.host.tick()) {
    await mod.host.settle();
    frames.push(await bodyNow(mod));
  }
  return frames;
}

describe("the move of the body of a dialog (R15.5, R16.11, DEC-209)", () => {
  test("Down on MODEL moves the body 6 rows: the key moves it 1 row, writes the target row and starts the timer of a move; each tick moves it 1 row; the tick at the target row stops the timer", async () => {
    const mod = await modWithModelDialog();
    const drawsBefore = mod.sites.band.trees.length;
    const callsBefore = mod.calls.asked.length;

    await press(mod, "down");
    // The stand-in logs each call: one read and one write of the focus value, and the timer.
    const callsOfTheKey = mod.calls.asked.slice(callsBefore);
    const frames = await framesOf(mod);

    expect(callsOfTheKey).toEqual([
      "state.get statuslineFocus",
      "state.set statuslineFocus",
      "clock.every 30",
    ]);
    // The key and 5 ticks. The tick at the target row removes the target row.
    expect(frames).toEqual([
      { bodyRow: 1, bodyTarget: 6 },
      { bodyRow: 2, bodyTarget: 6 },
      { bodyRow: 3, bodyTarget: 6 },
      { bodyRow: 4, bodyTarget: 6 },
      { bodyRow: 5, bodyTarget: 6 },
      { bodyRow: 6, bodyTarget: undefined },
    ]);
    expect(mod.sites.band.trees.length - drawsBefore).toBe(6);
    // The timer is stopped: no tick of it comes.
    expect(await mod.host.tick()).toBe(false);
  });

  test("a second key in a move moves the focus at once and gives a new target row; the body goes on from its row, with the timer that runs", async () => {
    const mod = await modWithModelDialog();
    await press(mod, "down");
    await mod.host.tick();
    const beforeTheKey = await bodyNow(mod);
    const callsBefore = mod.calls.asked.length;

    // Up gives the focus back to MODEL, the rows 0 to 5.
    await press(mod, "up");
    const callsOfTheKey = mod.calls.asked.slice(callsBefore);
    const { dialog } = await focusNow(mod);
    const frames = await framesOf(mod);

    expect(beforeTheKey).toEqual({ bodyRow: 2, bodyTarget: 6 });
    expect(dialog).toMatchObject({ focused: "model" });
    expect(callsOfTheKey).toEqual(["state.get statuslineFocus", "state.set statuslineFocus"]);
    expect(frames).toEqual([
      { bodyRow: 1, bodyTarget: 0 },
      { bodyRow: 0, bodyTarget: undefined },
    ]);
  });

  test.each([
    ["Esc", "escape"],
    ["Enter", "return"],
  ])(
    "%s ends a move: the next tick finds no move, writes nothing and stops the timer",
    async (_name, key) => {
      const mod = await modWithModelDialog();
      await press(mod, "down");

      await press(mod, key);
      await mod.host.settle();
      const writesBefore = focusWrites(mod);
      const ticked = await mod.host.tick();

      const { dialog } = await focusNow(mod);
      expect({
        dialog,
        ticked,
        writes: focusWrites(mod) - writesBefore,
        tickedAgain: await mod.host.tick(),
      }).toEqual({ dialog: undefined, ticked: true, writes: 0, tickedAgain: false });
    },
  );

  test("a tick whose write does not land moves nothing, and the next tick tries again", async () => {
    const mod = await modWithModelDialog();
    let anotherWriteComes = false;
    const calls = {
      ...mod.hooks,
      readFocus: async () => {
        const read = await mod.hooks.readFocus();
        if (anotherWriteComes && read.value !== undefined) {
          // A write lands between the read and the write of the tick, such as one after a draw.
          anotherWriteComes = false;
          await mod.host.state.set(focusAtom.ref, read.value);
        }
        return read;
      },
    };
    const { done } = await takeKey(mod.host.memory, calls, mod.after, "down");
    await done;

    anotherWriteComes = true;
    await mod.host.tick();
    const afterTheMiss = await bodyNow(mod);
    await mod.host.tick();

    expect(afterTheMiss).toEqual({ bodyRow: 1, bodyTarget: 6 });
    expect(await bodyNow(mod)).toEqual({ bodyRow: 2, bodyTarget: 6 });
  });

  test("after a reload of the mod in a move, the start of the new copy writes the target row as the first body row (agent's choice 128)", async () => {
    const mod = await modWithModelDialog();
    await press(mod, "down");
    const inTheMove = await bodyNow(mod);

    // A reload stops the timer of the old copy, and the new copy has none.
    mod.host.reload();
    await startFocus(mod.host.memory, mod.hooks);

    expect(inTheMove).toEqual({ bodyRow: 1, bodyTarget: 6 });
    expect(await bodyNow(mod)).toEqual({ bodyRow: 6, bodyTarget: undefined });
    expect(await mod.host.tick()).toBe(false);
  });

  test("with reduced motion a key writes the target row as the first body row and starts no timer", async () => {
    const mod = await startedMod("full-160x44");
    // The setting `prefersReducedMotion`, which the gate read reads (R16.3).
    mod.calls.facts = { ...mod.calls.facts, reducedMotion: true };
    await readGates(mod.host.memory, mod.calls, REFERENCE_OPTIONS);
    await take(mod, OPEN_MODEL);
    const callsBefore = mod.calls.asked.length;

    await press(mod, "down");

    expect(mod.calls.asked.slice(callsBefore)).toEqual([
      "state.get statuslineFocus",
      "state.set statuslineFocus",
    ]);
    expect(await bodyNow(mod)).toEqual({ bodyRow: 6, bodyTarget: undefined });
    expect(await mod.host.tick()).toBe(false);
  });

  test("each frame of a move draws the band with no call but the read of the focus value (R16.13)", async () => {
    const mod = await modWithModelDialog();
    await press(mod, "down");

    const callsOfEachDraw: string[][] = [];
    do {
      const callsBefore = mod.calls.asked.length;
      await mod.sites.band.draw();
      // The stand-in logs each call, so a new call in a draw is in this list.
      callsOfEachDraw.push(mod.calls.asked.slice(callsBefore));
    } while (await mod.host.tick());

    // The frame of the key and the frames of the 5 ticks.
    expect(callsOfEachDraw).toEqual(Array.from({ length: 6 }, () => ["state.get statuslineFocus"]));
  });
});

describe("the wheel over a dialog in the band (R15.5, R16.14, DEC-209)", () => {
  test("a ui.scroll event of the band moves the body 2 rows by the sign of by, inside its range, with one read and one write of the focus value; the focus stays, and the mod takes the event", async () => {
    const mod = await modWithModelDialog();
    const { dialog: asItOpened } = await focusNow(mod);
    const { version } = await mod.calls.readFocus();
    const asked: string[] = [];

    const event = { component: "AbovePrompt", by: 1 };
    const firstTaken = await scrollBand(mod.host.memory, countedCalls(mod, asked), event);
    const ticks = [{ taken: firstTaken, ...(await bodyNow(mod)) }];
    // Claude Code can sum more ticks into one event: only the sign of `by` counts. The body of
    // 6 rows shows the 12 rows of the controls, so its last first row is 6.
    for (const by of [3, 1, 1, -1]) {
      const taken = await wheel(mod, by);
      ticks.push({ taken, ...(await bodyNow(mod)) });
    }

    expect(asked).toEqual([`get, version ${version}`, `set, ifVersion ${version}: set`]);
    expect(ticks).toEqual(
      [2, 4, 6, 6, 4].map((bodyRow) => ({ taken: true, bodyRow, bodyTarget: undefined })),
    );
    // The focus and each chosen value are as the dialog opened.
    const { dialog } = await focusNow(mod);
    expect(dialog).toEqual({ ...asItOpened, bodyRow: 4 } as typeof dialog);
  });

  test("a wheel tick ends a move: the body moves 2 rows from its row, the target row goes, and the next tick of the timer writes nothing and stops the timer", async () => {
    const mod = await modWithModelDialog();
    await press(mod, "down");
    const inTheMove = await bodyNow(mod);

    const taken = await wheel(mod, 1);
    const afterTheWheel = await bodyNow(mod);
    const writesBefore = focusWrites(mod);
    const ticked = await mod.host.tick();

    expect({ inTheMove, taken, afterTheWheel }).toEqual({
      inTheMove: { bodyRow: 1, bodyTarget: 6 },
      taken: true,
      afterTheWheel: { bodyRow: 3, bodyTarget: undefined },
    });
    expect({
      ticked,
      writes: focusWrites(mod) - writesBefore,
      tickedAgain: await mod.host.tick(),
    }).toEqual({ ticked: true, writes: 0, tickedAgain: false });
  });

  test.each([
    // Claude Code scrolls a pane by itself (RES-310).
    ["of a pane", "full-160x44", 15, "Pane"],
    // At 210 by 60 the Model dialog fits its band of 23 rows: its body does not scroll.
    ["of a band whose dialog shows whole", "full-210x60", 23, "AbovePrompt"],
    // A low window: a band of 8 rows, and the Model dialog keeps its minimum height of 14 rows.
    ["of a band whose dialog is taller than the band", "full-160x44", 8, "AbovePrompt"],
  ])(
    "the mod passes a ui.scroll event %s on, and writes nothing",
    async (_case, screen, maxRows, component) => {
      const mod = await startedMod(screen);
      mod.band.site = { ...mod.band.site, maxRows };
      await take(mod, OPEN_MODEL);
      const before = await focusNow(mod);
      const writesBefore = focusWrites(mod);

      const taken = await wheel(mod, 1, component);

      expect({
        taken,
        writes: focusWrites(mod) - writesBefore,
        focus: await focusNow(mod),
      }).toEqual({ taken: false, writes: 0, focus: before });
    },
  );
});

describe("a draw and the focus value (R16.4)", () => {
  test("the loop rule: a draw of the statusline, its write, one more draw, and no further write", async () => {
    const mod = newMod();
    await readValues(mod.calls, mod.host.memory, REFERENCE_OPTIONS);

    await mod.sites.statusline.draw();
    const writesInTheDraw = focusWrites(mod);
    await mod.host.settle();

    const { draws, shown } = await focusNow(mod);
    expect({
      writesInTheDraw,
      writes: focusWrites(mod),
      drawsOfTheSite: mod.sites.statusline.trees.length,
      value: { draws, shown },
    }).toEqual({
      writesInTheDraw: 0,
      writes: 1,
      drawsOfTheSite: 2,
      value: { draws: true, shown: ["directory", "model"] },
    });
  });

  test("a draw that read the value before a change of the focus does not write the older value back", async () => {
    // The draw of the statusline waits for its reads while the command of the focus runs.
    const mod = await startedMod("full-210x60", {
      calls: {
        cwd: async () => {
          await Bun.sleep(1);
          return "/work/proj";
        },
      },
    });

    const drawing = draw(mod.calls, REFERENCE_OPTIONS, statusline, mod.host.memory);
    await runFocusCommand(mod.host.memory, mod.hooks);
    await drawing;
    await mod.host.settle();

    const { stop } = await focusNow(mod);
    expect(stop).toBe("directory");
  });

  test("a draw of the band writes a collapse after the draw, and a second draw writes nothing", async () => {
    const mod = await startedMod();
    await take(mod, OPEN_MODEL);
    const before = focusWrites(mod);
    mod.band.isCollapsed = true;

    await mod.sites.band.draw();
    const inTheDraw = { writes: focusWrites(mod) - before, focus: await focusNow(mod) };
    await mod.host.settle();
    await mod.sites.band.draw();
    await mod.host.settle();

    const { dialog, stop, bandHidden } = await focusNow(mod);
    expect({
      inTheDraw: { writes: inTheDraw.writes, hasDialog: inTheDraw.focus.dialog !== undefined },
      writes: focusWrites(mod) - before,
      value: { dialog, stop, bandHidden },
    }).toEqual({
      inTheDraw: { writes: 0, hasDialog: true },
      writes: 1,
      // The dialog closed as Esc does: its pill has the focus.
      value: { dialog: undefined, stop: "model", bandHidden: true },
    });
  });

  test("while the focus is on, a draw of the band writes the columns, the rows and the renderer of the band after the draw, and a second draw writes nothing (R16.8)", async () => {
    const mod = await startedMod("full-160x44");
    let writes = focusWrites(mod);
    /** The writes of the focus value since the step before, and the band in the value now. */
    const step = async () => {
      const before = writes;
      writes = focusWrites(mod);
      const focus = await focusNow(mod);
      return { writes: writes - before, band: focus.band };
    };

    // With the focus off no key reads the band, and a draw of the band writes nothing.
    await mod.sites.band.draw();
    await mod.host.settle();
    const focusOff = await step();
    await runFocusCommand(mod.host.memory, mod.hooks);
    const command = await step();
    // The band read the focus value, so Claude Code draws it again after the write of the command.
    await mod.host.settle();
    const afterTheDraw = await step();
    await mod.sites.band.draw();
    await mod.host.settle();
    const secondDraw = await step();

    const learned = { columns: 155, maxRows: 15, isFullscreen: true };
    expect({ focusOff, command, afterTheDraw, secondDraw }).toEqual({
      focusOff: { writes: 0, band: undefined },
      command: { writes: 1, band: undefined },
      afterTheDraw: { writes: 1, band: learned },
      secondDraw: { writes: 0, band: learned },
    });
  });

  test("a draw of the band with a dialog whose body scrolls makes no call but the read of the focus value (R16.13, DEC-209)", async () => {
    const mod = await startedMod("full-160x44");
    await take(mod, [...OPEN_MODEL, "down"]);
    const callsBefore = mod.calls.asked.length;

    const tree = await mod.sites.band.draw();

    // The stand-in logs each call, so a new call in the draw is in this list.
    expect(mod.calls.asked.slice(callsBefore)).toEqual(["state.get statuslineFocus"]);
    expect(tree).toBeDefined();
  });

  test("a draw of the pane with no dialog closes the pane, and writes that after the draw", async () => {
    const mod = await startedMod();
    await take(mod, [...OPEN_MODEL, "band-toggle", "return"]);
    // A `statusLine` command that prints nothing gives the text "": a gate of R1.2 fails. The
    // draw of the statusline then ends the focus and closes the dialog.
    mod.statuslineProps = { ...statusline, text: "" };
    await mod.sites.statusline.draw();
    await mod.host.settle();
    const before = focusWrites(mod);

    const tree = await mod.sites.pane.draw();
    const writesInTheDraw = focusWrites(mod) - before;
    await mod.host.settle();

    const { paneOpen } = await focusNow(mod);
    expect({
      tree,
      writesInTheDraw,
      writes: focusWrites(mod) - before,
      paneOpen,
      lastCall: mod.recorder.calls.at(-1),
    }).toEqual({
      tree: undefined,
      writesInTheDraw: 0,
      writes: 1,
      paneOpen: false,
      lastCall: { call: "ui.close", args: [{ id: PANE_ID }] },
    });
  });
});

describe("a pane that Claude Code does not draw (R15.5, DEC-200)", () => {
  /** The steps that open the Model dialog in the pane: the band collapses first. */
  const OPEN_IN_PANE: readonly Step[] = [...OPEN_MODEL, "band-toggle", "return"];

  // Without this rule the dialog stays open with no site that shows it, and takes each key.
  test.each([
    [
      "answers that the pane is not placed",
      () => Promise.resolve({ isPlaced: false, reason: "no-surface" }),
      "statusline action ui.open: no-surface",
    ],
    [
      "rejects",
      () => Promise.reject(new Error("another plugin holds the pane")),
      "statusline action ui.open: Error: another plugin holds the pane",
    ],
  ])(
    "when $.ui.open %s, the dialog closes as Esc does: the focus stays on its pill, and one line goes to the debug log",
    async (_answer, openPane, line) => {
      const mod = await startedMod("full-210x60", { actions: { openPane } });
      // A session whose pane opens, and Esc in its dialog.
      const withEsc = await startedMod();
      await take(withEsc, [...OPEN_IN_PANE, "escape"]);

      await take(mod, OPEN_IN_PANE);

      const focus = await focusNow(mod);
      expect({
        focus,
        stop: focus.stop,
        // The mod asks Claude Code to close the pane, as Esc does: a pane that is not placed is
        // open and not drawn. The stand-in of this test does not record its open call.
        calls: mod.recorder.calls,
        logged: mod.recorder.logged,
      }).toEqual({
        focus: await focusNow(withEsc),
        stop: "model",
        calls: [{ call: "ui.close", args: [{ id: PANE_ID }] }],
        logged: [line],
      });
    },
  );
});

describe("a reload of the mod (R16.8, agent's choice 80)", () => {
  test("keeps the focus and a dialog in the band", async () => {
    const mod = await startedMod();
    await take(mod, OPEN_MODEL);
    const before = await focusNow(mod);

    mod.host.reload();
    await startFocus(mod.host.memory, mod.hooks);
    const tree = await terminalBandDraw(mod, false);

    expect({
      focus: await focusNow(mod),
      dialog: tree === undefined ? undefined : dialogCellsOf(tree),
      calls: mod.recorder.calls,
    }).toEqual({
      focus: before,
      dialog: reference("main-full-210x60-06-model-dialog").band,
      calls: [],
    });
  });

  test("keeps the first body row of a dialog in the band (DEC-209)", async () => {
    // The Model dialog in a band of 15 rows in fullscreen rendering: Down moves the body 6 rows.
    const mod = await startedMod("full-160x44");
    await take(mod, [...OPEN_MODEL, "down"]);
    const before = await terminalBandDraw(mod, false);

    mod.host.reload();
    await startFocus(mod.host.memory, mod.hooks);
    const after = await terminalBandDraw(mod, false);

    const { dialog } = await focusNow(mod);
    expect(dialog?.bodyRow).toBe(6);
    expect(after === undefined ? undefined : dialogCellsOf(after)).toEqual(
      before === undefined ? undefined : dialogCellsOf(before),
    );
    expect(after).toBeDefined();
  });

  test("closes a dialog in the pane: the start closes the pane and writes the dialog as closed, with the focus on its pill", async () => {
    const mod = await startedMod();
    await take(mod, [...OPEN_MODEL, "band-toggle", "return"]);
    const before = await focusNow(mod);

    mod.host.reload();
    await startFocus(mod.host.memory, mod.hooks);

    const { dialog, stop, paneOpen } = await focusNow(mod);
    expect({
      before: { hasDialog: before.dialog !== undefined, paneOpen: before.paneOpen },
      after: { dialog, stop, paneOpen },
      lastCall: mod.recorder.calls.at(-1),
    }).toEqual({
      before: { hasDialog: true, paneOpen: true },
      after: { dialog: undefined, stop: "model", paneOpen: false },
      lastCall: { call: "ui.close", args: [{ id: PANE_ID }] },
    });
  });
});

/** The session read of the timer, after fast mode of the session changed to on. */
async function readWithFastModeOn(mod: Mod): Promise<void> {
  mod.calls.facts = { ...mod.calls.facts, fast: true };
  await readSession(mod.host.memory, mod.calls, REFERENCE_OPTIONS);
}

describe("the facts of the focus value and the session value (R16.8)", () => {
  test("while the focus is on, a new session value writes the facts again, before any draw", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    const { facts: before } = await focusNow(mod);
    const draws = mod.sites.statusline.trees.length;

    await readWithFastModeOn(mod);

    const { facts: after } = await focusNow(mod);
    expect(before?.fastRow).toBe(false);
    expect(after).toEqual({ ...before, fastRow: true } as typeof after);
    expect(mod.sites.statusline.trees).toHaveLength(draws);
  });

  test("while the focus is on, a note of the effort level writes the facts again, before any draw (R16.9)", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    const { facts: before } = await focusNow(mod);
    const draws = mod.sites.statusline.trees.length;

    // A `turn.step` of the main conversation with the effort level `high`. No site draws here.
    atTurnStep(mod.host.memory, mod.calls, REFERENCE_OPTIONS, { effort: "high" });
    await mod.host.runTimers();

    const { facts: after } = await focusNow(mod);
    expect(before?.effort).toBe("medium");
    expect(after).toEqual({ ...before, effort: "high" } as typeof after);
    expect(mod.sites.statusline.trees).toHaveLength(draws);
  });

  test("with the focus off a new session value writes no focus value", async () => {
    const mod = await startedMod();
    const writes = focusWrites(mod);

    await readWithFastModeOn(mod);

    expect(focusWrites(mod)).toBe(writes);
    // The command of the focus then writes the facts of the new session value, before any draw.
    await runFocusCommand(mod.host.memory, mod.hooks);
    const { stop, facts } = await focusNow(mod);
    expect({ stop, fastRow: facts?.fastRow }).toEqual({ stop: "directory", fastRow: true });
  });
});

const HOUR = 3_600_000;

/** A person with a login, whose account has no usage credits left by an answer of this minute. */
function noCreditsLeft(mod: Mod): SessionFacts {
  const answeredAt = mod.calls.time;
  return {
    ...mod.calls.facts,
    hasLogin: true,
    data: { usage: {}, credits: { answeredAt, figures: { leftUsd: 0 } } },
  };
}

describe("the facts of the focus value and the account value (R15.7, R16.8)", () => {
  test("while the focus is on, the account read writes the rule for fast mode again, before any draw", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    const { facts: before } = await focusNow(mod);
    const draws = mod.sites.statusline.trees.length;

    mod.calls.facts = noCreditsLeft(mod);
    await readAccount(mod.host.memory, mod.calls, REFERENCE_OPTIONS);

    const { facts: after } = await focusNow(mod);
    expect(before?.accountCanRunFastMode).toBe(true);
    expect(after).toEqual({ ...before, accountCanRunFastMode: false } as typeof after);
    expect(mod.sites.statusline.trees).toHaveLength(draws);
  });

  test("the account read works the rule out with its clock: a credits answer of 2 hours ago counts no more (R6.6)", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    mod.calls.facts = noCreditsLeft(mod);
    await readAccount(mod.host.memory, mod.calls, REFERENCE_OPTIONS);
    const { facts: atTheAnswer } = await focusNow(mod);

    mod.calls.time += 2 * HOUR;
    await readAccount(mod.host.memory, mod.calls, REFERENCE_OPTIONS);

    const { facts: twoHoursLater } = await focusNow(mod);
    expect([atTheAnswer?.accountCanRunFastMode, twoHoursLater?.accountCanRunFastMode]).toEqual([
      false,
      true,
    ]);
  });
});
