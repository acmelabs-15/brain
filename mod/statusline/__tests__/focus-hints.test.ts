import { describe, expect, test } from "bun:test";

import type { FocusCell } from "../../../scripts/statusline/golden/focus-file";
import { focusStandIn } from "../../../scripts/statusline/golden/focus-stand-in";
import { hintCells } from "../../ui/hints";
import type { HintName } from "../../ui/hints";
import { newDrawState } from "../draw";
import type { DrawState, SiteProps } from "../draw";
import { focusKey, focusStateOf } from "../focus";
import type { FocusState } from "../focus";
import { runFocusCommand, takeKey } from "../focus-hooks";
import type { AfterAction } from "../focus-hooks";
import { NOW, draw, readAndDraw, standIn, typicalFacts, working } from "./draw-stand-in";
import type { Node, SessionFacts, StandIn, StandInCalls } from "./draw-stand-in";

// SPEC-010 R15.4, R15.6 and R15.7: the hint row of the focused pill, and the keys `c`, `t` and
// `f`. The rows are the rows that the mod returns with the stand-in for the mods API (Testing
// Strategy, seam 2). An action of a key is plain data (seam 1). The hint rows of the focus
// reference, with the cut switches `off`, are in the replay of `focus-golden.test.ts`.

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
  const calls: Partial<StandInCalls> = {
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

/** The props of the `StatusLine` site in a terminal of 210 columns, as in the focus reference. */
const WIDE: SiteProps = { text: null, isManaged: false, columns: 206, maxRows: 5 };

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

/**
 * A test has no site to draw again after an action, and the steps of these tests make no call
 * that changes the session: each test draws the statusline itself.
 */
const NOTHING_AFTER: AfterAction = { readSession: () => {} };

/**
 * The tree that the mod draws after the steps, from the first draw of a session, which comes
 * after the session read and the gate read. Each step runs the function of `focus-hooks.ts` that
 * its hook calls, on the focus value of the session.
 */
async function drawAfter(
  calls: StandIn,
  steps: readonly Step[],
  draws: { readonly options?: Record<string, unknown>; readonly props?: SiteProps } = {},
  state: DrawState = newDrawState(),
): Promise<Node> {
  const { options = ON, props = WIDE } = draws;
  const recorder = focusStandIn({ model: "opus", fastRow: true, directory: "/work/proj" });
  const hooks = { ...calls, ...recorder };
  await readAndDraw(calls, options, props, state);
  await calls.host.settle();
  for (const step of steps) {
    await (step === "statusline-focus"
      ? runFocusCommand(state, hooks)
      : takeKey(state, hooks, NOTHING_AFTER, step));
  }
  const tree = await draw(calls, options, props, state);
  await calls.host.settle();
  return tree;
}

/** The focus value of a session as a focus state, for a key as plain logic (seam 1). */
async function focusOf(calls: StandIn): Promise<FocusState> {
  const { value } = await calls.readFocus();
  return focusStateOf(value);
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

describe("the key c on the directory pill (R15.6)", () => {
  test("gives the action that copies the path of the directory", async () => {
    const calls = session();
    await drawAfter(calls, ["statusline-focus"]);

    expect(focusKey(await focusOf(calls), "c")).toEqual({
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
      actions.push(focusKey(await focusOf(calls), "t"));
      // The value of the session, as `$.state` holds it after the action of the key.
      calls.facts = { ...calls.facts, sessionDirectoryCut: value };
      texts.push(pillRowText(await draw(calls, NO_REPO, WIDE, state)));
      // The write of the facts that the draw learned: the cut is on or off now.
      await calls.host.settle();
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

  test("with the fixed cut off in the options the pill shows the full name, also with the value on of the session (agent's choice 103)", async () => {
    const calls = session({ directory: LONG_NAME });
    // The value that a second `t`, the timer or `/clear` left while the option was `on`.
    calls.facts = { ...calls.facts, sessionDirectoryCut: "on" };
    const cutOff = { ...NO_REPO, statuslineDirectoryCut: "off" };

    const tree = await drawAfter(calls, [], { options: cutOff });

    expect(pillRowText(tree)).toContain(` ${LONG_NAME} `);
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

  test("with the fixed cut off in the options, its hint does not show for a long name (DEC-207)", async () => {
    const calls = session({ directory: LONG_NAME });
    const cutOff = { ...ON, statuslineDirectoryCut: "off" };

    const tree = await drawAfter(calls, ["statusline-focus"], { options: cutOff });

    expect(hintRowText(tree)).toBe(hintText(["open", "copy", "close", "toggle"]));
  });
});

describe("the key f on the model pill (R15.4, R15.7, DEC-190, DEC-193)", () => {
  /** The hint row of the focused model pill in a session, and what the key `f` gives there. */
  async function modelPillIn(calls: StandIn): Promise<{ hints: string; key: unknown }> {
    const tree = await drawAfter(calls, ["statusline-focus", "right"]);
    return { hints: hintRowText(tree), key: focusKey(await focusOf(calls), "f") };
  }

  // An account with a login whose usage credits are all used: it cannot run fast mode (DEC-190).
  const noCreditsLeft: SessionFacts = {
    ...typicalFacts,
    hasLogin: true,
    data: { usage: {}, credits: { answeredAt: NOW, figures: { leftUsd: 0 } } },
  };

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

    const usable = await modelPillIn(session());
    expect(usable.hints).toBe(withF);
    expect(await modelPillIn(session({ fastRow: null }))).toEqual(nothing);
    expect(await modelPillIn(session({ model: ["claude-haiku-5-5", "Haiku 5.5"] }))).toEqual(
      nothing,
    );
    expect(await modelPillIn(session({}, noCreditsLeft))).toEqual(nothing);
  });

  test("while fast mode is on and the account cannot run it, the hint shows and the key turns fast mode off", async () => {
    // The person has no other way out of a setting that cannot work (DEC-193).
    expect(await modelPillIn(session({ fastRow: true }, noCreditsLeft))).toEqual({
      hints: hintText(["open", "fastMode", "close", "toggle"]),
      key: {
        taken: true,
        changed: false,
        actions: [{ call: "config.set", key: "fast", value: false }],
      },
    });
  });
});

describe("the focus stop that the draw shows as focused (R15.2, R15.3, agent's choice 61)", () => {
  test("with statuslineDirectory off, the model pill has the focus for the draw and for the keys", async () => {
    const calls = session();
    const tree = await drawAfter(calls, ["statusline-focus"], {
      options: { ...ON, statuslineDirectory: "off" },
    });

    expect(hintRowText(tree)).toBe(hintText(["open", "fastMode", "close", "toggle"]));
    expect(focusKey(await focusOf(calls), "f")).toEqual({
      taken: true,
      changed: false,
      actions: [{ call: "config.set", key: "fast", value: true }],
    });
    // `c` is a hint key of the directory pill, which does not show: it is a key as each other.
    expect(focusKey(await focusOf(calls), "c")).toEqual({ taken: false, changed: true });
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

  test("with two pill rows: the hint row shows under the last pill row, from the left edge; the empty row after it goes first, then the empty row above it (DEC-203)", async () => {
    // At 80 columns the right group has a row of its own (R4.3), while `maxRows` is 4 or more.
    const narrow = { ...WIDE, columns: 80 };
    const kinds: Record<number, string[]> = {};
    const hintRows: Record<number, string> = {};
    for (const maxRows of [6, 5, 4, 3, 2, 1, 0]) {
      const tree = await drawAfter(session(), ["statusline-focus"], {
        props: { ...narrow, maxRows },
      });
      kinds[maxRows] = kindsOf(tree);
      hintRows[maxRows] = hintRowText(tree);
    }

    expect(kinds).toEqual({
      6: ["pills", "empty", "pills", "empty", "hints", "empty"],
      5: ["pills", "empty", "pills", "empty", "hints"],
      4: ["pills", "empty", "pills", "hints"],
      // Under 4 rows the layout has one pill row (R4.6), and its rules hold.
      3: ["pills", "empty", "hints"],
      2: ["pills", "hints"],
      1: ["pills"],
      0: [],
    });
    // The first cell of the hint row is the first cell of the first hint.
    const hints = hintText(["open", "copy", "close", "toggle"]);
    expect([hintRows[5], hintRows[4]]).toEqual([hints, hints]);
  });
});
