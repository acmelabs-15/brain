import { describe, expect, test } from "bun:test";
import path from "node:path";

import { decodeFocusRow } from "../../../scripts/statusline/golden/focus-file";
import { movedText } from "../../../scripts/statusline/golden/moved-shapes";
import { labelCells } from "../label";
import { Select, itemAfter, toggled } from "../select";
import {
  cellsOf,
  elements,
  goldenPart,
  goldenRows,
  picturesOf,
  rowNodes,
  rowsOf,
} from "./stand-in";
import type { Node } from "./stand-in";

// SPEC-010 R15.6, R15.8 and RES-303, "Select". The golden states are the Directory dialog of the
// frozen prototype, with its second item chosen. A dialog starts its content in column 3: the
// panel edge and 2 cells. An item is as wide as the content of its dialog.

const DIRECTORY_ITEMS = [
  { title: "Open in Finder", description: "Shows the directory in a new Finder window." },
  { title: "Open in Cursor", description: "Opens the directory as a project in Cursor." },
  { title: "Copy path", description: "Puts the full path of the directory on the clipboard." },
];

describe("the single form of a select (R15.8)", () => {
  test("in a form with blank rows, the items draw the cells of the golden state: the chosen item pink, each other item in an outline #464a54", () => {
    // 210 by 60 in fullscreen rendering: the three items in rows 5 to 16, 198 cells wide.
    const golden = goldenRows("main-full-210x60-24-directory-down-cursor", "band");
    const rows = rowsOf(
      Select({ form: "single", items: DIRECTORY_ITEMS, chosen: 1, width: 198 }, elements),
    );
    expect(rows).toHaveLength(12);
    expect(rows).toEqual(goldenPart(golden, { row: 5, column: 3 }, rows));
  });

  test("in the one-row form, without blank rows, the items draw the cells of the golden state", () => {
    // 160 by 44 in fullscreen rendering: the band has 15 rows, so each item is one row.
    const golden = goldenRows("main-full-160x44-24-directory-down-cursor", "band");
    const rows = rowsOf(
      Select(
        { form: "single", items: DIRECTORY_ITEMS, chosen: 1, width: 148, oneRow: true },
        elements,
      ),
    );
    expect(rows).toHaveLength(3);
    expect(rows).toEqual(goldenPart(golden, { row: 3, column: 3 }, rows));
  });

  test("an item has a title row and a description row, each only where it has text", () => {
    const rows = rowsOf(
      Select(
        {
          form: "single",
          items: [{ title: "Only a title" }, { description: "Only a description." }],
          chosen: 0,
          width: 30,
        },
        elements,
      ),
    );
    const texts = rows.map((row) =>
      row
        .filter((cell) => cell.char >= " " && cell.char <= "~")
        .map((cell) => cell.char)
        .join("")
        .trim(),
    );
    expect(texts).toEqual(["", "Only a title", "", "", "Only a description.", ""]);
    expect(rows.map((row) => row.length)).toEqual([30, 30, 30, 30, 30, 30]);
  });

  test("with a label, the label row lies right above the items", () => {
    const rows = rowsOf(
      Select(
        { form: "single", label: "Open with", items: DIRECTORY_ITEMS, chosen: 0, width: 60 },
        elements,
      ),
    );
    expect(rows).toHaveLength(13);
    expect(rows[0]).toEqual(labelCells("Open with"));
  });
});

describe("Up and Down on a select (R15.6)", () => {
  test("Down goes to the next item and stops at the last one", () => {
    expect(itemAfter(0, 3, "down")).toBe(1);
    expect(itemAfter(2, 3, "down")).toBe(2);
  });

  test("Up goes to the item before and stops at the first one", () => {
    expect(itemAfter(2, 3, "up")).toBe(1);
    expect(itemAfter(0, 3, "up")).toBe(0);
  });
});

// The multi form. No golden state has a multi select: version 5.0 removed the one dialog that
// had it. So these tests hold the multi form to the measures of R15.8, and the last tests
// compare it with the captures of version 4.21, the last version that drew it.

const NO_ROW: Node = { type: "Box", props: { flexDirection: "row", children: [] } };

/** A run of glyphs in one color on another. */
function glyphs(chars: readonly string[], fg: string, bg: string) {
  return chars.map((char) => ({ char, fg, bg }));
}

/** The color of a pixel of a picture, as `#rrggbb`. */
function pixelOf(picture: Record<string, unknown>, x: number, y: number): string {
  const { rgba, width } = picture.source as { rgba: string; width: number };
  const at = 4 * (y * width + x);
  return `#${Buffer.from(rgba, "base64")
    .subarray(at, at + 3)
    .toString("hex")}`;
}

/** The size of each picture of a row. */
function sizesOf(row: Node | undefined) {
  return picturesOf(row ?? NO_ROW).map((picture) => {
    const { width, height } = picture.source as { width: number; height: number };
    return { columns: picture.columns, rows: picture.rows, width, height };
  });
}

/** The rows of a multi select with the three items of the Directory dialog. */
function multiRows(chosen: readonly number[], cursor: number, width: number): Node[] {
  return rowNodes(
    Select({ form: "multi", items: DIRECTORY_ITEMS, chosen, cursor, width }, elements),
  );
}

describe("the multi form of a select (R15.8)", () => {
  test("an item that is not chosen, with the cursor, draws its outline in #ffffff: U+14C4 to U+14CD, and U+1496 and U+1497 at its sides", () => {
    const rows = multiRows([1], 0, 30).map((row) => cellsOf(row));
    const edge = Array.from({ length: 26 });
    expect(rows[0]).toEqual(
      glyphs(
        ["\u{14C4}", "\u{14C6}", ...edge.map(() => "\u{14C8}"), "\u{14C7}", "\u{14C5}"],
        "#ffffff",
        "#2f3239",
      ),
    );
    expect(rows[3]).toEqual(
      glyphs(
        ["\u{14C9}", "\u{14CB}", ...edge.map(() => "\u{14CD}"), "\u{14CC}", "\u{14CA}"],
        "#ffffff",
        "#2f3239",
      ),
    );
    expect([rows[1]?.at(0), rows[1]?.at(-1), rows[2]?.at(0), rows[2]?.at(-1)]).toEqual(
      glyphs(["\u{1496}", "\u{1497}", "\u{1496}", "\u{1497}"], "#ffffff", "#2f3239"),
    );
    // The third item is not chosen and has no cursor: its outline keeps #464a54.
    expect(rows[8]?.[0]).toEqual({ char: "\u{14C4}", fg: "#464a54", bg: "#2f3239" });
  });

  test("a chosen item with the cursor has its top row and its bottom row as pictures, and a white line at each side", () => {
    const [top, title, description, bottom] = multiRows([0], 0, 148);
    // A cell is 19 by 40 px. A picture is at most 100 cells wide.
    const sizes = [
      { columns: 100, rows: 1, width: 1900, height: 40 },
      { columns: 48, rows: 1, width: 912, height: 40 },
    ];
    expect(sizesOf(top)).toEqual(sizes);
    expect(sizesOf(bottom)).toEqual(sizes);
    const keys = [top, bottom].flatMap((row) =>
      picturesOf(row ?? NO_ROW).map((picture) => picture.key),
    );
    expect(new Set(keys).size).toBe(4);
    for (const row of [title, description]) {
      const cells = cellsOf(row ?? NO_ROW);
      expect(cells).toHaveLength(148);
      expect([cells.at(0), cells.at(-1)]).toEqual(
        glyphs(["\u{16DC}", "\u{16DD}"], "#ffffff", "#ff6b80"),
      );
    }
  });

  test("the picture of the top row has a white line of 3 px, 20 px into the row, and a corner of 22.4 px", () => {
    const [left = {}, right = {}] = picturesOf(multiRows([0], 0, 148)[0] ?? NO_ROW);
    // In the middle of the edge: the panel down to 20 px, 3 px of white, then the pink.
    const column = Array.from({ length: 40 }, (_, y) => pixelOf(left, 950, y));
    expect(column).toEqual([
      ...Array.from({ length: 20 }, () => "#2f3239"),
      ...Array.from({ length: 3 }, () => "#ffffff"),
      ...Array.from({ length: 17 }, () => "#ff6b80"),
    ]);
    // The corner is a circle of 22.4 px round the point (22.4, 42.4). On its diagonal the line
    // lies from 19.4 to 22.4 px from that point: outside it the panel, inside it the pink.
    expect([pixelOf(left, 5, 25), pixelOf(left, 7, 27), pixelOf(left, 10, 30)]).toEqual([
      "#2f3239",
      "#ffffff",
      "#ff6b80",
    ]);
    // The right picture ends the row with the same corner, turned round.
    expect([pixelOf(right, 906, 25), pixelOf(right, 904, 27), pixelOf(right, 901, 30)]).toEqual([
      "#2f3239",
      "#ffffff",
      "#ff6b80",
    ]);
  });

  test("the pictures take 1,500,000 bytes or less; a wider item is pink glyphs with the white line at its sides only", () => {
    // 246 cells: two rows of 246 by 19 by 40 pixels of 4 bytes are 1,495,680 bytes.
    const widest = multiRows([0], 0, 246);
    const bytes = [widest[0], widest[3]]
      .flatMap((row) => sizesOf(row))
      .reduce((sum, size) => sum + 4 * size.width * size.height, 0);
    expect(bytes).toBe(1_495_680);
    // 247 cells: 1,501,760 bytes are over the budget.
    const [top, title, description, bottom] = multiRows([0], 0, 247).map((row) => cellsOf(row));
    const edge = Array.from({ length: 243 });
    expect(top).toEqual(
      glyphs(
        ["\u{14BA}", "\u{14BC}", ...edge.map(() => "\u{14BE}"), "\u{14BD}", "\u{14BB}"],
        "#ff6b80",
        "#2f3239",
      ),
    );
    expect(bottom).toEqual(
      glyphs(
        ["\u{14BF}", "\u{14C1}", ...edge.map(() => "\u{14C3}"), "\u{14C2}", "\u{14C0}"],
        "#2f3239",
        "#ff6b80",
      ),
    );
    expect([title?.at(0), title?.at(-1), description?.at(0), description?.at(-1)]).toEqual(
      glyphs(["\u{1496}", "\u{1497}", "\u{1496}", "\u{1497}"], "#ffffff", "#ff6b80"),
    );
  });

  test("in the one-row form a mark shows the item at the cursor", () => {
    const rows = rowsOf(
      Select(
        { form: "multi", items: DIRECTORY_ITEMS, chosen: [1], cursor: 2, width: 100, oneRow: true },
        elements,
      ),
    );
    const bold = (chars: readonly string[]) =>
      glyphs(chars, "#ffffff", "#2f3239").map((cell) => ({ ...cell, bold: true as const }));
    expect(rows.map((row) => row.slice(0, 2))).toEqual([
      bold([" ", " "]),
      bold([" ", " "]),
      bold(["\u{203A}", " "]),
    ]);
    expect(rows.map((row) => row[2]?.fg)).toEqual(["#393d46", "#ff6b80", "#393d46"]);
  });

  test("Space turns the choice of the item at the cursor on or off", () => {
    expect(toggled([0, 2], 1)).toEqual([0, 1, 2]);
    expect(toggled([0, 1, 2], 0)).toEqual([1, 2]);
  });
});

// The fixture: the item rows and the hint row of the "Directory pill" dialog of run h93 (160 by
// 60, fullscreen rendering), and the SHA-256 of the item pictures that the run sent.
type MultiFixture = {
  readonly width: number;
  readonly items: readonly { readonly title: string; readonly description: string }[];
  readonly pictures: readonly {
    readonly edge: string;
    readonly columns: number;
    readonly sha256: string;
  }[];
  readonly states: Record<
    string,
    {
      readonly cursor: number;
      readonly chosen: readonly number[];
      readonly rows: readonly (readonly string[] | { readonly pictures: readonly number[] })[];
    }
  >;
};

const fixture = (await Bun.file(
  path.join(import.meta.dir, "multi-select-4.21.json"),
).json()) as MultiFixture;

describe("the multi form beside the captures of version 4.21 (R15.8)", () => {
  // The drawing code of the items did not change from 4.21 to 5.0, so each item row is equal.
  // The 5.0 rules change the dialog round the items, not the items: the hint row lost its look
  // hint (`hints.test.ts`), and the dialog "Directory pill" with these three items is gone.
  // Two limits of the captures: they have no record of bold, so the test drops it; and a row of
  // pictures is known by the cell counts of its pictures only.
  test.each(["h93-15-160x60-show-look1", "h93-16-160x60-show-down-space"])(
    "the rows of %p: the same cells, and pictures with the same cell counts",
    (name) => {
      const state = fixture.states[name];
      const drawn = rowNodes(
        Select(
          {
            form: "multi",
            items: fixture.items,
            chosen: state?.chosen ?? [],
            cursor: state?.cursor ?? 0,
            width: fixture.width,
          },
          elements,
        ),
      );
      expect(drawn).toHaveLength(12);
      expect(state?.rows).toHaveLength(12);
      for (const [index, row] of drawn.entries()) {
        const captured = state?.rows[index] ?? [];
        if ("pictures" in captured) {
          expect(sizesOf(row).map((size) => size.columns)).toEqual([...captured.pictures]);
        } else {
          const cells = cellsOf(row).map(({ char, fg, bg }) => ({ char, fg, bg }));
          expect(cells).toEqual(
            decodeFocusRow(captured).map((cell) => ({
              // The captures have the plane-16 codes of the shapes that DEC-202 moved.
              char: movedText(cell?.char ?? ""),
              fg: cell?.fg,
              bg: cell?.bg,
            })),
          );
        }
      }
    },
  );

  test("the four pictures of the chosen item with the cursor equal those that run h93 sent, by their SHA-256", () => {
    const rows = rowNodes(
      Select(
        { form: "multi", items: fixture.items, chosen: [0], cursor: 0, width: fixture.width },
        elements,
      ),
    );
    const drawn = [
      { edge: "top", row: rows[0] },
      { edge: "bottom", row: rows[3] },
    ].flatMap(({ edge, row }) =>
      picturesOf(row ?? NO_ROW).map((picture) => ({
        edge,
        columns: picture.columns,
        sha256: new Bun.CryptoHasher("sha256")
          .update(Buffer.from((picture.source as { rgba: string }).rgba, "base64"))
          .digest("hex"),
      })),
    );
    expect(drawn).toEqual(
      fixture.pictures.map(({ edge, columns, sha256 }) => ({ edge, columns, sha256 })),
    );
  });
});
