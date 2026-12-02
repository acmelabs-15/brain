import { describe, expect, test } from "bun:test";

import { focusStateIds, loadFocusState } from "../../../scripts/statusline/golden/focus-file";
import type {
  FocusCell,
  FocusState as ReferenceState,
} from "../../../scripts/statusline/golden/focus-file";
import { hintCells } from "../../ui/hints";
import type { HintName } from "../../ui/hints";
import { newDrawState } from "../draw";
import type { DrawCalls, DrawState, SiteProps } from "../draw";
import { focusKey, toggleFocus } from "../focus";
import { NOW, draw, standIn, typicalFacts, working } from "./draw-stand-in";
import type { Node, SessionFacts, StandIn } from "./draw-stand-in";

// SPEC-010 R15.4, R15.6 and R15.7: the hint row of the focused pill, and the keys `c`, `t` and
// `f`. The rows are the rows that the mod returns with the stand-in for the mods API (Testing
// Strategy, seam 2). An action of a key is plain data (seam 1).

/** The folder that holds the directory of a session: a state of the reference has the name only. */
const ROOT = "/work";

/** What a test changes in the session of the run `main` of the focus reference. */
type Session = {
  /** The name of the directory of the session. */
  readonly directory?: string;
  readonly branch?: string;
  /** `$.session.model()` and its label. */
  readonly model?: readonly [id: string, label: string];
  /** The value of the `fast` row of `$.config.list()`; `null` with no row. */
  readonly fastRow?: boolean | null;
};

/**
 * A session as the runs of the focus reference have it: a git repo with no remote, a model with
 * no effort level from a source, an empty context of 1M tokens, no usage limit and no login.
 */
function session(change: Session = {}, facts: SessionFacts = typicalFacts): StandIn {
  const project = `${ROOT}/${change.directory ?? "proj"}`;
  const [modelId, modelLabel] = change.model ?? ["claude-opus-5-5", "Opus 5.5"];
  const { fastRow = false } = change;
  const calls: Partial<DrawCalls> = {
    cwd: () => Promise.resolve(project),
    model: () => Promise.resolve(modelId),
    modelLabel: () => Promise.resolve(modelLabel),
    savedSettings: () => Promise.resolve({}),
    usage: () => Promise.resolve({ context: { tokens: 0, window: 1_000_000 }, rateLimits: [] }),
    fastMode: () => Promise.resolve(fastRow ?? undefined),
    detect: () =>
      Promise.resolve({
        ...working,
        root: project,
        mainRoot: project,
        branch: change.branch ?? "feat/statusline-focus",
        remote: null,
      }),
    kind: (file) => Promise.resolve(file === `${project}/.git` ? "dir" : undefined),
  };
  return standIn(calls, facts);
}

/** The option `statusline` alone: each other option has its default, so the fixed cuts are on. */
const ON = { statusline: "on" };

// The pill rows of the reference have no fixed cut, so the three cut switches are `off`
// (R15.11, agent's choice 35).
const REFERENCE_OPTIONS = {
  ...ON,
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

const WIDE = SITE_PROPS["full-210x60"] as SiteProps;

/** The cells of each row of a tree of the mod, as the reference holds a cell. */
function rowsOf(tree: Node): FocusCell[][] {
  return (tree.props.children as Node[]).map((row) =>
    (row.props.children as Node[]).flatMap((text) => {
      const { color, backgroundColor, dimColor, children } = text.props;
      return [...(children as string)].map((char): FocusCell => ({
        char,
        ...(typeof color === "string" ? { fg: color } : {}),
        ...(typeof backgroundColor === "string" ? { bg: backgroundColor } : {}),
        ...(dimColor === true ? { dim: true } : {}),
      }));
    }),
  );
}

/** A step of a person at the prompt: the command of the focus, or a key as `ui.key` names it. */
type Step = "statusline-focus" | "right";

/** The tree that the mod draws after the steps, from the first draw of a session. */
async function drawAfter(
  calls: DrawCalls,
  steps: readonly Step[],
  draws: { readonly options?: Record<string, unknown>; readonly props?: SiteProps } = {},
  state: DrawState = newDrawState(),
): Promise<Node> {
  const { options = ON, props = WIDE } = draws;
  await draw(calls, options, props, state);
  for (const step of steps) {
    if (step === "statusline-focus") {
      toggleFocus(state.focus);
    } else {
      focusKey(state.focus, step);
    }
  }
  return draw(calls, options, props, state);
}

/** The rows of the statusline block of a state, without the cells of Claude Code at each side. */
function referenceRows(state: ReferenceState): FocusCell[][] {
  const block = state.blocks.find((entry) => entry.site === "statusline");
  return (block?.rows ?? []).map((row) => row.filter((cell) => cell !== null));
}

/** What each row of a tree is: a pill row, an empty row or the hint row. */
function kindsOf(tree: Node): string[] {
  return rowsOf(tree).map((cells) => {
    if (cells.some((cell) => cell.bg !== undefined)) {
      return "pills";
    }
    return cells.length === 1 && cells[0]?.char === "\u{2800}" ? "empty" : "hints";
  });
}

/** The text of the first row of a tree: the pill row. */
function pillRowText(tree: Node): string {
  return (rowsOf(tree)[0] ?? []).map((cell) => cell.char).join("");
}

/** The text of the hint row of a tree: the one row in the color of the hints, or no text. */
function hintRowText(tree: Node): string {
  const row = rowsOf(tree).find((cells) => cells[0]?.fg === "#7f848e") ?? [];
  return row.map((cell) => cell.char).join("");
}

/** The text of a hint row with the listed hints, as `Hints` of `mod/ui` draws it. */
function hintText(hints: readonly HintName[]): string {
  return hintCells({ hints })
    .map((cell) => cell.char)
    .join("");
}

describe("the rows of the pill hints in the focus reference (R15.4, R15.11, DEC-185)", () => {
  /** The session of each run of the reference. */
  const runs: Readonly<Record<string, Session>> = {
    main: {},
    nofast: { fastRow: null },
    longname: { directory: "a-directory-with-a-long-name", branch: "main" },
    haiku: { model: ["claude-haiku-5-5", "Haiku 5.5"] },
  };
  /** The states with the hint row of a pill, each with the steps that give it. */
  const states: readonly (readonly [run: string, state: string, steps: readonly Step[]])[] = [
    ["main", "focus-directory", ["statusline-focus"]],
    ["main", "focus-model", ["statusline-focus", "right"]],
    ["nofast", "focus-model", ["statusline-focus", "right"]],
    ["longname", "focus-directory", ["statusline-focus"]],
    ["haiku", "focus-model", ["statusline-focus", "right"]],
  ];
  const references = focusStateIds().map((id) => loadFocusState(id));
  /** The one state of a run with a name at a screen. */
  function reference(run: string, name: string, screen: string): ReferenceState {
    const found = references.filter(
      (state) =>
        state.run === run &&
        state.state === name &&
        `${state.renderer}-${state.screen.columns}x${state.screen.rows}` === screen,
    );
    expect({ run, name, screen, states: found.length }).toEqual({ run, name, screen, states: 1 });
    return found[0] as ReferenceState;
  }

  for (const [screen, props] of Object.entries(SITE_PROPS)) {
    for (const [run, name, steps] of states) {
      test(`${run}, ${name} at ${screen}: the pill row, an empty row, the hint row and an empty row`, async () => {
        const tree = await drawAfter(session(runs[run]), steps, {
          options: REFERENCE_OPTIONS,
          props,
        });
        // The screen has a blank cell where a row of the mod ends before the width of the site.
        const rows = rowsOf(tree).map((cells) => [
          ...cells,
          ...Array.from({ length: props.columns - cells.length }, () => ({ char: " " })),
        ]);

        expect(rows).toEqual(referenceRows(reference(run, name, screen)));
      });
    }
  }
});

describe("the key c on the directory pill (R15.6)", () => {
  test("gives the action that copies the path of the directory", async () => {
    const state = newDrawState();
    await drawAfter(session(), ["statusline-focus"], {}, state);

    expect(focusKey(state.focus, "c")).toEqual({
      taken: true,
      changed: false,
      actions: [{ call: "ui.copy", text: "/work/proj" }],
    });
  });
});

describe("the key t on the directory pill (R15.6, agent's choices 31 and 42)", () => {
  // The name takes 28 cells, and the default length of the fixed cut is 20 cells.
  const LONG_NAME = "a-directory-with-a-long-name";
  // With no repo pill, the row shows the name of the directory one time.
  const NO_REPO = { ...ON, statuslineRepo: "off" };

  test("cuts a long name and shows it in full again, with a value of the session", async () => {
    const calls = session({ directory: LONG_NAME });
    const state = newDrawState();
    const actions: unknown[] = [];

    const tree = await drawAfter(calls, ["statusline-focus"], { options: NO_REPO }, state);
    const texts = [pillRowText(tree)];
    for (const value of ["off", "on"] as const) {
      actions.push(focusKey(state.focus, "t"));
      // The value of the session, as `$.state` holds it after the action of the key.
      calls.facts = { ...calls.facts, sessionDirectoryCut: value };
      texts.push(pillRowText(await draw(calls, NO_REPO, WIDE, state)));
    }

    const t = { call: "state.set", key: "statuslineSessionDirectoryCut" };
    expect(actions).toEqual([
      { taken: true, changed: false, actions: [{ ...t, value: "off" }] },
      { taken: true, changed: false, actions: [{ ...t, value: "on" }] },
    ]);
    expect(texts[0]).toContain(" a-directory-with-a-… ");
    expect(texts[1]).toContain(` ${LONG_NAME} `);
    expect(texts[2]).toContain(" a-directory-with-a-… ");
  });

  test("its hint shows only while the name is longer than its cut length, with the cut on or off", async () => {
    const withT = hintText(["open", "copy", "truncate", "close", "toggle"]);
    const withoutT = hintText(["open", "copy", "close", "toggle"]);
    const hintRowFor = async (directory: string, sessionCut?: "off"): Promise<string> => {
      const calls = session({ directory });
      if (sessionCut !== undefined) {
        calls.facts = { ...calls.facts, sessionDirectoryCut: sessionCut };
      }
      return hintRowText(await drawAfter(calls, ["statusline-focus"]));
    };

    expect(await hintRowFor(LONG_NAME)).toBe(withT);
    // `t` showed the name in full: its hint stays, so that `t` can cut the name again.
    expect(await hintRowFor(LONG_NAME, "off")).toBe(withT);
    // 21 cells are more than the cut length, and 20 cells are not.
    expect(await hintRowFor("a-directory-21-cells-")).toBe(withT);
    expect(await hintRowFor("a-directory-20-cells")).toBe(withoutT);
  });
});

describe("the key f on the model pill (R15.4, R15.7, DEC-190)", () => {
  /** The hint row of the focused model pill in a session, and what the key `f` gives there. */
  async function modelPillIn(calls: StandIn): Promise<{ hints: string; key: unknown }> {
    const state = newDrawState();
    const tree = await drawAfter(calls, ["statusline-focus", "right"], {}, state);
    return { hints: hintRowText(tree), key: focusKey(state.focus, "f") };
  }

  test("turns fast mode on, and off while it is on, with the fast row of /config", async () => {
    const off = await modelPillIn(session({ fastRow: false }));
    const on = await modelPillIn(session({ fastRow: true }));

    const f = { taken: true, changed: false };
    expect(off.key).toEqual({ ...f, actions: [{ call: "config.set", key: "fast", value: true }] });
    expect(on.key).toEqual({ ...f, actions: [{ call: "config.set", key: "fast", value: false }] });
  });

  test("its hint shows only where it can act, and the key does nothing where its hint does not show", async () => {
    const withF = hintText(["open", "fastMode", "close", "toggle"]);
    // The mod takes the key, so the prompt does not get it, and it gives no action.
    const nothing = {
      hints: hintText(["open", "close", "toggle"]),
      key: { taken: true, changed: false },
    };
    // An account with a login whose usage credits are all used (R15.7, DEC-190).
    const noCreditsLeft: SessionFacts = {
      ...typicalFacts,
      hasLogin: true,
      data: { usage: {}, credits: { answeredAt: NOW, figures: { leftUsd: 0 } } },
    };

    const usable = await modelPillIn(session());
    expect(usable.hints).toBe(withF);
    expect(await modelPillIn(session({ fastRow: null }))).toEqual(nothing);
    expect(await modelPillIn(session({ model: ["claude-haiku-5-5", "Haiku 5.5"] }))).toEqual(
      nothing,
    );
    expect(await modelPillIn(session({}, noCreditsLeft))).toEqual(nothing);
  });
});

describe("the focus stop that the draw shows as focused (R15.2, R15.3, agent's choice 61)", () => {
  test("with statuslineDirectory off, the model pill has the focus for the draw and for the keys", async () => {
    const state = newDrawState();
    const tree = await drawAfter(
      session(),
      ["statusline-focus"],
      { options: { ...ON, statuslineDirectory: "off" } },
      state,
    );

    expect(hintRowText(tree)).toBe(hintText(["open", "fastMode", "close", "toggle"]));
    expect(focusKey(state.focus, "f")).toEqual({
      taken: true,
      changed: false,
      actions: [{ call: "config.set", key: "fast", value: true }],
    });
    // `c` is a hint key of the directory pill, which does not show: it is a key as each other.
    expect(focusKey(state.focus, "c")).toEqual({ taken: false, changed: true });
  });
});

describe("the rows with the focus for each maxRows (R15.4)", () => {
  test("with one pill row: 4 rows, then the last empty row goes, then the hint row takes the place of the empty row, then only the pill row shows", async () => {
    const kinds: Record<number, string[]> = {};
    for (const maxRows of [5, 4, 3, 2, 1, 0]) {
      const tree = await drawAfter(session(), ["statusline-focus"], {
        props: { ...WIDE, maxRows },
      });
      kinds[maxRows] = kindsOf(tree);
    }

    expect(kinds).toEqual({
      5: ["pills", "empty", "hints", "empty"],
      4: ["pills", "empty", "hints", "empty"],
      3: ["pills", "empty", "hints"],
      2: ["pills", "hints"],
      1: ["pills"],
      0: [],
    });
  });

  test("with two pill rows: the hint row comes after the first pill row and its empty row", async () => {
    // At 80 columns the right group has a row of its own (R4.3).
    const narrow = { ...WIDE, columns: 80 };
    const five = await drawAfter(session(), ["statusline-focus"], { props: narrow });
    const four = await drawAfter(session(), ["statusline-focus"], {
      props: { ...narrow, maxRows: 4 },
    });

    expect(kindsOf(five)).toEqual(["pills", "empty", "hints", "empty", "pills"]);
    // With 4 rows the hint row takes the place of the empty row, as the prototype's `focusRows` has it.
    expect(kindsOf(four)).toEqual(["pills", "hints", "empty", "pills"]);
  });
});
