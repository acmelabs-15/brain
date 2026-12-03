import { describe, expect, test } from "bun:test";

import { dialogCellsOf, rowsOf, elements as uiElements } from "../../ui/__tests__/stand-in";
import { readAccount } from "../account-facts";
import { focusAtom } from "../atoms";
import { dialogTree } from "../dialogs";
import { drawBand, runFocusCommand, startFocus, takeKey } from "../focus-hooks";
import type { BandDraw } from "../focus-hooks";
import { readSession } from "../session-read";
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
} from "./focus-reference";
import type { Mod, Step } from "./focus-reference";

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
  return { surface, isCollapsed, hasSurvey: false, columns: band.columns, maxRows: band.maxRows };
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
    const { done } = await takeKey(mod.host.memory, mod.hooks, mod.repaint, "return");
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
    const repaintsBefore = mod.repaints;

    const other = await desktopBandDraw(mod, true);
    const terminal = await terminalBandDraw(mod, false);

    // The hook gives `next(e)` on the other surface, and the terminal keeps its dialog.
    const repaints = mod.repaints - repaintsBefore;
    expect({ other, terminalHasDialog: terminal !== undefined, repaints }).toEqual({
      other: undefined,
      terminalHasDialog: true,
      repaints: 0,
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
    const { done } = await takeKey(mod.host.memory, mod.hooks, mod.repaint, "return");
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

    const { taken } = await takeKey(
      mod.host.memory,
      countedCalls(mod, asked),
      mod.repaint,
      "right",
    );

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

    const { taken } = await takeKey(mod.host.memory, calls, mod.repaint, "right");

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

    const { taken, done } = await takeKey(mod.host.memory, mod.hooks, mod.repaint, "c");
    const copiedAtTheAnswer = isCopied;
    await done;

    expect({ taken, copiedAtTheAnswer, isCopied }).toEqual({
      taken: true,
      copiedAtTheAnswer: false,
      isCopied: true,
    });
  });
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

describe("a change of the focus and $.ui.invalidate (R16.1)", () => {
  test("no change of the focus asks for a draw of the site: the write of the value draws it", async () => {
    const mod = await startedMod();

    // The focus starts and moves, the Model dialog opens in the band, the band collapses, the
    // dialog opens in the pane, the person closes the pane, and Esc ends the focus.
    await take(mod, [...OPEN_MODEL, "band-toggle", "return", "pane-close", "escape"]);
    const afterTheFocus = mod.repaints;
    // The key `f` changes fast mode: an action that is no call of the pane asks for one draw.
    await take(mod, ["statusline-focus", "right", "f"]);

    expect({ afterTheFocus, afterTheAction: mod.repaints }).toEqual({
      afterTheFocus: 0,
      afterTheAction: 1,
    });
  });
});
