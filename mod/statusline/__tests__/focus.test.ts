import { describe, expect, test } from "bun:test";

import { focusStateIds, loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type {
  FocusCell,
  FocusState as ReferenceState,
} from "../../../scripts/statusline/golden/focus-file";
import { FOCUS_ACTION } from "../../../scripts/statusline/setup/keybinding";
import { newDrawState } from "../draw";
import type { SiteProps } from "../draw";
import { focusCommand, focusKey, newFocusState, toggleFocus } from "../focus";
import type { FocusState, FocusStop } from "../focus";
import { ENGINE, draw, standIn, working } from "./draw-stand-in";
import type { Node, StandIn } from "./draw-stand-in";

// SPEC-010 R15.1 to R15.3: the keyboard focus of the statusline. The command `statusline-focus`
// starts and ends it, Left and Right move it between its two focus stops, and each pill without
// the focus is dim. The focus state is plain logic (Testing Strategy, seam 1); the pill rows are
// the rows that the mod returns with the stand-in for the mods API (seam 2).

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

// The session of the run `main` of the focus reference: the directory `proj`, a git repo with no
// remote on the branch `feat/statusline-focus`, Opus 5.5 with no effort level from a source, an
// empty context of 1M tokens, and no usage limit. A state of the reference holds the name of the
// directory only, so the folder above it is made up.
const PROJECT = "/work/proj";

function referenceSession(): StandIn {
  return standIn({
    cwd: () => Promise.resolve(PROJECT),
    model: () => Promise.resolve("claude-opus-5-5"),
    modelLabel: () => Promise.resolve("Opus 5.5"),
    savedSettings: () => Promise.resolve({}),
    usage: () => Promise.resolve({ context: { tokens: 0, window: 1_000_000 }, rateLimits: [] }),
    detect: () =>
      Promise.resolve({
        ...working,
        root: PROJECT,
        mainRoot: PROJECT,
        branch: "feat/statusline-focus",
        remote: null,
      }),
    kind: (file) => Promise.resolve(file === `${PROJECT}/.git` ? "dir" : undefined),
  });
}

// The pill rows of the reference have no fixed cut, so the three cut switches are `off`
// (R15.11, agent's choice 35).
const REFERENCE_OPTIONS = {
  statusline: "on",
  statuslineDirectoryCut: "off",
  statuslineRepoCut: "off",
  statuslineRepoBranchCut: "off",
};

/**
 * The props of the `StatusLine` site at each screen of the reference. A state does not hold them:
 * they are from the run logs of the prototype (agent's choice 53).
 */
const SITE_PROPS: Readonly<Record<string, SiteProps>> = {
  "full-210x60": { text: null, isManaged: false, columns: 206, maxRows: 5 },
  "full-160x44": { text: null, isManaged: false, columns: 156, maxRows: 5 },
  "classic-210x60": { text: null, isManaged: false, columns: 206, maxRows: 5 },
};

/** The cells of the first row of a tree of the mod, as the reference holds a cell. */
function pillRowOf(tree: Node, width: number): FocusCell[] {
  const [row] = tree.props.children as Node[];
  const cells = ((row?.props.children ?? []) as Node[]).flatMap((text) => {
    const { color, backgroundColor, dimColor, children } = text.props;
    return [...(children as string)].map((char): FocusCell => ({
      char,
      ...(typeof color === "string" ? { fg: color } : {}),
      ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
      ...(dimColor === true ? { dim: true } : {}),
    }));
  });
  // The screen has a blank cell where a row of the mod ends before the width of the site.
  return [...cells, ...Array.from({ length: width - cells.length }, () => ({ char: " " }))];
}

/**
 * The pill row of a state of the reference: the first row of its statusline block, without the
 * cells of Claude Code at each side, which are not compared.
 */
function referencePillRow(state: ReferenceState): FocusCell[] {
  const block = state.blocks.find((entry) => entry.site === "statusline");
  const [row = []] = block?.rows ?? [];
  return row.filter((cell) => cell !== null);
}

/** A step of a person at the prompt: the command of the focus, or a key as `ui.key` names it. */
type Step = "statusline-focus" | "right" | "escape";

/** The pill row that the mod draws at a screen after the steps, from the first draw of a session. */
async function pillRowAfter(screen: string, steps: readonly Step[]): Promise<FocusCell[]> {
  const props = SITE_PROPS[screen] as SiteProps;
  const calls = referenceSession();
  const state = newDrawState();
  await draw(calls, REFERENCE_OPTIONS, props, state);
  for (const step of steps) {
    if (step === "statusline-focus") {
      toggleFocus(state.focus);
    } else {
      focusKey(state.focus, step);
    }
  }
  return pillRowOf(await draw(calls, REFERENCE_OPTIONS, props, state), props.columns);
}

describe("the pill rows of the focus reference (R15.2, DEC-185)", () => {
  const states = focusStateIds()
    .map((id) => loadFocusState(id))
    .filter((state) => state.run === "main");
  /** The one state with a name at a screen, such as `focus-model` at `full-160x44`. */
  function reference(name: string, screen: string): ReferenceState {
    const found = states.filter(
      (state) =>
        state.state === name &&
        `${state.renderer}-${state.screen.columns}x${state.screen.rows}` === screen,
    );
    expect({ name, screen, states: found.length }).toEqual({ name, screen, states: 1 });
    return found[0] as ReferenceState;
  }

  for (const screen of Object.keys(SITE_PROPS)) {
    test(`focus-directory at ${screen}: the directory pill keeps its colors, each other pill is dim`, async () => {
      expect(await pillRowAfter(screen, ["statusline-focus"])).toEqual(
        referencePillRow(reference("focus-directory", screen)),
      );
    });

    test(`focus-model at ${screen}: Right gives the model pill the focus`, async () => {
      expect(await pillRowAfter(screen, ["statusline-focus", "right"])).toEqual(
        referencePillRow(reference("focus-model", screen)),
      );
    });

    test(`focus-esc-idle at ${screen}: after Esc no pill is dim`, async () => {
      expect(await pillRowAfter(screen, ["statusline-focus", "right", "escape"])).toEqual(
        referencePillRow(reference("focus-esc-idle", screen)),
      );
    });
  }
});

describe("the focus while the mod does not draw (R1.2, agent's choice 41)", () => {
  // A `statusLine` command that prints nothing gives the text "": the mod then gives `next(e)`.
  const PROPS = SITE_PROPS["full-210x60"] as SiteProps;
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
