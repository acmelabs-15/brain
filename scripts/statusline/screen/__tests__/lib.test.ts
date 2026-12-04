import { describe, expect, test } from "bun:test";
import { rm } from "node:fs/promises";
import path from "node:path";

import type { Cell, Renderer, Step } from "../lib";
import {
  checkFrames,
  checkPills,
  checkSite,
  compareCells,
  countRows,
  fontRecordFile,
  makeWork,
  mergeSettings,
  modelRequests,
  mouseSequence,
  planCases,
  prepareWork,
  promptText,
  runsOf,
  stepsFor,
} from "../lib";

const pink = "#ff6b80";
const light = "#ffe8ee";
const leftCap = "\u{E0B6}";
const rightCap = "\u{E0B4}";
const folder = "\u{100010}";

function cell(x: number, text: string, fg: string, bg: string): Cell {
  return { x, text, fg, bg, dim: false, width: 1 };
}

/** The pill of the site mod as the screen holds it, from column 2. */
function pillCells(): Cell[] {
  return [
    cell(0, "", "default", "default"),
    cell(1, " ", "default", "default"),
    cell(2, leftCap, pink, "default"),
    cell(3, " ", light, pink),
    cell(4, folder, light, pink),
    cell(5, " ", light, pink),
    cell(6, "s", light, pink),
    cell(7, "i", light, pink),
    cell(8, "t", light, pink),
    cell(9, "e", light, pink),
    cell(10, " ", light, pink),
    cell(11, rightCap, pink, "default"),
    cell(12, " ", "default", "default"),
  ];
}

const site = {
  marker: "brain-screen-site",
  pill: [
    { text: leftCap, fg: pink, bg: "default" },
    { text: ` ${folder} site `, fg: light, bg: pink },
    { text: rightCap, fg: pink, bg: "default" },
  ],
};

function screen(lines: string[], cells: Record<number, Cell[]>) {
  return { lines, cells: lines.map((_, y) => cells[y] ?? []) };
}

describe("the runs of a row", () => {
  test("group the cells of one style and leave out blank cells on the default background", () => {
    expect(runsOf(pillCells())).toEqual([
      { x: 2, text: leftCap, fg: pink, bg: "default", dim: false },
      { x: 3, text: ` ${folder} site `, fg: light, bg: pink, dim: false },
      { x: 11, text: rightCap, fg: pink, bg: "default", dim: false },
    ]);
  });
});

describe("the check of the StatusLine site", () => {
  test("passes when the marker names the renderer and the pill has its glyphs and colors", () => {
    const shot = screen(
      [
        "> ",
        `  ${leftCap} ${folder} site ${rightCap}`,
        "  brain-screen-site isFullscreen=true",
        "  ? for shortcuts",
      ],
      { 1: pillCells() },
    );
    expect(checkSite(shot, site, true)).toEqual({ pillRow: 1, failures: [] });
  });

  test("fails when no row holds the marker", () => {
    const shot = screen(["> ", "  ? for shortcuts"], {});
    expect(checkSite(shot, site, true).failures).toEqual([
      "the site was not reached: no row holds brain-screen-site",
    ]);
  });

  test("fails when the site reports the other renderer", () => {
    const shot = screen(["", "  brain-screen-site isFullscreen=false"], { 0: pillCells() });
    expect(checkSite(shot, site, true).failures).toEqual([
      "the site reported isFullscreen=false, not isFullscreen=true",
    ]);
  });

  test("fails with the differing run when a color of the pill changed", () => {
    const cells = pillCells();
    cells[2] = cell(2, leftCap, "#ff0000", "default");
    const shot = screen(["", "  brain-screen-site isFullscreen=false"], { 0: cells });
    expect(checkSite(shot, site, false).failures).toEqual([
      `the pill differs: run 1 is "${leftCap}" #ff0000 on default, not "${leftCap}" #ff6b80 on default`,
    ]);
  });
});

describe("the cell compare of two renderers", () => {
  test("finds no difference in the same row", () => {
    expect(compareCells(pillCells(), pillCells())).toEqual([]);
  });

  test("ignores blank cells on the default background", () => {
    const fewer = pillCells().filter((c) => c.x !== 12 && c.x !== 1);
    expect(compareCells(pillCells(), fewer)).toEqual([]);
  });

  test("names the column, the glyph and the colors of a changed cell", () => {
    const other = pillCells();
    other[4] = cell(4, folder, light, "#c25161");
    expect(compareCells(pillCells(), other)).toEqual([
      "x4 U+100010 #ffe8ee on #ff6b80 != x4 U+100010 #ffe8ee on #c25161",
    ]);
  });
});

describe("the requests that reached the stand-in for the API", () => {
  test("a model request is a request to the messages endpoint", () => {
    expect(
      modelRequests([
        { method: "GET", path: "/api/claude_code/settings" },
        { method: "POST", path: "/v1/messages?beta=true" },
        { method: "POST", path: "/v1/messages/count_tokens" },
      ]),
    ).toEqual([
      { method: "POST", path: "/v1/messages?beta=true" },
      { method: "POST", path: "/v1/messages/count_tokens" },
    ]);
  });
});

describe("the pill of a plan", () => {
  test("names each glyph by its code point, so a reader of the plan sees it", () => {
    const shot = screen(["", "  brain-screen-site isFullscreen=true"], { 0: pillCells() });
    const written = {
      marker: "brain-screen-site",
      pill: [
        { text: "{U+E0B6}", fg: pink, bg: "default" },
        { text: " {U+100010} site ", fg: light, bg: pink },
        { text: "{U+E0B4}", fg: pink, bg: "default" },
      ],
    };
    expect(checkSite(shot, written, true).failures).toEqual([]);
  });
});

/** A pill row of the Brain mod: a cap in a 24-bit color, a fill and the other cap. */
function brainPillCells(): Cell[] {
  return [
    cell(2, leftCap, pink, "default"),
    cell(3, "p", light, pink),
    cell(4, rightCap, pink, "default"),
  ];
}

describe("the check of the statusline of the Brain mod", () => {
  test("passes when a pill row holds each expected text", () => {
    const shot = screen(["> ", `  ${leftCap}project ctx${rightCap}`, "  ? for shortcuts"], {
      1: brainPillCells(),
    });
    expect(checkPills(shot, { texts: ["project", "ctx"] })).toEqual({
      pillRows: [1],
      failures: [],
    });
  });

  test("reads the texts across the pill rows of a layout with two rows", () => {
    const shot = screen([`  ${leftCap}project${rightCap}`, `  ${leftCap}ctx${rightCap}`], {
      0: brainPillCells(),
      1: brainPillCells(),
    });
    expect(checkPills(shot, { texts: ["project", "ctx"] }).failures).toEqual([]);
  });

  test("fails when no row holds a pill in a 24-bit color", () => {
    const shot = screen([`  ${leftCap}project${rightCap}`], {
      0: [cell(2, leftCap, "pal1", "default")],
    });
    expect(checkPills(shot, { texts: [] })).toEqual({
      pillRows: [],
      failures: ["no row holds a pill of the statusline"],
    });
  });

  test("fails with the missing text", () => {
    const shot = screen([`  ${leftCap}project${rightCap}`], { 0: brainPillCells() });
    expect(checkPills(shot, { texts: ["ctx"] }).failures).toEqual([
      'the pill rows do not hold "ctx"',
    ]);
  });

  test("with false, passes when no row holds a glyph of the statusline", () => {
    const shot = screen(["> ", "  brain-screen-command", "  ? for shortcuts"], {});
    expect(checkPills(shot, false)).toEqual({ pillRows: [], failures: [] });
  });

  test("with false, fails at each row that holds a glyph of the statusline, colored or not", () => {
    const shot = screen(["> ", `  ${leftCap} project ${rightCap}`, "  \u{16D8}\u{16DA}"], {});
    expect(checkPills(shot, false).failures).toEqual([
      "row 1 holds a glyph of the statusline",
      "row 2 holds a glyph of the statusline",
    ]);
  });

  test("fails when the text is on the screen but not in a pill row", () => {
    const shot = screen(["  ctx in the transcript", `  ${leftCap}project${rightCap}`], {
      1: brainPillCells(),
    });
    expect(checkPills(shot, { texts: ["ctx"] }).failures).toEqual([
      'the pill rows do not hold "ctx"',
    ]);
  });
});

describe("the frames of a watch", () => {
  const pillLine = `  ${leftCap}project${rightCap}`;

  test("passes when each frame holds a pill row and each text shows in a frame", () => {
    const frames = [
      ["> ", pillLine],
      ["brain: options changed — reloaded", pillLine],
      ["> ", pillLine.replace("project", "rld")],
    ];
    expect(checkFrames(frames, ["options changed", "rld"])).toEqual([]);
  });

  test("names the frames with no pill row", () => {
    const frames = [["> ", pillLine], ["> "], ["> "], ["> ", pillLine]];
    expect(checkFrames(frames, [])).toEqual([
      "2 of 4 frames held no pill row, the first is frame 2",
    ]);
  });

  test("names a text that no frame held", () => {
    expect(checkFrames([["> ", pillLine]], ["rld"])).toEqual(['no frame held "rld"']);
  });

  test("fails when the watch read no frame", () => {
    expect(checkFrames([], [])).toEqual(["the watch read no frame"]);
  });

  test("fails when too few frames follow the last text, so a late reload is not checked", () => {
    const before = Array.from({ length: 30 }, () => ["> ", pillLine]);
    const reloaded = ["brain: options changed — reloaded", pillLine.replace("project", "rld")];
    const late = [...before, reloaded, ["> ", pillLine]];
    expect(checkFrames(late, ["options changed", "rld"], 25)).toEqual([
      "only 1 frames followed the frame where each text had shown, not 25",
    ]);
    const enough = [...before, reloaded, ...Array.from({ length: 25 }, () => reloaded)];
    expect(checkFrames(enough, ["options changed", "rld"], 25)).toEqual([]);
  });
});

describe("the settings of a session", () => {
  test("merge objects key by key and replace each other value", () => {
    const base = {
      tui: "default",
      pluginConfigs: { "brain@inline": { options: { statusline: "on", a: "x" } } },
      list: [1, 2],
    };
    const patch = {
      pluginConfigs: { "brain@inline": { options: { a: "y" } } },
      list: [3],
      statusLine: { type: "command", command: "echo hi" },
    };
    expect(mergeSettings(base, patch)).toEqual({
      tui: "default",
      pluginConfigs: { "brain@inline": { options: { statusline: "on", a: "y" } } },
      list: [3],
      statusLine: { type: "command", command: "echo hi" },
    });
    expect(base.pluginConfigs["brain@inline"].options.a).toBe("x");
  });
});

describe("the cases of a plan", () => {
  const renderers: Renderer[] = ["fullscreen", "classic"];
  const plan = {
    description: "d",
    cols: 120,
    rows: 30,
    renderers,
    mods: [],
    settings: { pluginConfigs: { "brain@inline": { options: { statusline: "on" } } } },
    env: { A: "1" },
    steps: [{ wait: 1 }],
  };

  test("a plan with no cases is one case with the name of the plan", () => {
    const one = { renderers, settings: plan.settings, env: { A: "1" }, steps: [{ wait: 1 }] };

    expect(planCases("draw", plan)).toEqual([{ name: "draw", ...one, focusKey: false }]);
    // A plan of the keyboard focus binds the focus key in each session.
    expect(planCases("focus", { ...plan, focusKey: true })).toEqual([
      { name: "focus", ...one, focusKey: true },
    ]);
  });

  test("a case merges its settings and its variables over the plan's, and can replace the steps", () => {
    const off = { pluginConfigs: { "brain@inline": { options: { statusline: "off" } } } };
    const cases = planCases("gates", {
      ...plan,
      cases: [
        { name: "off", settings: off },
        { name: "reader", env: { B: "2" }, steps: [{ wait: 2 }] },
      ],
    });
    expect(cases).toEqual([
      {
        name: "gates-off",
        renderers,
        settings: off,
        env: { A: "1" },
        steps: [{ wait: 1 }],
        focusKey: false,
      },
      {
        name: "gates-reader",
        renderers,
        settings: plan.settings,
        env: { A: "1", B: "2" },
        steps: [{ wait: 2 }],
        focusKey: false,
      },
    ]);
  });

  test("an empty list of cases is an error, so a plan cannot pass with no session", () => {
    expect(() => planCases("gates", { ...plan, cases: [] })).toThrow("gates: no case");
  });

  test("a variable of the harness, such as the home or the key, is an error", () => {
    expect(() => planCases("p", { ...plan, env: { HOME: "/Users/x" } })).toThrow(
      "p: the plan sets HOME, which the harness sets to keep the session isolated",
    );
    expect(() => planCases("p", { ...plan, env: { ANTHROPIC_BASE_URL: "https://x" } })).toThrow(
      "ANTHROPIC_BASE_URL",
    );
  });

  test("a setting that changes the login, the API or the variables is an error, also in a step", () => {
    expect(() => planCases("p", { ...plan, settings: { env: { HOME: "/" } } })).toThrow(
      "p: the plan sets the setting env, which can end the isolation of the session",
    );
    expect(() =>
      planCases("p", { ...plan, steps: [{ settings: { apiKeyHelper: "echo key" } }] }),
    ).toThrow("apiKeyHelper");
  });

  test("a case merges the two settings files of the project over the plan's, and can have no font record (SPEC-010 R9.5, R1.7)", () => {
    const on = { pluginConfigs: { "brain@inline": { options: { statusline: "on" } } } };
    const off = { pluginConfigs: { "brain@inline": { options: { statusline: "off" } } } };
    const cases = planCases("scope", {
      ...plan,
      projectSettings: on,
      cases: [
        { name: "local-off", localSettings: off },
        { name: "no-font", projectSettings: off, fontRecord: false },
      ],
    });
    expect(cases.map((c) => [c.name, c.projectSettings, c.localSettings, c.fontRecord])).toEqual([
      ["scope-local-off", on, off, undefined],
      ["scope-no-font", off, undefined, false],
    ]);
  });

  test("a setting of a project file that can end the isolation is an error", () => {
    expect(() => planCases("p", { ...plan, projectSettings: { env: { HOME: "/" } } })).toThrow(
      "p: the plan sets the setting env, which can end the isolation of the session",
    );
    expect(() =>
      planCases("p", { ...plan, cases: [{ name: "c", localSettings: { apiKeyHelper: "x" } }] }),
    ).toThrow("apiKeyHelper");
  });

  test("a command other than git is an error", () => {
    expect(() => planCases("p", { ...plan, steps: [{ run: ["curl", "https://x"] }] })).toThrow(
      "p: the step run takes git only, not curl",
    );
    expect(planCases("p", { ...plan, steps: [{ run: ["git", "init"] }] })).toHaveLength(1);
  });
});

// The menu lines come from the screens of RES-290 and of the config plan in the classic renderer.
describe("the steps of a case in one renderer", () => {
  test("a snap with a list of renderers is taken only in a renderer of that list; each other step runs in both", () => {
    const steps: Step[] = [
      { keys: "\r" },
      { snap: "whole", renderers: ["classic"], holds: ["xhigh"] },
      { snap: "body", renderers: ["fullscreen"], lacks: ["xhigh"] },
      { snap: "both", prompt: "hello" },
    ];

    expect(
      stepsFor(steps, "fullscreen").map((step) => ("snap" in step ? step.snap : "keys")),
    ).toEqual(["keys", "body", "both"]);
    expect(stepsFor(steps, "classic").map((step) => ("snap" in step ? step.snap : "keys"))).toEqual(
      ["keys", "whole", "both"],
    );
  });
});

describe("the mouse of a plan", () => {
  test("a pointer move and a wheel tick are the SGR mouse sequences of a terminal, at a column and a row counted from 1", () => {
    const at = { col: 40, row: 31 };

    expect([mouseSequence("move", at), mouseSequence("down", at), mouseSequence("up", at)]).toEqual(
      ["\u001B[<35;40;31M", "\u001B[<65;40;31M", "\u001B[<64;40;31M"],
    );
  });
});

describe("the count of the rows of a menu", () => {
  test("counts each row of the screen that holds the text", () => {
    const lines = [
      "  │ ⌕ brain",
      "  ❯ Statusline · brain     off ›",
      "    Statusline repo · brain  on ›",
      "    Theme                  dark ›",
    ];
    expect(countRows(lines, " · brain")).toBe(2);
  });

  test("adds the rows that a menu names below and above its edge", () => {
    const lines = [
      "    ↑ 3 more",
      "    Statusline repo · brain  on ›",
      "    ↓ 58 more",
      "  ↓ to navigate · ↑ to switch tabs · Esc to clear",
    ];
    expect(countRows(lines, " · brain")).toBe(62);
  });
});

// The rows come from the screens of the focus plan: a no-break space follows the prompt character.
describe("the text of the prompt", () => {
  test("is the text after the prompt character in the last row that starts with it", () => {
    const lines = [
      "❯\u{A0}an older message",
      "  an answer",
      "────────",
      "❯\u{A0}helloY ",
      "────────",
      "   \u{E0B6} project \u{E0B4}",
    ];
    expect(promptText(lines)).toBe("helloY");
  });

  test("is empty for a prompt with no text, and absent when no row is a prompt", () => {
    expect(promptText(["❯\u{A0}"])).toBe("");
    expect(promptText(["  an answer"])).toBeUndefined();
  });
});

describe("the files of a session that the harness writes (SPEC-010 R9.5, R1.7)", () => {
  const on = { pluginConfigs: { "brain@inline": { options: { statusline: "on" } } } };
  const off = { pluginConfigs: { "brain@inline": { options: { statusline: "off" } } } };

  test("each session has a record of the font build with no list of codes, in the plugin data folder of brain@inline", async () => {
    const work = await makeWork();
    try {
      await prepareWork(work, "classic");
      expect(fontRecordFile(work)).toBe(
        path.join(work, "config/plugins/data/brain-inline/statusline-font.json"),
      );
      expect(await Bun.file(fontRecordFile(work)).json()).toEqual({});
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  });

  test("a case with no font record has none, and the two settings files of the project hold the settings of the case", async () => {
    const work = await makeWork();
    try {
      const project = await prepareWork(work, "classic", {}, false, {
        projectSettings: on,
        localSettings: off,
        fontRecord: false,
      });
      expect(await Bun.file(fontRecordFile(work)).exists()).toBe(false);
      expect(await Bun.file(path.join(project, ".claude/settings.json")).json()).toEqual(on);
      expect(await Bun.file(path.join(project, ".claude/settings.local.json")).json()).toEqual(off);
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  });

  test("a case with no settings of the project has no settings file in the project", async () => {
    const work = await makeWork();
    try {
      const project = await prepareWork(work, "classic");
      expect(await Bun.file(path.join(project, ".claude/settings.json")).exists()).toBe(false);
      expect(await Bun.file(path.join(project, ".claude/settings.local.json")).exists()).toBe(
        false,
      );
    } finally {
      await rm(work, { recursive: true, force: true });
    }
  });
});
