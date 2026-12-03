import { describe, expect, test } from "bun:test";

import { forgetSlowFacts, newDrawState, noteTurnStep, noteWelcome } from "../draw";
import type { SiteProps } from "../draw";
import { statuslineRows } from "../layout";
import { leftPills } from "../pills-left";
import { rightPills } from "../pills-right";
import { readGates, readSession } from "../session-read";
import { statuslineTree } from "../tree";
import {
  ENGINE,
  NOW,
  ON,
  PROPS,
  RESET_5H,
  RESET_7D,
  ROOT,
  VALUE_CALLS,
  draw,
  elements,
  names,
  namesText,
  readAndDraw,
  readValues,
  standIn,
  textOf,
  working,
} from "./draw-stand-in";
import type { Node, StandIn, StandInCalls } from "./draw-stand-in";

// SPEC-010 R1 and R2, with a stand-in for the mods API (Testing Strategy, seam 2). The hook draws
// the tree of the layout when the gates of R1.2 hold, and answers `next(e)` when one fails. The
// stand-in is the typical session of `draw-stand-in.ts`: a person with no login and no account
// data; `account-pills.test.ts` has the other cases.
// A draw reads the session value, the host value and the account value (R16.1). `readAndDraw`
// first runs the session read, the gate read and the account read, as the timer of a session
// does, so the draw has the values of the session as the stand-in answers now.

/**
 * The tree that the layout gives for the inputs of the stand-in, built by hand. With no `effort`
 * the first turn gave no effort level, so the model pill has no effort segment.
 */
function expectedTree(effort?: string, props: SiteProps = PROPS): Node {
  const left = leftPills({
    directory: ROOT,
    repo: {
      root: ROOT,
      mainRoot: ROOT,
      branch: "feat/statusline-mod",
      revision: "0123456789abcdef0123456789abcdef01234567",
      defaultBranch: "main",
      remote: "git@github.com:example/brain.git",
      markers: [],
    },
    model: {
      id: "claude-fable-5-2",
      name: "Fable 5.2",
      effort: { turnStep: effort === undefined ? {} : { effort } },
      fast: false,
      weeklyPercent: 63,
    },
    options: ON,
    names,
  });
  const right = rightPills({
    context: { tokens: 286_000, window: 1_000_000, percent: 29 },
    rateLimits: [
      { kind: "five_hour", percentUsed: 42, resetsAt: RESET_5H },
      { kind: "seven_day", percentUsed: 63, resetsAt: RESET_7D },
    ],
    hasLogin: false,
    now: NOW,
    options: ON,
    names,
  });
  const rows = statuslineRows({ left, right, columns: props.columns, maxRows: props.maxRows });
  return statuslineTree(rows, elements);
}

describe("the draw at the StatusLine site (R1)", () => {
  test("with each gate open, the hook returns the tree of the layout", async () => {
    const state = newDrawState();
    noteTurnStep(state, { effort: "high" });
    const tree = await readAndDraw(standIn(), ON, PROPS, state);
    expect(tree).toEqual(expectedTree("high"));
    const text = textOf(tree);
    expect(text).toContain("brain");
    expect(text).toContain("feat/statusline-mod");
    expect(text).toContain("Fable 5.2");
    expect(text).toContain("high");
  });

  test("the width and the rows come from the props of the site (R4.1)", async () => {
    const state = newDrawState();
    noteTurnStep(state, { effort: "high" });
    const narrow: SiteProps = { ...PROPS, maxRows: 1, columns: 60 };
    expect(await readAndDraw(standIn(), ON, narrow, state)).toEqual(expectedTree("high", narrow));
  });

  test("with maxRows 0 the tree is an empty Box", async () => {
    const tree = await readAndDraw(standIn(), ON, { ...PROPS, maxRows: 0 });
    expect(tree).toEqual({ type: "Box", props: { flexDirection: "column", children: [] } });
  });
});

describe("the gates of R1.2: each one that fails gives next(e)", () => {
  test("the option statusline is off by default, and the hook then calls no API", async () => {
    const calls = standIn();
    expect(await draw(calls, {})).toBe(ENGINE);
    expect(await draw(calls, { statusline: "off" })).toBe(ENGINE);
    expect(calls.asked).toEqual([]);
  });

  test("a value of statusline that is not in its list counts as the default off", async () => {
    expect(await readAndDraw(standIn(), { statusline: true })).toBe(ENGINE);
  });

  test("a statusLine command in the settings", async () => {
    const command = { type: "command", command: "echo mine" };
    const calls = standIn({ statusLineSetting: () => Promise.resolve(command) });
    expect(await readAndDraw(calls)).toBe(ENGINE);
  });

  test("the text of a command, also an empty one, or a managed command", async () => {
    expect(await readAndDraw(standIn(), ON, { ...PROPS, text: "" })).toBe(ENGINE);
    expect(await readAndDraw(standIn(), ON, { ...PROPS, isManaged: true })).toBe(ENGINE);
  });

  test("a failed read of the statusLine setting counts as a command: the command wins", async () => {
    const calls = standIn({ statusLineSetting: () => Promise.reject(new Error("refused")) });
    expect(await readAndDraw(calls)).toBe(ENGINE);
  });

  test("screen reader mode (DEC-161)", async () => {
    expect(await readAndDraw(standIn({ isScreenReader: () => Promise.resolve(true) }))).toBe(
      ENGINE,
    );
  });

  test("a Claude Code version below 2.1.334 (DEC-147)", async () => {
    expect(await readAndDraw(standIn({ version: () => Promise.resolve("2.1.333") }))).toBe(ENGINE);
  });

  test("an unknown version draws (agent's choice 2)", async () => {
    const calls = standIn({ version: () => Promise.reject(new Error("no version")) });
    const tree = await readAndDraw(calls);
    expect(tree.type).toBe("Box");
  });

  test("an error in the draw goes to the debug log, and the hook gives next(e)", async () => {
    const calls = standIn();
    const broken: StandInCalls = {
      ...calls,
      getState: {
        ...calls.getState,
        statuslineHost: () => Promise.reject(new Error("broken")),
      },
    };
    expect(await readAndDraw(broken)).toBe(ENGINE);
    expect(calls.asked).toContain("log statusline draw: Error: broken");
  });
});

describe("the state values of a draw (R16.1, R16.5)", () => {
  test("a draw makes no call of the session read and of the gate read: it reads their state values", async () => {
    const calls = standIn();
    const state = newDrawState();
    noteTurnStep(state, { effort: "high" });
    await readValues(calls, state);
    const callsOfTheReads = calls.asked.length;

    const first = await draw(calls, ON, PROPS, state);
    const second = await draw(calls, ON, PROPS, state);

    expect(first).toEqual(expectedTree("high"));
    expect(second).toEqual(first);
    const askedInTheDraws = calls.asked.slice(callsOfTheReads);
    expect(askedInTheDraws.filter((name) => VALUE_CALLS.includes(name))).toEqual([]);
  });

  test("with no session value or no host value the draw gives next(e) while it has no last draw", async () => {
    const calls = standIn();
    const state = newDrawState();

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);
  });

  test("with no account value the draw gives next(e) while it has no last draw", async () => {
    const calls = standIn();
    const state = newDrawState();
    await Promise.all([readSession(state, calls, ON), readGates(state, calls, ON)]);

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);
  });

  test("while a value is absent the draw gives the tree of its last draw (agent's choice 78)", async () => {
    const calls = standIn();
    const state = newDrawState();
    const last = await readAndDraw(calls, ON, PROPS, state);

    // A stand-in `/clear` removes each state value.
    calls.host.clear();
    const afterTheClear = await draw(calls, ON, PROPS, state);
    await readValues(calls, newDrawState());
    const afterTheWrites = await draw(calls, ON, PROPS, state);

    expect(last.type).toBe("Box");
    expect(afterTheClear).toEqual(last);
    expect(afterTheWrites).toEqual(last);
  });

  test("after a draw that gave next(e) for a gate, an absent value gives next(e) too", async () => {
    const calls = standIn();
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);

    expect(await draw(calls, ON, { ...PROPS, text: "mine" }, state)).toBe(ENGINE);
    calls.host.clear();

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);
  });
});

describe("the reads of the inputs (R2, R2.1)", () => {
  test("the git facts are read again after 5 seconds, not at each draw", async () => {
    const calls = standIn();
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    calls.time += 4000;
    await readAndDraw(calls, ON, PROPS, state);
    expect(calls.asked.filter((name) => name.startsWith("vcs.detect"))).toHaveLength(1);
    calls.time += 1000;
    await readAndDraw(calls, ON, PROPS, state);
    expect(calls.asked.filter((name) => name.startsWith("vcs.detect"))).toHaveLength(2);
  });

  test("a change of the directory reads git again at once", async () => {
    let directory = ROOT;
    const calls = standIn({ cwd: () => Promise.resolve(directory) });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    directory = `${ROOT}/mod`;
    await readAndDraw(calls, ON, PROPS, state);
    expect(calls.asked.filter((name) => name.startsWith("vcs.detect"))).toEqual([
      `vcs.detect ${ROOT}`,
      `vcs.detect ${ROOT}/mod`,
    ]);
  });

  test("the read after 5 s runs beside the draw: the draw takes the last answer", async () => {
    let branch = "feat/statusline-mod";
    const calls = standIn({
      detect: () => Promise.resolve({ ...working, branch }),
    });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    branch = "fix/new-branch";
    calls.time += 5000;
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).toContain("feat/statusline-mod");
    // The read beside the draw ends before the next tick, a second later.
    await Bun.sleep(1);
    calls.time += 1000;
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).toContain("fix/new-branch");
  });

  test("a change of the model reads its name and its saved effort at once", async () => {
    let model = "claude-fable-5-2";
    const calls = standIn({
      model: () => Promise.resolve(model),
      modelLabel: () => Promise.resolve(model === "claude-fable-5-2" ? "Fable 5.2" : "Haiku 5.5"),
      savedSettings: () => Promise.resolve({ "claude-haiku-5-5": { effortLevel: "low" } }),
    });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    model = "claude-haiku-5-5";
    calls.time += 1000;
    const text = textOf(await readAndDraw(calls, ON, PROPS, state));
    expect(text).toContain("Haiku 5.5");
    expect(text).toContain("low");
  });

  test("after a change of a watched git file the next draw reads git at once", async () => {
    let branch = "feat/statusline-mod";
    const calls = standIn({ detect: () => Promise.resolve({ ...working, branch }) });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    branch = "fix/new-branch";
    forgetSlowFacts(state);
    calls.time += 1000;
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).toContain("fix/new-branch");
  });

  test("a failed read of the name list is tried again at the next draw", async () => {
    let reads = 0;
    const calls = standIn({
      nameListText: () => {
        reads += 1;
        return reads === 1 ? Promise.reject(new Error("busy")) : Promise.resolve(namesText);
      },
    });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    await readAndDraw(calls, ON, PROPS, state);
    await readAndDraw(calls, ON, PROPS, state);
    expect(reads).toBe(2);
  });

  test("the name list is read once", async () => {
    const calls = standIn();
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);
    calls.time += 10_000;
    await readAndDraw(calls, ON, PROPS, state);
    expect(calls.asked.filter((name) => name === "fs.read names")).toHaveLength(1);
  });

  test("a failed read of a fact leaves it out and the pills still draw", async () => {
    const calls = standIn({
      usage: () => Promise.reject(new Error("no usage")),
      modelLabel: () => Promise.reject(new Error("no label")),
      fastMode: () => Promise.reject(new Error("no config")),
    });
    const text = textOf(await readAndDraw(calls));
    expect(text).toContain("brain");
    expect(text).toContain("Claude");
  });
});

describe("the effort chain before the first turn (R2.3, DEC-151, DEC-187)", () => {
  test("the Welcome text gives the effort level", async () => {
    const state = newDrawState();
    noteWelcome(state, { model: "Fable 5.2 with xhigh effort", isLive: true });
    expect(textOf(await readAndDraw(standIn(), ON, PROPS, state))).toContain("xhigh");
  });

  test("a copy of the header (isLive false) is not the session's", async () => {
    const state = newDrawState();
    noteWelcome(state, { model: "Fable 5.2 with xhigh effort", isLive: false });
    const text = textOf(await readAndDraw(standIn(), ON, PROPS, state));
    expect(text).not.toContain("xhigh");
    expect(text).toContain("max");
  });

  test("with no Welcome text the saved setting of the model gives the effort level", async () => {
    expect(textOf(await readAndDraw(standIn()))).toContain("max");
  });

  test("with no Welcome text and no saved effort level the model pill shows medium", async () => {
    for (const savedSettings of [undefined, {}, { "claude-haiku-5-5": { effortLevel: "low" } }]) {
      const calls = standIn({ savedSettings: () => Promise.resolve(savedSettings) });
      expect(textOf(await readAndDraw(calls))).toContain("medium");
    }
  });

  test("from the first turn.step its typed value wins", async () => {
    const state = newDrawState();
    noteWelcome(state, { model: "Fable 5.2 with xhigh effort", isLive: true });
    noteTurnStep(state, { effort: "low" });
    const text = textOf(await readAndDraw(standIn(), ON, PROPS, state));
    expect(text).toContain("low");
    expect(text).not.toContain("xhigh");
  });

  test("a step of a subagent does not count", async () => {
    const state = newDrawState();
    noteTurnStep(state, { effort: "low", agentId: "a1" });
    expect(textOf(await readAndDraw(standIn(), ON, PROPS, state))).toContain("max");
  });

  test("a step with no effort level, or a number, gives no effort segment", async () => {
    const state = newDrawState();
    noteTurnStep(state, { effort: 12 });
    expect(await readAndDraw(standIn(), ON, PROPS, state)).toEqual(expectedTree());
  });
});

describe("the pull request number at the site (R7)", () => {
  const pushed = working.revision ?? "";
  const merge = "c85118e0000000000000000000000000000000bb";

  /** A stand-in whose made-up `git ls-remote` output has the open pull request 31 of the branch. */
  function withPullRequest(
    change: Partial<StandInCalls> = {},
  ): StandIn & { readonly argvs: string[][] } {
    const argvs: string[][] = [];
    const calls = standIn({
      run: (argv) => {
        argvs.push([...argv]);
        const stdout =
          argv[1] === "rev-parse"
            ? `${pushed}\n`
            : `${pushed}\trefs/pull/31/head\n${merge}\trefs/pull/31/merge\n`;
        return Promise.resolve({ exitCode: 0, stdout });
      },
      ...change,
    });
    return Object.assign(calls, { argvs });
  }

  test("the number of the open pull request shows after its read, which the draw does not wait for", async () => {
    const state = newDrawState();
    const calls = withPullRequest();
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).not.toContain("#31");
    await state.pullRequest?.reading;
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).toContain("#31");
    expect(calls.argvs.map((argv) => argv[1])).toEqual(["rev-parse", "ls-remote"]);
  });

  test("with statuslinePullRequest off the draw runs no read and shows no number", async () => {
    const state = newDrawState();
    const calls = withPullRequest();
    const off = { ...ON, statuslinePullRequest: "off" };
    await readAndDraw(calls, off, PROPS, state);
    await state.pullRequest?.reading;
    expect(textOf(await readAndDraw(calls, off, PROPS, state))).not.toContain("#31");
    expect(calls.argvs).toHaveLength(0);
  });

  test("a gate of R1.2 that fails runs no read", async () => {
    const state = newDrawState();
    const calls = withPullRequest({ isScreenReader: () => Promise.resolve(true) });
    expect(await readAndDraw(calls, ON, PROPS, state)).toBe(ENGINE);
    expect(calls.argvs).toHaveLength(0);
  });
});
