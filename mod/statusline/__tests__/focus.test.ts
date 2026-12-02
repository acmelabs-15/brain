import { describe, expect, test } from "bun:test";

import { FOCUS_ACTION } from "../../../scripts/statusline/setup/keybinding";
import { newDrawState } from "../draw";
import type { DrawCalls, SiteProps } from "../draw";
import { focusCommand, focusKey, newFocusState, toggleFocus } from "../focus";
import type { FocusState, FocusStop } from "../focus";
import { ENGINE, draw } from "./draw-stand-in";
import { REFERENCE_OPTIONS, RUNS, SCREENS, session } from "./focus-reference";

// SPEC-010 R15.1 to R15.3: the keyboard focus of the statusline. The command `statusline-focus`
// starts and ends it, and Left and Right move it between its two focus stops. The focus state is
// plain logic (Testing Strategy, seam 1). The pill rows with the focus, where each pill without
// the focus is dim, are in the replay of `focus-golden.test.ts` (seam 2).

/** The focus state of a mod that drew its rows with both focus stops. */
function drawing(): FocusState {
  return { ...newFocusState(), draws: true, shown: ["directory", "model"] };
}

/** The same state with the focus on a focus stop. */
function focused(stop: FocusStop = "directory"): FocusState {
  return { ...drawing(), stop };
}

describe("the command statusline-focus (R15.1)", () => {
  test("has the name that the key binding of the setup runs (R11.8)", () => {
    expect(FOCUS_ACTION).toBe(`command:${focusCommand}`);
  });

  test("starts the focus on the directory pill", () => {
    const state = drawing();

    expect(toggleFocus(state)).toBe(true);
    expect(state.stop).toBe("directory");
  });

  test("ends the focus at its second run", () => {
    const state = drawing();
    toggleFocus(state);

    expect(toggleFocus(state)).toBe(true);
    expect(state.stop).toBeUndefined();
  });

  test("does nothing while the mod does not draw (R1.2, agent's choice 41)", () => {
    const state = newFocusState();

    expect(toggleFocus(state)).toBe(false);
    expect(state.stop).toBeUndefined();
  });
});

describe("the keys while the focus is on (R15.2, R15.3)", () => {
  test("Right and Left move the focus between the directory pill and the model pill", () => {
    const state = focused("directory");

    expect(focusKey(state, "right")).toEqual({ taken: true, changed: true });
    expect(state.stop).toBe("model");
    expect(focusKey(state, "left")).toEqual({ taken: true, changed: true });
    expect(state.stop).toBe("directory");
  });

  test("Esc ends the focus and does not go on to the prompt", () => {
    const state = focused("model");

    expect(focusKey(state, "escape")).toEqual({ taken: true, changed: true });
    expect(state.stop).toBeUndefined();
  });

  test("each other key ends the focus and goes on to the prompt", () => {
    // A letter, a digit, a key with a name, and the hint key of the other focus stop.
    for (const key of ["x", "7", "up", "tab", "backspace", "f"]) {
      const state = focused("directory");

      expect({ key, ...focusKey(state, key) }).toEqual({ key, taken: false, changed: true });
      expect(state.stop).toBeUndefined();
    }
  });

  test("Enter does not go on to the prompt, and the focus stays", () => {
    const state = focused("model");

    expect(focusKey(state, "return")).toEqual({ taken: true, changed: false });
    expect(state.stop).toBe("model");
  });

  test("the hint keys of the focused pill do not go on to the prompt, and the focus stays", () => {
    // The table "Keys, actions and hint words" of RES-303: `c` and `t` on the directory pill,
    // `f` on the model pill. The prototype reads a key in lower case.
    const keys = [
      ["directory", "c"],
      ["directory", "t"],
      ["directory", "C"],
      ["model", "f"],
    ] as const;
    for (const [stop, key] of keys) {
      const state = focused(stop);

      expect({ key, ...focusKey(state, key) }).toEqual({ key, taken: true, changed: false });
      expect(state.stop).toBe(stop);
    }
  });
});

/** The session of the run `main` of the focus reference. */
function referenceSession(): DrawCalls {
  return session(RUNS.main.directory, RUNS.main.branch);
}

describe("the focus while the mod does not draw (R1.2, agent's choice 41)", () => {
  // The `StatusLine` site of the reference at its screen of 210 by 60.
  const PROPS = SCREENS["full-210x60"]?.statusline as SiteProps;
  // A `statusLine` command that prints nothing gives the text "": the mod then gives `next(e)`.
  const COMMAND_SET: SiteProps = { ...PROPS, text: "" };

  test("the command does nothing after a draw that gave next(e)", async () => {
    const calls = referenceSession();
    const state = newDrawState();
    await draw(calls, REFERENCE_OPTIONS, PROPS, state);

    expect(await draw(calls, REFERENCE_OPTIONS, COMMAND_SET, state)).toBe(ENGINE);
    expect(toggleFocus(state.focus)).toBe(false);
    expect(state.focus.stop).toBeUndefined();
  });

  test("a draw that gives next(e) ends the focus, so the mod takes no key", async () => {
    const calls = referenceSession();
    const state = newDrawState();
    await draw(calls, REFERENCE_OPTIONS, PROPS, state);
    toggleFocus(state.focus);

    expect(await draw(calls, REFERENCE_OPTIONS, COMMAND_SET, state)).toBe(ENGINE);
    expect(focusKey(state.focus, "return")).toEqual({ taken: false, changed: false });
  });
});

describe("the keys while the focus is off (R15.3)", () => {
  test("each key goes on to the prompt, Esc and Enter too", () => {
    for (const key of ["escape", "return", "left", "right", "c"]) {
      const state = drawing();

      expect({ key, ...focusKey(state, key) }).toEqual({ key, taken: false, changed: false });
      expect(state.stop).toBeUndefined();
    }
  });
});
