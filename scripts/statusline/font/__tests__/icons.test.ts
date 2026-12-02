import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { iconCopies, nameListCodes, nerdFontsRelease } from "../icons";
import { NAME_LIST } from "../names";
import type { Cell } from "../shapes";
import { boxOf, FontBuildError, readSourceFont, writeFont } from "../tables";
import type { Contour, FontMetrics, Glyph, SourceFont } from "../tables";

// The cell of Google Sans Code Nerd Font Mono: 1200 units wide, cap height 1432 (RES-274).
const CELL: Cell = { width: 1200, top: 1932, bottom: -572, capHeight: 1432 };
const METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1047,
  underlinePosition: -200,
  underlineThickness: 100,
};
const NOTDEF: Glyph = { cp: null, contours: [], advance: 1200 };

function rectangle(xMin: number, yMin: number, xMax: number, yMax: number): Contour[] {
  return [
    [
      { x: xMin, y: yMin, on: true },
      { x: xMin, y: yMax, on: true },
      { x: xMax, y: yMax, on: true },
      { x: xMax, y: yMin, on: true },
    ],
  ];
}

/** A source font with the given glyphs and the version string of a Nerd Fonts build. */
function iconFont(glyphs: Glyph[], version = "Version 7.001;Nerd Fonts 3.5.1"): SourceFont {
  const bytes = writeFont(
    [NOTDEF, ...glyphs],
    METRICS,
    new Map([
      [1, "Icons Test"],
      [5, version],
    ]),
  );
  return readSourceFont(bytes, "icons.ttf");
}

function icon(cp: number, contours: Contour[]): Glyph {
  return { cp, contours, advance: 1200 };
}

function copyAt(copies: Glyph[], cp: number): Glyph | undefined {
  return copies.find((g) => g.cp === cp);
}

describe("iconCopies: the size and place of a copy (R10.4, DEC-136)", () => {
  test("makes a tall icon as high as a capital letter, centered on x 600 and y 716", () => {
    // 500 wide and 1000 high: the cap height limits the scale to 1.432.
    const font = iconFont([icon(0xe7_25, rectangle(100, -200, 600, 800))]);
    const { copies } = iconCopies(font, [0xe7_25], CELL);
    expect(copies).toHaveLength(1);
    expect(copies[0]?.contours).toEqual(rectangle(242, 0, 958, 1432));
  });

  test("limits a wide icon to 1700 units, centered on the middle of a capital letter", () => {
    // 2000 wide and 500 high: the width rule limits the scale to 0.85.
    const font = iconFont([icon(0xe7_25, rectangle(0, 0, 2000, 500))]);
    const { copies } = iconCopies(font, [0xe7_25], CELL);
    expect(boxOf(copies[0]?.contours ?? [])).toEqual({
      xMin: -250,
      yMin: 504,
      xMax: 1450,
      yMax: 929,
    });
  });

  test("gives each copy the advance of one cell", () => {
    const font = iconFont([icon(0xe7_25, rectangle(0, 0, 2000, 500))]);
    expect(iconCopies(font, [0xe7_25], CELL).copies[0]?.advance).toBe(1200);
  });

  test("writes the points as the fontTools pens do (RES-291 B2)", () => {
    // A contour that starts off the curve, a contour whose last point repeats its first point,
    // and a contour of one point.
    const contours: Contour[] = [
      [
        { x: 0, y: 500, on: false },
        { x: 0, y: 0, on: true },
        { x: 1000, y: 0, on: true },
        { x: 1000, y: 1000, on: true },
      ],
      [
        { x: 0, y: 0, on: true },
        { x: 1000, y: 1000, on: true },
        { x: 1000, y: 0, on: true },
        { x: 0, y: 0, on: true },
      ],
      [{ x: 500, y: 500, on: true }],
    ];
    const font = iconFont([icon(0xe7_25, contours)]);
    // Scale 1.432, the box 0..1000 on both axes: x = 1.432 x - 116, y = 1.432 y.
    expect(iconCopies(font, [0xe7_25], CELL).copies[0]?.contours).toEqual([
      [
        { x: -116, y: 0, on: true },
        { x: 1316, y: 0, on: true },
        { x: 1316, y: 1432, on: true },
        { x: -116, y: 716, on: false },
      ],
      [
        { x: -116, y: 0, on: true },
        { x: 1316, y: 1432, on: true },
        { x: 1316, y: 0, on: true },
      ],
    ]);
  });
});

describe("iconCopies: which icons get a copy (R5.3, R5.4)", () => {
  test("puts each icon at its copy code and lists the copied source codes in order", () => {
    const font = iconFont([
      icon(0xec_7d, rectangle(0, 0, 1000, 1000)),
      icon(0xe7_25, rectangle(0, 0, 1000, 1000)),
      icon(0xf_02_56, rectangle(0, 0, 1000, 1000)),
    ]);
    const { copies, sourceCodes } = iconCopies(font, [0xf_02_56, 0xec_7d, 0xe7_25], CELL);
    expect(copies.map((g) => g.cp).toSorted((a, b) => (a ?? 0) - (b ?? 0))).toEqual([
      0x10_42_56, 0x10_e7_25, 0x10_ec_7d,
    ]);
    expect(sourceCodes).toEqual([0xe7_25, 0xec_7d, 0xf_02_56]);
    expect(copyAt(copies, 0x10_ec_7d)?.contours).toEqual(rectangle(-116, 0, 1316, 1432));
  });

  test("skips a code that the font does not hold and an icon with no outline", () => {
    const font = iconFont([icon(0xec_7d, rectangle(0, 0, 1000, 1000)), icon(0xec_03, [])]);
    const { copies, sourceCodes, skipped } = iconCopies(font, [0xec_7d, 0xec_03, 0xe7_25], CELL);
    expect(copies.map((g) => g.cp)).toEqual([0x10_ec_7d]);
    expect(sourceCodes).toEqual([0xec_7d]);
    expect(skipped).toEqual([
      { code: 0xec_03, reason: "the glyph has no outline" },
      { code: 0xe7_25, reason: "the font has no glyph at this code" },
    ]);
  });

  test("copies a code of the list one time", () => {
    const font = iconFont([icon(0xec_7d, rectangle(0, 0, 1000, 1000))]);
    expect(iconCopies(font, [0xec_7d, 0xec_7d], CELL).copies).toHaveLength(1);
  });

  test("stops when two icons get the same copy code", () => {
    const font = iconFont([
      icon(0xe0_01, rectangle(0, 0, 1000, 1000)),
      icon(0x1_e0_01, rectangle(0, 0, 1000, 1000)),
    ]);
    expect(() => iconCopies(font, [0xe0_01, 0x1_e0_01], CELL)).toThrow(
      new FontBuildError("U+E001 and U+1E001 both get the copy code U+10E001"),
    );
  });

  test("stops on a composite glyph (R10.2)", () => {
    const bytes = writeFont(
      [NOTDEF, icon(0xec_7d, rectangle(0, 0, 1000, 1000))],
      METRICS,
      new Map([[5, "Version 7.001;Nerd Fonts 3.5.1"]]),
    );
    // Glyph 1 holds U+EC7D, and glyph 0 has no record, so its record starts the glyf table.
    const view = new DataView(bytes.buffer);
    for (let i = 0; i < view.getUint16(4); i += 1) {
      const at = 12 + i * 16;
      if (new TextDecoder().decode(bytes.subarray(at, at + 4)) === "glyf") {
        view.setInt16(view.getUint32(at + 8), -1);
      }
    }
    expect(() => iconCopies(readSourceFont(bytes, "icons.ttf"), [0xec_7d], CELL)).toThrow(
      "the glyph at U+EC7D of icons.ttf is a composite glyph; the build reads simple glyphs only",
    );
  });
});

describe("nerdFontsRelease", () => {
  test("reads the release from the version string of the name table", () => {
    expect(nerdFontsRelease(iconFont([]))).toBe("3.5.1");
    const jetBrains = "Version 2.304; ttfautohint (v1.8.4.7-5d5b);Nerd Fonts 3.5.1";
    expect(nerdFontsRelease(iconFont([], jetBrains))).toBe("3.5.1");
  });

  test("stops for a font with no Nerd Fonts release in its version string", () => {
    expect(() => nerdFontsRelease(iconFont([], "Version 7.001"))).toThrow(
      "icons.ttf names no Nerd Fonts release in its version string: the build needs Google Sans Code Nerd Font",
    );
  });
});

describe("nameListCodes", () => {
  test("gives each code of the name list one time, in the order of the list", () => {
    const text = "# a header\nnf-cod-add ea60\nnf-md-circle_small f0256\nnf-cod-plus ea60\n";
    expect(nameListCodes(text)).toEqual([0xea_60, 0xf_02_56]);
  });

  test("reads the 10617 codes of the shipped name list (RES-291 B1)", async () => {
    expect(nameListCodes(await Bun.file(NAME_LIST).text())).toHaveLength(10_617);
  });
});

// The real source. CI has no Nerd Font, so this part runs only where one is installed.
const FONT_FOLDERS = [
  path.join(homedir(), "Library/Fonts"),
  path.join(homedir(), ".local/share/fonts"),
];
const ICONS = FONT_FOLDERS.map((folder) =>
  path.join(folder, "GoogleSansCodeNerdFont-SemiBold.ttf"),
).find((p) => existsSync(p));

describe.skipIf(!ICONS)("the installed Google Sans Code Nerd Font (skipped without it)", () => {
  test("gives 10616 copies, each as high as a capital letter or limited by the width rule", async () => {
    const font = readSourceFont(new Uint8Array(await Bun.file(ICONS ?? "").arrayBuffer()), "Icons");
    const sources = nameListCodes(await Bun.file(NAME_LIST).text());
    const { copies, sourceCodes, skipped } = iconCopies(font, sources, CELL);
    expect(nerdFontsRelease(font)).toBe("3.5.1");
    expect(copies).toHaveLength(10_616);
    expect(sourceCodes).toHaveLength(10_616);
    // cod-blank has no outline (RES-291 B1).
    expect(skipped).toEqual([{ code: 0xec_03, reason: "the glyph has no outline" }]);
    // RES-291 B2: a copy limited by the height is 0 to 6 units under the cap height; one limited by
    // the width is 1700 units wide, less the rounding, and 2 more where the stored box is 1 unit off.
    const wrong = copies.filter((copy) => {
      const box = boxOf(copy.contours);
      if (!box) {
        return true;
      }
      const height = box.yMax - box.yMin;
      const width = box.xMax - box.xMin;
      const heightLimited = height >= CELL.capHeight - 6 && height <= CELL.capHeight;
      const widthLimited = width >= 1700 - 6 && width <= 1700 && height < CELL.capHeight;
      return !(heightLimited || widthLimited);
    });
    expect(wrong.map((g) => g.cp)).toEqual([]);
  });
});
