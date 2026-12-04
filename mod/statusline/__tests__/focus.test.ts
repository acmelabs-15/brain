import { describe, expect, test } from "bun:test";

import { FOCUS_ACTION } from "../../../scripts/statusline/setup/keybinding";
import type { SiteProps } from "../draw";
import { focusCommand, focusKey, newFocusState, toggleFocus } from "../focus";
import type { FocusFacts, FocusState, FocusStop } from "../focus";
import { ENGINE } from "./draw-stand-in";
import { SCREENS, focusNow, startedMod, take } from "./focus-reference";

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

describe("a key with Ctrl or Meta while the focus is on (R15.3, DEC-205)", () => {
  // The facts of a session in which each hint key can act: `t` turns the cut off, and `f` turns
  // fast mode on.
  const facts: FocusFacts = {
    directory: "/work/proj",
    directoryNameIsLong: true,
    directoryCutOptionOn: true,
    directoryCutOn: true,
    fastRow: false,
    modelId: "claude-opus-5-5",
    accountCanRunFastMode: true,
    testDialog: false,
    reducedMotion: false,
  };

  test("is no key of the focused pill: it gives no action, ends the focus and goes on to the prompt", () => {
    // Ctrl+F arrives as the key `f` with `ctrl` (RES-301). Each key here is a key of its pill.
    const keys = [
      ["model", "f", { ctrl: true }],
      ["directory", "t", { ctrl: true }],
      ["directory", "c", { meta: true }],
      ["directory", "right", { ctrl: true }],
      ["model", "return", { meta: true }],
      ["model", "escape", { ctrl: true }],
    ] as const;
    for (const [stop, key, modifiers] of keys) {
      const state = { ...focused(stop), facts };

      expect({ key, ...focusKey(state, key, modifiers) }).toEqual({
        key,
        taken: false,
        changed: true,
      });
      expect(state.stop).toBeUndefined();
    }
  });

  test("is no key of an open dialog: the dialog closes, the focus ends, and the key goes on to the prompt", () => {
    const state = { ...focused("model"), facts };
    focusKey(state, "return");
    const hadDialog = state.dialog !== undefined;

    expect(focusKey(state, "down", { ctrl: true })).toEqual({ taken: false, changed: true });
    expect({ hadDialog, dialog: state.dialog, stop: state.stop }).toEqual({
      hadDialog: true,
      dialog: undefined,
      stop: undefined,
    });
  });
});

describe("the focus while the mod does not draw (R1.2, agent's choice 41)", () => {
  // The `StatusLine` site of the reference at its screen of 210 by 60.
  const PROPS = SCREENS["full-210x60"]?.statusline as SiteProps;
  // A `statusLine` command of the managed settings: the mod then gives `next(e)`.
  const MANAGED_COMMAND: SiteProps = { ...PROPS, isManaged: true };

  test("the command does nothing after a draw that gave next(e)", async () => {
    const mod = await startedMod();
    mod.statuslineProps = MANAGED_COMMAND;

    expect(await mod.sites.statusline.draw()).toBe(ENGINE);
    await mod.host.settle();
    await take(mod, ["statusline-focus"]);
    const { stop } = await focusNow(mod);
    expect(stop).toBeUndefined();
  });

  test("a draw that gives next(e) ends the focus, so the mod takes no key", async () => {
    const mod = await startedMod();
    await take(mod, ["statusline-focus"]);
    mod.statuslineProps = MANAGED_COMMAND;

    expect(await mod.sites.statusline.draw()).toBe(ENGINE);
    await mod.host.settle();
    expect(focusKey(await focusNow(mod), "return")).toEqual({ taken: false, changed: false });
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
