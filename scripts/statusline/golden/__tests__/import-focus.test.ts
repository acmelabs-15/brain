import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

import {
  FOCUS_DATA,
  FOCUS_SOURCES,
  FOCUS_STATES,
  encodeFocusRow,
  focusStateIds,
  loadFocusState,
  pictureOf,
} from "../focus-file";
import type { FocusRowCell, FocusSite, FocusStateFile } from "../focus-file";
import { FOCUS_GLYPH_HASHES } from "../focus-glyphs";
import {
  FROZEN_GOLDEN,
  changedSources,
  focusStateOf,
  importFocus,
  staleFiles,
} from "../import-focus";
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

  test("stops at a cell with a second character that is no mark of the first", () => {
    const two = row(cells("  "), [{ ...cells("a")[0], ch: "U+61 U+62" } as Omit<SourceCell, "x">]);
    const mark = row(cells("  "), [{ ...cells("a")[0], ch: "U+305" } as Omit<SourceCell, "x">]);

    expect(() => focusStateOf("two", capture([...PROMPT, two, MODE]))).toThrow(
      "two, row 3: the form holds no cell with the codes U+61 U+62",
    );
    expect(() => focusStateOf("mark", capture([...PROMPT, mark, MODE]))).toThrow(
      "mark, row 3: the form holds no cell with the codes U+305",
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

// The data that the import wrote into the repo. These tests read only the repo.

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const states = focusStateIds().map((id) => loadFocusState(id));

/** Each file of the data, with its path from the repo root. */
function dataFiles(): string[] {
  const inFolder = readdirSync(path.join(REPO_ROOT, FOCUS_DATA), { recursive: true })
    .map((name) => path.join(FOCUS_DATA, String(name)))
    .filter((file) => statSync(path.join(REPO_ROOT, file)).isFile());
  return [...inFolder, FOCUS_GLYPH_HASHES].toSorted();
}

const textOf = (line: readonly FocusRowCell[]): string =>
  line.map((cell) => cell?.char ?? "").join("");

describe("the focus reference of the repo", () => {
  test("holds 174 states: 58 at each of the three screens, in four runs", () => {
    const counts = new Map<string, number>();
    for (const { run, renderer, screen } of states) {
      const key = `${run} ${renderer} ${screen.columns}x${screen.rows}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    expect(states).toHaveLength(174);
    expect(Object.fromEntries(counts)).toEqual({
      "haiku classic 210x60": 7,
      "haiku full 160x44": 7,
      "haiku full 210x60": 7,
      "longname classic 210x60": 5,
      "longname full 160x44": 5,
      "longname full 210x60": 5,
      "main classic 210x60": 39,
      "main full 160x44": 39,
      "main full 210x60": 39,
      "nofast classic 210x60": 7,
      "nofast full 160x44": 7,
      "nofast full 210x60": 7,
    });
  });

  test("reads each state back into full rows, and each file holds the runs of its cells", () => {
    for (const state of states) {
      const file = JSON.parse(
        readFileSync(path.join(REPO_ROOT, FOCUS_STATES, `${state.id}.json`), "utf-8"),
      ) as FocusStateFile;
      for (const [index, block] of state.blocks.entries()) {
        expect(block.rows.every((line) => line.length === state.screen.columns)).toBe(true);
        expect(block.rows.map((line) => encodeFocusRow(line))).toEqual(
          file.blocks[index]?.rows.map((runs) => [...runs]) ?? [],
        );
      }
    }
  });

  test("holds the statusline rows of each state, and the rows of at most one dialog", () => {
    const sites = new Map<string, number>();
    for (const state of states) {
      const key = state.blocks.map((block) => block.site).join(" + ");
      sites.set(key, (sites.get(key) ?? 0) + 1);
    }

    expect(Object.fromEntries(sites)).toEqual({
      statusline: 81,
      "band + statusline": 87,
      "pane + statusline": 6,
    });
  });

  test("names the corner picture of each picture cell: 2 cells for each corner on the screen", () => {
    const counts = new Map<string, number>();
    for (const state of states) {
      for (const cell of state.blocks.flatMap((block) => block.rows.flat())) {
        const shown = pictureOf(state, cell);
        if (shown !== undefined) {
          const key = `${shown.picture} ${shown.column}`;
          counts.set(key, (counts.get(key) ?? 0) + 1);
        }
      }
    }

    // 93 states have a dialog. In the 2 states of the pane of the classic renderer, the pane cuts
    // the dialog above its bottom row.
    expect(Object.fromEntries(counts)).toEqual({
      "top-left 0": 93,
      "top-left 1": 93,
      "top-right 0": 93,
      "top-right 1": 93,
      "bottom-left 0": 91,
      "bottom-left 1": 91,
      "bottom-right 0": 91,
      "bottom-right 1": 91,
    });
  });

  test("holds no row that Claude Code draws itself", () => {
    // The prompt and its lines, the row under the statusline, the transcript, the frame and the
    // close mark of a pane, and the mark of the band.
    const ofClaudeCode = [
      "\u{276F}",
      "\u{2500}",
      "\u{23F5}",
      "\u{2502}",
      "\u{256D}",
      "\u{2570}",
      "\u{2715}",
      "[-]",
      "Claude Code",
      "auto mode",
      "API Usage",
    ];
    const found = states.flatMap((state) =>
      state.blocks.flatMap((block) =>
        block.rows
          .map((line) => textOf(line))
          .filter((text) => text === "" || ofClaudeCode.some((part) => text.includes(part)))
          .map((text) => `${state.id}: ${text}`),
      ),
    );

    expect(found).toEqual([]);
  });

  test("holds no path of a home folder and no name of the scratch folder", () => {
    const files = dataFiles();
    const found = files.filter((file) => {
      const text = readFileSync(path.join(REPO_ROOT, file)).toString("latin1");
      return ["/Users/", "/home/", "peterkloss", "brain-statusline-scratch"].some((part) =>
        text.includes(part),
      );
    });

    expect(files).toHaveLength(181);
    expect(found).toEqual([]);
  });

  test("records the SHA-256 of each source file that the import read", () => {
    const record = JSON.parse(readFileSync(path.join(REPO_ROOT, FOCUS_SOURCES), "utf-8")) as {
      files: Record<string, string>;
    };
    const names = Object.keys(record.files);

    expect(names.filter((name) => !name.includes("/") && name.endsWith(".json"))).toEqual(
      states.map((state) => `${state.id}.json`),
    );
    expect(names.filter((name) => name.startsWith("font/"))).toHaveLength(29);
    expect(names.filter((name) => name.startsWith("pictures/"))).toHaveLength(5);
    expect(names).toHaveLength(174 + 1 + 29 + 5);
    expect(Object.values(record.files).every((hash) => /^[\da-f]{64}$/u.test(hash))).toBe(true);
  });
});

// The repo data against the captures of the frozen prototype. The frozen folder exists on
// Peter's machine only, so these tests are skipped in each other place.

/** A cell of a capture as the repo must hold it: the test's own reading of the source form. */
function expectedCell(cell: SourceCell): FocusRowCell {
  const char = cell.ch
    .split(" ")
    .map((code) => String.fromCodePoint(Number.parseInt(code.replace("U+", ""), 16)))
    .join("");
  // The log text of the prototype is the one planned difference: the build does not draw it.
  if (cell.fg === LOG) {
    return { char: " " };
  }
  return {
    char,
    ...(cell.fg === "default" ? {} : { fg: cell.fg }),
    ...(cell.bg === "default" ? {} : { bg: cell.bg }),
    ...(cell.bold === 1 ? { bold: true } : {}),
    ...(cell.italic === 1 ? { italic: true } : {}),
    ...(cell.dim === 1 ? { dim: true } : {}),
    ...(cell.underline === 1 ? { underline: true } : {}),
    ...(cell.inverse === 1 ? { inverse: true } : {}),
  };
}

type ComparedState = {
  id: string;
  blocks: { site: FocusSite; y: number; x: number; width: number; rows: number }[];
  logCells: number;
};

/** The four states of the cell compare, with the place of each block as read from the source. */
const COMPARED_STATES: ComparedState[] = [
  {
    id: "main-full-210x60-06-model-dialog",
    blocks: [
      { site: "band", y: 33, x: 0, width: 205, rows: 20 },
      { site: "statusline", y: 57, x: 2, width: 206, rows: 2 },
    ],
    logCells: 0,
  },
  {
    id: "main-full-160x44-03-focus-directory-copy",
    blocks: [{ site: "statusline", y: 39, x: 2, width: 156, rows: 4 }],
    logCells: 89,
  },
  {
    id: "main-classic-210x60-34-pane-fallback",
    blocks: [
      { site: "pane", y: 10, x: 2, width: 206, rows: 24 },
      { site: "statusline", y: 39, x: 2, width: 206, rows: 2 },
    ],
    logCells: 0,
  },
  {
    id: "main-full-210x60-34-pane-fallback",
    blocks: [
      { site: "pane", y: 1, x: 121, width: 89, rows: 26 },
      { site: "statusline", y: 57, x: 2, width: 206, rows: 2 },
    ],
    logCells: 0,
  },
];

describe.skipIf(!existsSync(FROZEN_GOLDEN))(
  "the captures of the frozen prototype (skipped without the frozen folder)",
  () => {
    test("a second run of the import writes the same files", () => {
      const files = importFocus(FROZEN_GOLDEN);

      expect(staleFiles(files, REPO_ROOT)).toEqual([]);
      expect([...files.keys()].toSorted()).toEqual(dataFiles());
    }, 120_000);

    test.each(COMPARED_STATES)("$id equals its capture cell by cell", (expected) => {
      const source = JSON.parse(
        readFileSync(path.join(FROZEN_GOLDEN, `${expected.id}.json`), "utf-8"),
      ) as SourceState;
      const state = loadFocusState(expected.id);

      expect(
        state.blocks.map(({ site, y, x, width, rows }) => ({
          site,
          y,
          x,
          width,
          rows: rows.length,
        })),
      ).toEqual(expected.blocks);
      let logCells = 0;
      for (const block of state.blocks) {
        for (const [index, line] of block.rows.entries()) {
          const sourceRow = source.cells[block.y + index] ?? [];
          // Inside the columns of the mod each cell is compared; outside them, no cell is.
          expect(line.map((cell) => cell !== null)).toEqual(
            sourceRow.map((cell) => cell.x >= block.x && cell.x < block.x + block.width),
          );
          expect(line.slice(block.x, block.x + block.width)).toEqual(
            sourceRow.slice(block.x, block.x + block.width).map((cell) => expectedCell(cell)),
          );
          expect(sourceRow.every((cell) => cell.w === 1)).toBe(true);
          logCells += sourceRow.filter((cell) => cell.fg === LOG).length;
        }
      }
      expect(logCells).toBe(expected.logCells);
      expect([state.keys, state.prompt, state.pictureCommands]).toEqual([
        [...source.keys],
        source.prompt,
        [...source.pictures],
      ]);
    });
  },
);
