import { describe, expect, test } from "bun:test";

import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import { elements as uiElements } from "../../ui/__tests__/stand-in";
import { dialogTree } from "../dialogs";
import { newDrawState } from "../draw";
import { drawBand, takeKey } from "../focus-hooks";
import type { BandDraw } from "../focus-hooks";
import { draw } from "./draw-stand-in";
import { REFERENCE_OPTIONS, RUNS, SCREENS, noRepaint, session, take } from "./focus-reference";
import type { Step } from "./focus-reference";

// SPEC-010 R15.5: what the hooks of the keyboard focus do at a draw of the band above the prompt,
// where the focus reference has no state. The tests call the functions of `focus-hooks.ts` that
// the hooks of `api.ts` call in a session, with the stand-in for the mods API (Testing Strategy,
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

/** A session of the run `main` after its first draw, with the recorder of its action calls. */
async function firstDraw() {
  const calls = session(RUNS.main.directory, RUNS.main.branch);
  const state = newDrawState();
  await draw(calls, REFERENCE_OPTIONS, statusline, state);
  const recorder = focusStandIn({ model: "opus", fastRow: true, directory: "/work/proj" });
  const repaints: string[] = [];
  /** What the `AbovePrompt` hook gives at a draw of a band; `undefined` is `next(e)`. */
  const bandDraw = (surface: string, isCollapsed: boolean) =>
    drawBand(
      state.focus,
      () => {
        repaints.push(surface);
      },
      bandOf(surface, isCollapsed),
      () => uiElements,
    );
  return { state, recorder, repaints, bandDraw };
}

describe("the band of a surface that is not the terminal (R15.5)", () => {
  // `AbovePrompt` is raised on every attached surface, such as the desktop app. Only the terminal
  // has the statusline, its keys and its dialogs.
  test("its draw between a collapse of the terminal band and Enter leaves the dialog in the pane", async () => {
    const { state, recorder, bandDraw } = await firstDraw();
    await take(state, OPEN_MODEL, recorder);
    bandDraw("terminal", true);

    bandDraw("desktop", false);
    await takeKey(state.focus, recorder, noRepaint, "return").done;

    expect({
      paneHasDialog: dialogTree(state.focus, pane, uiElements) !== undefined,
      calls: recorder.calls,
    }).toEqual({
      paneHasDialog: true,
      calls: [{ call: "ui.open", args: [expect.objectContaining({ id: PANE_ID })] }],
    });
  });

  test("its collapsed band does not close a dialog of the terminal band", async () => {
    const { state, recorder, repaints, bandDraw } = await firstDraw();
    await take(state, OPEN_MODEL, recorder);

    const other = bandDraw("desktop", true);
    const terminal = bandDraw("terminal", false);

    // The hook gives `next(e)` on the other surface, and the terminal keeps its dialog.
    expect({ other, terminalHasDialog: terminal !== undefined, repaints }).toEqual({
      other: undefined,
      terminalHasDialog: true,
      repaints: [],
    });
  });
});
