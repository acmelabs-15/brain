import { describe, expect, test } from "bun:test";

import {
  decodeFocusRow,
  encodeFocusRow,
  focusStateCells,
  focusText,
  pictureOf,
} from "../focus-file";
import type { FocusCell, FocusStateFile } from "../focus-file";

// The form of a state of the focus reference in the repo (SPEC-010 R15.11): a row is a list of
// runs, and a run is one text with its colors, a count of equal cells, or a count of cells that
// are not compared.

const EDGE = "\u{16D6}";
const SPACER = "\u{2800}";
/** A picture cell: the kitty placeholder with the marks of its row and its column. */
const PICTURE_LEFT = "\u{10EEEE}\u{305}\u{305}";
const PICTURE_RIGHT = "\u{10EEEE}\u{305}\u{30D}";

/** An escape of a JSON text: a backslash, `u` and 4 hex digits. */
const escape = (hex: string): string => `${"\\"}u${hex}`;

function cells(text: string, style: Omit<FocusCell, "char"> = {}): FocusCell[] {
  return [...text].map((char) => ({ char, ...style }));
}

describe("encodeFocusRow", () => {
  test("joins neighbour cells with the same colors and attributes into one text run", () => {
    const row = [
      ...cells("Model", { fg: "#e6e6e6", bg: "#2f3239", bold: true }),
      ...cells(" on", { fg: "#ffffff", bg: "#2f3239" }),
    ];

    expect(encodeFocusRow(row)).toEqual(["#e6e6e6|#2f3239|bold|Model", "#ffffff|#2f3239|| on"]);
  });

  test("writes 4 or more equal cells as one run with their count", () => {
    const row = [...cells(EDGE.repeat(5), { fg: "#41454e" }), ...cells(`${SPACER}   ab    `, {})];

    expect(encodeFocusRow(row)).toEqual([`#41454e||*5|${EDGE}`, `|||${SPACER}   ab`, "||*4| "]);
  });

  test("writes cells that are not compared as a count with no content", () => {
    const row = [null, null, ...cells("x"), null];

    expect(encodeFocusRow(row)).toEqual(["||not-compared*2|", "|||x", "||not-compared*1|"]);
  });

  test("keeps each attribute of a cell, in one fixed order", () => {
    const row = cells("a", { inverse: true, dim: true, bold: true, underline: true, italic: true });

    expect(encodeFocusRow(row)).toEqual(["||bold+italic+dim+underline+inverse|a"]);
  });

  test("keeps the marks of a picture cell with its cell", () => {
    const row = [
      { char: PICTURE_LEFT, fg: "#e893cc" },
      { char: PICTURE_RIGHT, fg: "#e893cc" },
    ];

    expect(encodeFocusRow(row)).toEqual([`#e893cc|||${PICTURE_LEFT}${PICTURE_RIGHT}`]);
  });
});

describe("decodeFocusRow", () => {
  test("reads each run back into its cells", () => {
    const runs = [
      "||not-compared*2|",
      `#41454e||*5|${EDGE}`,
      "#e6e6e6|#2f3239|bold|Mo",
      `#e893cc|||${PICTURE_LEFT}${PICTURE_RIGHT}`,
      "|||a|b",
    ];

    expect(decodeFocusRow(runs)).toEqual([
      null,
      null,
      ...cells(EDGE.repeat(5), { fg: "#41454e" }),
      ...cells("Mo", { fg: "#e6e6e6", bg: "#2f3239", bold: true }),
      { char: PICTURE_LEFT, fg: "#e893cc" },
      { char: PICTURE_RIGHT, fg: "#e893cc" },
      ...cells("a|b"),
    ]);
  });

  test("gives the same runs again for a row that it read", () => {
    const runs = [
      "||not-compared*121|",
      `#ff6b80|#2f3239|bold*8|${EDGE}`,
      `#7f848e|#2f3239||${SPACER}${SPACER}x`,
      "|#2f3239|*12| ",
    ];

    expect(encodeFocusRow(decodeFocusRow(runs))).toEqual(runs);
  });

  test.each([
    ["an unknown attribute", "||blink|a"],
    ["a count of cells with more than one character", "||*3|ab"],
    ["a count of zero", "||*0|a"],
    ["cells that are not compared, with content", "||not-compared*2|a"],
    ["cells that are not compared, with no count", "||not-compared|"],
    ["a mark that follows no character", "|||\u{305}a"],
    ["a run with no text", "|||"],
  ])("stops at %s", (_name, run) => {
    expect(() => decodeFocusRow([run])).toThrow(/a focus run/u);
  });
});

describe("focusText", () => {
  test("writes each character that is not ASCII as an escape, and reads back equal", () => {
    const value = {
      prompt: "\u{276F} hello",
      rows: [[`#41454e||*5|${EDGE}`, `|||${PICTURE_LEFT}`]],
    };

    const text = focusText(value);

    expect(text).toContain(`"${escape("276f")} hello"`);
    expect(text).toContain(escape("16d6"));
    expect(text).toContain(["dbfb", "deee", "0305", "0305"].map(escape).join(""));
    expect(text).toMatch(/^[\n\u{20}-\u{7E}]*$/u);
    expect(JSON.parse(text)).toEqual(value);
    expect(text.endsWith("}\n")).toBe(true);
  });

  test("puts an array on one line while it fits in 100 columns, else one item on each line", () => {
    const short = ["hello", "ctrl+x", "s"];
    const long = Array.from({ length: 12 }, (_unused, index) => `run number ${index}`);

    expect(focusText({ keys: short, rows: long })).toBe(
      [
        "{",
        '  "keys": ["hello", "ctrl+x", "s"],',
        '  "rows": [',
        ...long.map((run, index) => `    "${run}"${index === long.length - 1 ? "" : ","}`),
        "  ]",
        "}",
        "",
      ].join("\n"),
    );
  });
});

/** A state file with one block of 6 columns: the mod draws columns 1 to 4. */
function stateFile(rows: string[][]): FocusStateFile {
  return {
    id: "main-full-6x9-01-idle",
    state: "idle",
    what: "Idle",
    run: "main",
    renderer: "full",
    screen: { columns: 6, rows: 9 },
    model: "opus",
    fastRow: true,
    directory: "proj",
    keys: ["hello"],
    prompt: "\u{276F} hello",
    pictureCommands: [],
    pictures: [],
    blocks: [{ site: "statusline", y: 6, rows }],
  };
}

describe("focusStateCells", () => {
  test("reads each row of a block back into the full row of the screen", () => {
    const file = stateFile([
      ["||not-compared*1|", "#ffe8ee|#ff6b80||ab", "|||  ", "||not-compared*1|"],
      ["||not-compared*1|", `|||${SPACER}`, "||*3| ", "||not-compared*1|"],
    ]);

    const state = focusStateCells(file);

    expect(state.blocks).toEqual([
      {
        site: "statusline",
        y: 6,
        x: 1,
        width: 4,
        rows: [
          [null, ...cells("ab", { fg: "#ffe8ee", bg: "#ff6b80" }), ...cells("  "), null],
          [null, ...cells(`${SPACER}   `), null],
        ],
      },
    ]);
    expect({ ...state, blocks: file.blocks }).toEqual(file);
  });

  test("stops at a row that does not fill the columns of the screen", () => {
    const file = stateFile([["||not-compared*1|", "|||abc", "||not-compared*1|"]]);

    expect(() => focusStateCells(file)).toThrow(
      "main-full-6x9-01-idle: row 6 has 5 cells, and the screen has 6 columns",
    );
  });

  test("stops at a row with the cells of the mod in other columns than the first row", () => {
    const file = stateFile([
      ["||not-compared*1|", "|||abcd", "||not-compared*1|"],
      ["||not-compared*2|", "|||abc", "||not-compared*1|"],
    ]);

    expect(() => focusStateCells(file)).toThrow(
      "main-full-6x9-01-idle: row 7 does not have the cells of the mod in columns 1 to 4",
    );
  });
});

describe("pictureOf", () => {
  // The id 15242188 is e893cc in hex: a picture cell has the id of its picture as its color.
  const state = { pictures: [{ id: 15_242_188, picture: "top-left" as const }] };

  test("names the picture of a picture cell by its color, and the column by its second mark", () => {
    expect(pictureOf(state, { char: PICTURE_LEFT, fg: "#e893cc" })).toEqual({
      picture: "top-left",
      column: 0,
    });
    expect(pictureOf(state, { char: PICTURE_RIGHT, fg: "#e893cc" })).toEqual({
      picture: "top-left",
      column: 1,
    });
  });

  test("gives nothing for a cell that is no picture cell", () => {
    expect(pictureOf(state, { char: "a", fg: "#e893cc" })).toBeUndefined();
    expect(pictureOf(state, null)).toBeUndefined();
  });

  test("stops at a picture cell with an id that the state does not hold", () => {
    expect(() => pictureOf(state, { char: PICTURE_LEFT, fg: "#e893cd" })).toThrow(
      "a picture cell with no picture of its state: #e893cd",
    );
  });
});
