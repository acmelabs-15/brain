import { describe, expect, test } from "bun:test";

import type { Cell } from "../lib";
import { checkSite, compareCells, countRows, modelRequests, runsOf } from "../lib";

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

// The menu lines come from the screens of RES-290 and of the config plan in the classic renderer.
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
