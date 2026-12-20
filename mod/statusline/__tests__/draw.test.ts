import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import { repoAtom } from "../atoms";
import { newDrawState } from "../draw";
import type { SiteProps } from "../draw";
import { readGit } from "../git";
import type { GitWorkingCopy } from "../git";
import { statuslineRows } from "../layout";
import { leftPills } from "../pills-left";
import { rightPills } from "../pills-right";
import { readRepoPullRequest } from "../pull-request";
import { readGates, readSession, startValues } from "../session-read";
import { statuslineTree } from "../tree";
import {
  DRAW_CALLS,
  ENGINE,
  NOW,
  ON,
  PROPS,
  RESET_5H,
  RESET_7D,
  ROOT,
  draw,
  elements,
  names,
  namesText,
  readAndDraw,
  readValues,
  standIn,
  textOf,
  typicalFacts,
  working,
} from "./draw-stand-in";
import type { Node, StandIn, StandInCalls } from "./draw-stand-in";

// SPEC-010 R1 and R2, with a stand-in for the mods API (Testing Strategy, seam 2). The hook draws
// the tree of the layout when the gates of R1.2 hold, and answers `next(e)` when one fails. The
// stand-in is the typical session of `draw-stand-in.ts`: a person with no login and no account
// data; `account-pills.test.ts` has the other cases.
// A draw reads the session value, the host value, the repo value and the account value (R16.1).
// `readAndDraw` first runs the session read, the gate read, the git read and the account read,
// as the timer of a session does, so the draw has the values of the session as the stand-in
// answers now.

/**
 * The tree that the layout gives for the inputs of the stand-in, built by hand. The effort level
 * is the saved one of the stand-in: the session has no note of the effort level.
 */
function expectedTree(props: SiteProps = PROPS): Node {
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
      effort: "max",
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
    const tree = await readAndDraw(standIn());
    expect(tree).toEqual(expectedTree());
    const text = textOf(tree);
    expect(text).toContain("brain");
    expect(text).toContain("feat/statusline-mod");
    expect(text).toContain("Fable 5.2");
    expect(text).toContain("max");
  });

  test("the width and the rows come from the props of the site (R4.1)", async () => {
    const narrow: SiteProps = { ...PROPS, maxRows: 1, columns: 60 };
    expect(await readAndDraw(standIn(), ON, narrow)).toEqual(expectedTree(narrow));
  });

  test("with maxRows 0 the tree is an empty Box", async () => {
    const tree = await readAndDraw(standIn(), ON, { ...PROPS, maxRows: 0 });
    expect(tree).toEqual({ type: "Box", props: { flexDirection: "column", children: [] } });
  });
});

describe("the gates of R1.2: each one that fails gives next(e)", () => {
  test("the option statusline is off by default, and the hook then makes no call but the scope read (R9.5)", async () => {
    for (const options of [{}, { statusline: "off" }]) {
      const calls = standIn();
      const state = newDrawState();
      expect(await draw(calls, options, PROPS, state)).toBe(ENGINE);
      expect(await draw(calls, options, PROPS, state)).toBe(ENGINE);
      expect(calls.asked).toEqual([
        "settings.read pluginConfigs project",
        "settings.read pluginConfigs local",
        "settings.read pluginConfigs flag",
        "settings.read pluginConfigs policy",
      ]);
    }
  });

  test("a value of statusline that is not in its list counts as the default off", async () => {
    expect(await readAndDraw(standIn(), { statusline: true })).toBe(ENGINE);
  });

  test("a statusLine command of the managed settings (agent's choice 187)", async () => {
    const command = { type: "command", command: "echo managed" };
    const calls = standIn({ statusLineSetting: () => Promise.resolve(command) });
    expect(await readAndDraw(calls)).toBe(ENGINE);
  });

  test("a managed command at the site: props.isManaged", async () => {
    expect(await readAndDraw(standIn(), ON, { ...PROPS, isManaged: true })).toBe(ENGINE);
  });

  test("a failed read of the managed statusLine setting counts as a managed command", async () => {
    const calls = standIn({ statusLineSetting: () => Promise.reject(new Error("refused")) });
    expect(await readAndDraw(calls)).toBe(ENGINE);
  });

  test("screen reader mode (DEC-161)", async () => {
    expect(await readAndDraw(standIn({ isScreenReader: () => Promise.resolve(true) }))).toBe(
      ENGINE,
    );
  });

  test("a Claude Code version below 2.1.335 (DEC-218)", async () => {
    expect(await readAndDraw(standIn({ version: () => Promise.resolve("2.1.334") }))).toBe(ENGINE);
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

describe("the draw over a statusLine command of the person (R1.3, DEC-216)", () => {
  /** The props of the site while a command of the person printed its output. */
  const OVER: SiteProps = { ...PROPS, text: "my statusline" };
  const EMPTY_BOX = { type: "Box", props: { flexDirection: "column", children: [] } };

  test("with the text of a command and no managed command, the mod draws its rows", async () => {
    expect(await readAndDraw(standIn(), ON, OVER)).toEqual(expectedTree());
  });

  test("with no rows yet, the mod gives an empty Box, so the output of the command does not show (agent's choice 188)", async () => {
    expect(await draw(standIn(), ON, OVER)).toEqual(EMPTY_BOX);
  });

  test("with a closed gate and no rows yet, the hook gives next(e): the command shows", async () => {
    const calls = standIn({ isScreenReader: () => Promise.resolve(true) });
    const state = newDrawState();
    // With a closed gate only the gate read runs, so the session value stays absent (R16.11).
    await startValues(state, calls, ON);
    expect(await draw(calls, ON, OVER, state)).toBe(ENGINE);
  });
});

describe("the state values of a draw (R16.1, R16.5)", () => {
  test("a draw makes no call but the clock and the reads of its state values, with the name list and the font record of its first draw (R16.13)", async () => {
    const calls = standIn();
    const state = newDrawState();
    await readValues(calls, state);
    const callsOfTheReads = calls.asked.length;

    const first = await draw(calls, ON, PROPS, state);
    const second = await draw(calls, ON, PROPS, state);

    expect(first).toEqual(expectedTree());
    expect(second).toEqual(first);
    const askedInTheDraws = calls.asked.slice(callsOfTheReads);
    // The stand-in logs each call, so a new call in a draw is in this list.
    expect(askedInTheDraws.filter((name) => !DRAW_CALLS.includes(name))).toEqual([]);
    // Each draw read its state values and the clock.
    expect(askedInTheDraws.filter((name) => name === "state.get statuslineSession")).toHaveLength(
      2,
    );
    expect(askedInTheDraws.filter((name) => name === "clock.now")).toHaveLength(2);
  });

  test("with no session value or no host value the draw gives next(e) while it has no last draw", async () => {
    const calls = standIn();
    const state = newDrawState();

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);
  });

  test("with no repo value the draw gives next(e) while it has no last draw", async () => {
    const calls = standIn();
    const state = newDrawState();
    await Promise.all([readSession(state, calls, ON), readGates(state, calls, ON)]);
    await readAccount(state, calls, ON);

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);

    await readGit(state, calls, ON);
    expect(textOf(await draw(calls, ON, PROPS, state))).toContain("feat/statusline-mod");
  });

  test("with no account value the draw gives next(e) while it has no last draw", async () => {
    const calls = standIn();
    const state = newDrawState();
    await Promise.all([
      readSession(state, calls, ON),
      readGates(state, calls, ON),
      readGit(state, calls, ON),
    ]);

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

    expect(await draw(calls, ON, { ...PROPS, isManaged: true }, state)).toBe(ENGINE);
    calls.host.clear();

    expect(await draw(calls, ON, PROPS, state)).toBe(ENGINE);
  });
});

describe("the repo value of a draw (R16.10)", () => {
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

  test("a draw starts no git read and no pull request read: it reads the repo value", async () => {
    const calls = withPullRequest();
    const state = newDrawState();
    await readValues(calls, state);
    await readRepoPullRequest(state, calls, ON);
    const callsOfTheReads = calls.asked.length;
    const commandsOfTheReads = calls.argvs.length;

    // The periods of the two reads pass between the draws: 5 seconds, then 5 minutes.
    const first = await draw(calls, ON, PROPS, state);
    calls.time += 5000;
    await draw(calls, ON, PROPS, state);
    calls.time += 5 * 60_000;
    const last = await draw(calls, ON, PROPS, state);

    const text = textOf(last);
    expect(text).toContain("feat/statusline-mod");
    expect(text).toContain("#31");
    expect(textOf(first)).toContain("#31");
    const askedInTheDraws = calls.asked.slice(callsOfTheReads);
    expect(askedInTheDraws.filter((name) => name.startsWith("vcs.detect"))).toEqual([]);
    expect(calls.argvs).toHaveLength(commandsOfTheReads);
  });

  test("a draw does not wait for a git read that runs: it takes the value of the last read", async () => {
    const answer = Promise.withResolvers<GitWorkingCopy>();
    let detect: Promise<GitWorkingCopy> = Promise.resolve(working);
    const calls = standIn({ detect: () => detect });
    const state = newDrawState();
    await readAndDraw(calls, ON, PROPS, state);

    // The next git read waits for its answer, as a slow call of Claude Code.
    detect = answer.promise;
    const reading = readGit(state, calls, ON);
    expect(textOf(await draw(calls, ON, PROPS, state))).toContain("feat/statusline-mod");

    answer.resolve({ ...working, branch: "fix/new-branch" });
    await reading;
    expect(textOf(await draw(calls, ON, PROPS, state))).toContain("fix/new-branch");
  });

  test("a git read with new facts draws the site one time, and a read with the same facts makes no write and no draw", async () => {
    let branch = "feat/statusline-mod";
    const host = standInHost({ memory: newDrawState });
    const calls = standIn(
      { detect: () => Promise.resolve({ ...working, branch }) },
      typicalFacts,
      host,
    );
    const site = host.site(() => draw(calls, ON, PROPS, host.memory));
    await readValues(calls, host.memory);
    await site.draw();
    await host.settle();
    const draws = site.trees.length;

    // A `classic.FileChanged` for a path of another plugin: the git facts are the same.
    await readGit(host.memory, calls, ON);
    await host.settle();
    expect(await host.state.get(repoAtom.ref)).toMatchObject({ version: 1 });
    expect(site.trees).toHaveLength(draws);

    // A checkout: the facts changed.
    branch = "fix/new-branch";
    await readGit(host.memory, calls, ON);
    await host.settle();
    expect(await host.state.get(repoAtom.ref)).toMatchObject({ version: 2 });
    expect(site.trees).toHaveLength(draws + 1);
    expect(textOf(site.trees.at(-1) ?? ENGINE)).toContain("fix/new-branch");
  });

  test("outside a git working copy the repo pill does not show, and each other pill draws", async () => {
    const calls = standIn({ detect: () => Promise.resolve(null) });

    const text = textOf(await readAndDraw(calls));

    expect(text).not.toContain("feat/statusline-mod");
    expect(text).toContain("Fable 5.2");
    expect(await calls.host.state.get(repoAtom.ref)).toEqual({ value: null, version: 1 });
  });

  test("the number of the open pull request shows after its read, which no draw waits for", async () => {
    const state = newDrawState();
    const calls = withPullRequest();
    expect(textOf(await readAndDraw(calls, ON, PROPS, state))).not.toContain("#31");

    await readRepoPullRequest(state, calls, ON);

    expect(textOf(await draw(calls, ON, PROPS, state))).toContain("#31");
    expect(calls.argvs.map((argv) => argv[1])).toEqual(["rev-parse", "ls-remote"]);
  });
});

describe("the reads of the inputs (R2, R2.1)", () => {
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

// `session-events.test.ts` has the two notes of the effort level, which their hooks write.
describe("the effort level of a session with no note (R2.3, DEC-151, DEC-187)", () => {
  test("the saved setting of the model gives the effort level", async () => {
    expect(textOf(await readAndDraw(standIn()))).toContain("max");
  });

  test("with no saved effort level the model pill shows medium", async () => {
    for (const savedSettings of [undefined, {}, { "claude-haiku-5-5": { effortLevel: "low" } }]) {
      const calls = standIn({ savedSettings: () => Promise.resolve(savedSettings) });
      expect(textOf(await readAndDraw(calls))).toContain("medium");
    }
  });
});
