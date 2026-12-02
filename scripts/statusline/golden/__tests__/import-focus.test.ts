import { describe, expect, test } from "bun:test";

import { changedSources, focusStateOf } from "../import-focus";
import type { SourceCell, SourceState } from "../import-focus";

// The import of the focus reference (SPEC-010 R15.11): from a capture of the frozen prototype it
// keeps the rows that the mod draws, marks the cells of Claude Code as not compared, and removes
// the log text of the prototype. These tests use made-up captures, so they run in each place.

type Style = { fg?: string; bg?: string; bold?: 1 };

const COLUMNS = 24;
const SPACER = "\u{2800}";
const PANEL_LEFT = "\u{16DC}";
const PANEL_RIGHT = "\u{16DD}";
const KEY_END = "\u{16D4}";
const TOP_EDGE = "\u{16D6}";
const BOTTOM_EDGE = "\u{16D7}";
/** The two cells of a picture, as a state of the repo holds them. */
const PICTURE = "\u{10EEEE}\u{305}\u{305}\u{10EEEE}\u{305}\u{30D}";
const LOG = "#98c379";

/** The cells of a text as the harness of the prototype writes them, with no column yet. */
function cells(text: string, style: Style = {}): Omit<SourceCell, "x">[] {
  return [...text].map((char) => ({
    ch: `U+${(char.codePointAt(0) ?? 0).toString(16).toUpperCase()}`,
    fg: style.fg ?? "default",
    bg: style.bg ?? "default",
    bold: style.bold ?? 0,
    italic: 0,
    dim: 0,
    underline: 0,
    inverse: 0,
    w: 1,
  }));
}

/** The two cells of a picture: the kitty placeholder with the marks of row 0 and its column. */
function picture(id: number): Omit<SourceCell, "x">[] {
  const fg = `#${id.toString(16).padStart(6, "0")}`;
  return ["U+10EEEE U+305 U+305", "U+10EEEE U+305 U+30D"].map((ch) => ({
    ...cells(" ")[0],
    ch,
    fg,
  })) as Omit<SourceCell, "x">[];
}

/** A full row of the screen: the parts, then blank cells to the last column. */
function row(...parts: Omit<SourceCell, "x">[][]): SourceCell[] {
  const given = parts.flat();
  return [...given, ...cells(" ".repeat(COLUMNS - given.length))].map((cell, x) => ({
    ...cell,
    x,
  }));
}

const SEPARATOR = row(cells("\u{2500}".repeat(COLUMNS)));
const MODE = row(cells("  \u{23F5}\u{23F5} auto mode on"));
const PILLS = row(cells("  "), cells("proj", { fg: "#ffe8ee", bg: "#ff6b80" }));
const EMPTY = row(cells(`  ${SPACER}`));

function capture(screen: SourceCell[][], change: Partial<SourceState> = {}): SourceState {
  return {
    state: "idle",
    what: "Idle, the prompt holds hello",
    run: "main",
    renderer: "full",
    cols: COLUMNS,
    rows: screen.length,
    model: "opus",
    fastRow: true,
    directory: "proj",
    keys: ["hello"],
    prompt: "\u{276F} hello",
    pictures: [],
    cells: screen,
    ...change,
  };
}

const PROMPT = [SEPARATOR, row(cells("\u{276F} hello")), SEPARATOR];

describe("focusStateOf", () => {
  test("keeps the facts of the state and only the statusline rows of the screen", () => {
    const source = capture([row(cells(" /Users/someone/project")), ...PROMPT, PILLS, EMPTY, MODE]);

    expect(focusStateOf("main-full-24x7-01-idle", source)).toEqual({
      id: "main-full-24x7-01-idle",
      state: "idle",
      what: "Idle, the prompt holds hello",
      run: "main",
      renderer: "full",
      screen: { columns: 24, rows: 7 },
      model: "opus",
      fastRow: true,
      directory: "proj",
      keys: ["hello"],
      prompt: "\u{276F} hello",
      pictureCommands: [],
      pictures: [],
      blocks: [
        {
          site: "statusline",
          y: 4,
          rows: [
            ["||not-compared*2|", "#ffe8ee|#ff6b80||proj", "||*16| ", "||not-compared*2|"],
            ["||not-compared*2|", `|||${SPACER}`, "||*19| ", "||not-compared*2|"],
          ],
        },
      ],
    });
  });

  test("removes the log text of the prototype from the hint row", () => {
    const hints = row(
      cells("  "),
      cells(`${KEY_END}c`, { fg: "#7f848e" }),
      cells("   \u{2192} would copy", { fg: LOG }),
    );
    const source = capture([...PROMPT, PILLS, EMPTY, hints, EMPTY, MODE]);

    const [block] = focusStateOf("main-full-24x8-02-copy", source).blocks;

    expect(block?.rows[2]).toEqual([
      "||not-compared*2|",
      `#7f848e|||${KEY_END}c`,
      "||*18| ",
      "||not-compared*2|",
    ]);
  });

  test("keeps the rows of a dialog in the band, and does not compare the mark of the band", () => {
    const panel = { bg: "#2f3239" };
    const source = capture([
      row(cells(" /Users/someone/project")),
      row(
        picture(100),
        cells(TOP_EDGE.repeat(14), { fg: "#41454e" }),
        picture(101),
        cells(SPACER),
        cells(" "),
        cells("[-]", { fg: "#999999" }),
      ),
      row(
        cells(PANEL_LEFT, { fg: "#41454e", ...panel }),
        cells("  Model", { fg: "#e6e6e6", bold: 1, ...panel }),
        cells(" ".repeat(9), panel),
        cells(PANEL_RIGHT, { fg: "#41454e", ...panel }),
        cells(SPACER),
      ),
      row(
        picture(102),
        cells(BOTTOM_EDGE.repeat(14), { fg: "#41454e" }),
        picture(103),
        cells(SPACER),
      ),
      row(),
      ...PROMPT,
      PILLS,
      EMPTY,
      MODE,
    ]);

    const state = focusStateOf("main-full-24x11-06-model-dialog", source);

    expect(state.blocks.map((block) => [block.site, block.y, block.rows.length])).toEqual([
      ["band", 1, 3],
      ["statusline", 8, 2],
    ]);
    expect(state.blocks[0]?.rows).toEqual([
      [
        `#000064|||${PICTURE}`,
        `#41454e||*14|${TOP_EDGE}`,
        `#000065|||${PICTURE}`,
        `|||${SPACER}`,
        "||not-compared*5|",
      ],
      [
        `#41454e|#2f3239||${PANEL_LEFT}`,
        "#e6e6e6|#2f3239|bold|  Model",
        "|#2f3239|*9| ",
        `#41454e|#2f3239||${PANEL_RIGHT}`,
        `|||${SPACER}`,
        "||not-compared*5|",
      ],
      [
        `#000066|||${PICTURE}`,
        `#41454e||*14|${BOTTOM_EDGE}`,
        `#000067|||${PICTURE}`,
        `|||${SPACER}`,
        "||not-compared*5|",
      ],
    ]);
    expect(state.pictures).toEqual([
      { id: 100, picture: "top-left" },
      { id: 101, picture: "top-right" },
      { id: 102, picture: "bottom-left" },
      { id: 103, picture: "bottom-right" },
    ]);
  });

  test("keeps the rows of a dialog in a pane, with no cell of the transcript or the frame", () => {
    const transcript = cells(" /Users/x  \u{2502}");
    const source = capture([
      row(cells(" ".repeat(11)), cells("\u{2502}"), cells(" ".repeat(10)), cells("\u{2715}")),
      row(
        transcript,
        picture(7),
        cells(TOP_EDGE.repeat(7), { fg: "#41454e" }),
        picture(8),
        cells(SPACER),
      ),
      row(
        transcript,
        cells(PANEL_LEFT, { fg: "#41454e" }),
        cells(" Model   ", { bold: 1 }),
        cells(PANEL_RIGHT, { fg: "#41454e" }),
        cells(SPACER),
      ),
      row(cells(" ".repeat(11)), cells("\u{2502}")),
      ...PROMPT,
      PILLS,
      EMPTY,
      MODE,
    ]);

    const state = focusStateOf("main-full-24x10-34-pane-fallback", source);

    expect(state.blocks[0]).toEqual({
      site: "pane",
      y: 1,
      rows: [
        [
          "||not-compared*12|",
          `#000007|||${PICTURE}`,
          `#41454e||*7|${TOP_EDGE}`,
          `#000008|||${PICTURE}`,
          `|||${SPACER}`,
        ],
        [
          "||not-compared*12|",
          `#41454e|||${PANEL_LEFT}`,
          "||bold| Model   ",
          `#41454e|||${PANEL_RIGHT}`,
          `|||${SPACER}`,
        ],
      ],
    });
    expect(state.pictures).toEqual([
      { id: 7, picture: "top-left" },
      { id: 8, picture: "top-right" },
    ]);
    expect(JSON.stringify(state)).not.toContain("/Users/");
  });

  test("stops at a cell of the mod that the form cannot hold", () => {
    const wide = row(cells("  "), [{ ...cells("x")[0], w: 2 } as Omit<SourceCell, "x">]);
    const palette = row(cells("  "), cells("x", { fg: "pal3" }));

    expect(() => focusStateOf("wide", capture([...PROMPT, wide, MODE]))).toThrow(
      "wide, row 3: the form holds no cell of 2 columns",
    );
    expect(() => focusStateOf("palette", capture([...PROMPT, palette, MODE]))).toThrow(
      "palette, row 3: the form holds no color pal3",
    );
  });

  test("stops at a cell beside the mod's cells that is not what Claude Code draws there", () => {
    const margin = row(cells(" x"));
    const band = row(picture(1), cells(TOP_EDGE), picture(2), cells(SPACER), cells(" text"));

    expect(() => focusStateOf("margin", capture([...PROMPT, margin, MODE]))).toThrow(
      "margin, row 3: a cell in the margin of the statusline is not blank",
    );
    expect(() => focusStateOf("band", capture([band, row(), ...PROMPT, PILLS, MODE]))).toThrow(
      "band, row 0: the cells beside the band are not the mark of the band",
    );
  });

  test("stops at pictures of a dialog that do not follow the order of the corners", () => {
    const top = row(picture(5), cells(TOP_EDGE), picture(9), cells(SPACER));

    expect(() => focusStateOf("order", capture([top, row(), ...PROMPT, PILLS, MODE]))).toThrow(
      "order, row 0: the picture 9 is not the top-right corner of its dialog",
    );
  });
});

describe("changedSources", () => {
  const recorded = { "a.json": "11", "b.json": "22", "font/c.json": "33" };

  test("names each file of the record that the import read with another hash, or not at all", () => {
    const read = { "a.json": "11", "b.json": "99" };

    expect(changedSources(recorded, read)).toEqual(["b.json", "font/c.json"]);
  });

  test("names no file that the record does not hold yet", () => {
    const read = { ...recorded, "pictures/d.png": "44" };

    expect(changedSources(recorded, read)).toEqual([]);
  });
});
