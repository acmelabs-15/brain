import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";

import { GLYPH_SETS } from "../../../../mod/ui/glyphs";
import { glyphFactsOf, glyphHashSets, glyphSha256 } from "../../golden/focus-glyphs";
import { FROZEN_GOLDEN } from "../../golden/import-focus";
import { buildStatuslineFont, statuslineGlyphs } from "../build";
import { buildFullFont } from "../full-font";
import { boxOf, codeText, readSourceFont, writeFont } from "../tables";
import type { Box, Glyph, SourceFont } from "../tables";
import {
  UI_LETTER_SETS,
  UI_SHAPE_SETS,
  uiGlyphCodes,
  uiLetterGlyphs,
  uiShapeGlyphs,
} from "../ui-glyphs";

// The glyph sets of the keyboard focus and the dialogs that the font build draws from its own
// geometry (SPEC-010 R15.9). The names are those of the font golden of RES-303; the four sets
// that DEC-202 moved out of plane 16 have the name of their new block.
const MOVED_SET_NAMES = [
  "canadian-segment-outline",
  "canadian-chip",
  "canadian-option-box-selected",
  "canadian-option-box-outline",
];
const SHAPE_SET_NAMES = [
  "canadian-low-key-ends",
  "canadian-low-mid-dot",
  "runic-key-ends",
  "runic-panel-edges",
  ...MOVED_SET_NAMES,
  "p16-mid-dot",
];

// The glyph sets that the font build cuts from the letters of the terminal style (R15.9).
const LETTER_SET_NAMES = [
  "canadian-titles-1.5x",
  "canadian-raised-description",
  "canadian-low-key-letters",
  "canadian-low-small-hint-text",
  "canadian-low-labels",
  "canadian-low-arrow-key-letters",
  "cyrillic-labels",
  "glagolitic-key-letters",
  "coptic-arrow-key-letters",
  "p16-small-hint-text",
];

function sorted(codes: readonly number[] = []): number[] {
  return codes.toSorted((a, b) => a - b);
}

/** Expects that `build` has the sets `names` and no other, each with the codes of the mod. */
function expectCodesOfMod(build: Record<string, readonly number[]>, names: string[]): void {
  expect(Object.keys(build).toSorted()).toEqual(names.toSorted());
  for (const name of names) {
    expect({ name, codes: sorted(build[name]) }).toEqual({
      name,
      codes: sorted(GLYPH_SETS[name]),
    });
  }
}

describe("the code table of the glyph sets (R15.8, R15.9)", () => {
  test("has the nine shape sets, each with the codes of mod/ui/glyphs.ts", () => {
    expectCodesOfMod(UI_SHAPE_SETS, SHAPE_SET_NAMES);
  });

  test("has the ten letter sets, each with the codes of mod/ui/glyphs.ts", () => {
    expectCodesOfMod(UI_LETTER_SETS, LETTER_SET_NAMES);
  });

  test("gives the copy code check 656 codes, and no code two times", () => {
    const codes = uiGlyphCodes();
    expect(codes).toHaveLength(656);
    expect(new Set(codes).size).toBe(656);
  });

  test("has the 46 shapes that meet a neighbor cell in U+142C to U+14FF, which Ghostty does not constrain (DEC-202)", () => {
    const moved = MOVED_SET_NAMES.flatMap((name) => [...(GLYPH_SETS[name] ?? [])]);
    expect(moved).toHaveLength(46);
    expect(moved.filter((code) => code < 0x14_2c || code > 0x14_ff)).toEqual([]);
  });

  test("has no code at the old plane-16 codes of those shapes, U+101090 to U+1010CD", () => {
    expect(uiGlyphCodes().filter((code) => code >= 0x10_10_90 && code <= 0x10_10_cd)).toEqual([]);
  });
});

// A small Mono source built inside the test: the capital F and the letter "e", no U+00B7 and
// no other letter. `more` adds characters, each with the same square.
function smallTerminal(more: number[] = []): SourceFont {
  const square = [
    [
      { x: 100, y: 0, on: true },
      { x: 100, y: 1050, on: true },
      { x: 1100, y: 1050, on: true },
      { x: 1100, y: 0, on: true },
    ],
  ];
  const glyphs: Glyph[] = [
    { cp: null, contours: [], advance: 1200 },
    { cp: 0x46, contours: square, advance: 1200 },
    { cp: 0x65, contours: square, advance: 1200 },
    ...more.map((cp) => ({ cp, contours: square, advance: 1200 })),
  ];
  const metrics = {
    unitsPerEm: 2000,
    ascent: 1932,
    descent: -572,
    lineGap: 0,
    capHeight: 1432,
    xHeight: 1050,
    underlinePosition: -320,
    underlineThickness: 168,
  };
  return readSourceFont(writeFont(glyphs, metrics, new Map()), "mono.ttf");
}
const NEEDS =
  'the glyph sets of the keyboard focus need the characters "!" to "~", the mid dot U+00B7 and the arrows U+2190 to U+2193 of Google Sans Code Nerd Font Mono';

describe("a terminal style that lacks a glyph that the glyph sets read", () => {
  test("uiShapeGlyphs stops with a message for a terminal style with no mid dot", () => {
    expect(() => uiShapeGlyphs(smallTerminal())).toThrow(
      `mono.ttf has no outline at U+00B7: ${NEEDS}`,
    );
  });

  test("uiLetterGlyphs stops with a message for a terminal style with no letter M", () => {
    // The first letter that a set reads is the M of the title "Model".
    expect(() => uiLetterGlyphs(smallTerminal())).toThrow(
      `mono.ttf has no outline at U+004D: ${NEEDS}`,
    );
  });
});

// The frame of the shapes is x 6 to 1193.5. One pixel of the reference setup is 62.5 units, and
// the cell of Ghostty there has its pixel lines at x 6.25 and y -500 (RES-309). An overlap is
// the pixel column beside the cell, with its edges on whole units inside it: x -56 to 6 at the
// left, x 1194 to 1256 at the right. The descent of the terminal style is -572.
describe("the overlap of the shapes that meet a neighbor cell (DEC-202, RES-309)", () => {
  // The shapes of the four sets depend on the width of the cell only, so the small source with a
  // mid dot draws them as the real source does.
  const boxes = new Map(
    uiShapeGlyphs(smallTerminal([0xb7])).map((glyph) => [glyph.cp, boxOf(glyph.contours)]),
  );
  const boxAt = (code: number): Box => boxes.get(code) ?? { xMin: 0, yMin: 0, xMax: 0, yMax: 0 };
  const acrossOf = (code: number): number[] => [boxAt(code).xMin, boxAt(code).xMax];

  test("the middle piece of each row of the four sets runs 1 px past each side of its cell", () => {
    // The top line and the bottom line of a segment control, the two rows of the chip, of the
    // filled item box and of the item outline.
    const middles = [0x14_94, 0x14_95, 0x14_ac, 0x14_ad, 0x14_be, 0x14_c3, 0x14_c8, 0x14_cd];
    expect(middles.map((code) => acrossOf(code))).toEqual(middles.map(() => [-56, 1256]));
  });

  test("a piece of a left end runs 1 px past its right side, and its mirror image past its left side", () => {
    // The top corner of the segment outline, of the chip, of the filled item box and of the item
    // outline: the left one, then the right one.
    expect([0x14_90, 0x14_ae, 0x14_ba, 0x14_c4].map((code) => boxAt(code).xMax)).toEqual([
      1256, 1256, 1256, 1256,
    ]);
    expect([0x14_91, 0x14_af, 0x14_bb, 0x14_c5].map((code) => boxAt(code).xMin)).toEqual([
      -56, -56, -56, -56,
    ]);
  });

  test("the cell next to a corner runs 1 px past both of its sides", () => {
    // The top row of the segment outline, of the chip, of the filled item box and of the outline.
    const nexts = [0x14_9c, 0x14_a4, 0x14_bc, 0x14_c6];
    expect(nexts.map((code) => acrossOf(code))).toEqual(nexts.map(() => [-56, 1256]));
  });

  test("each piece of a fill runs to y -625, lower than the descent; a piece of a line keeps y -506", () => {
    const chip = [0x14_a4, 0x14_a5, 0x14_a6, 0x14_a7, 0x14_ac, 0x14_ad, 0x14_ae, 0x14_af, 0x14_b0];
    const filledItemBox = [0x14_ba, 0x14_bb, 0x14_bc, 0x14_bd, 0x14_be, 0x14_bf, 0x14_c0, 0x14_c3];
    for (const code of [...chip, 0x14_b1, ...filledItemBox, 0x14_c1, 0x14_c2]) {
      expect({ code: codeText(code), bottom: boxAt(code).yMin }).toEqual({
        code: codeText(code),
        bottom: -625,
      });
    }
    // The side line of an outline, and the corner of an item outline with its side line.
    expect([0x14_96, 0x14_97, 0x14_c4].map((code) => boxAt(code).yMin)).toEqual([-506, -506, -506]);
  });

  test("the part outside a bottom corner of a fill runs 1 px past the outer side of its cell", () => {
    // The chip, then the filled item box: the left corner, then the right corner.
    expect([0x14_b0, 0x14_bf].map((code) => boxAt(code).xMin)).toEqual([-56, -56]);
    expect([0x14_b1, 0x14_c0].map((code) => boxAt(code).xMax)).toEqual([1256, 1256]);
  });
});

// The real source: Google Sans Code Nerd Font, Mono for the metrics and the letters, the normal
// file for the icons (R10.2). The frozen font comes from the SemiBold files of Nerd Fonts 3.5.1,
// so the hashes hold for that source. CI has no Nerd Font, so this part runs only where it is
// installed.
const FONT_FOLDERS = [
  path.join(homedir(), "Library/Fonts"),
  path.join(homedir(), ".local/share/fonts"),
];
function installed(file: string): string | undefined {
  return FONT_FOLDERS.map((folder) => path.join(folder, file)).find((p) => existsSync(p));
}
const MONO = installed("GoogleSansCodeNerdFontMono-SemiBold.ttf");
const ICONS = installed("GoogleSansCodeNerdFont-SemiBold.ttf");
/** The font of the frozen prototype: on Peter's machine only. */
const FROZEN_FONT = path.join(FROZEN_GOLDEN, "../font/BrainR89.ttf");

/** Each code of the sets `names` whose glyph in `font` does not have the hash of the font golden. */
function wrongGlyphs(font: SourceFont, names: string[]): { checked: number; wrong: string[] } {
  const hashes = glyphHashSets(path.join(import.meta.dir, "../../../.."));
  const wrong: string[] = [];
  let checked = 0;
  for (const name of names) {
    for (const code of GLYPH_SETS[name] ?? []) {
      checked += 1;
      const hash = font.has(code) ? glyphSha256(glyphFactsOf(font, code)) : "no glyph";
      if (hash !== hashes[name]?.[codeText(code)]) {
        wrong.push(`${name} ${codeText(code)}`);
      }
    }
  }
  return { checked, wrong };
}

async function readInstalled(file: string | undefined, label: string): Promise<SourceFont> {
  return readSourceFont(new Uint8Array(await Bun.file(file ?? "").arrayBuffer()), label);
}

describe.skipIf(!(MONO && ICONS))(
  "the installed Google Sans Code Nerd Font (skipped without it)",
  () => {
    async function sources(): Promise<{ terminal: SourceFont; icons: SourceFont }> {
      return {
        terminal: await readInstalled(MONO, "Mono"),
        icons: await readInstalled(ICONS, "Icons"),
      };
    }

    test("each glyph of the shape sets in Brain has the hash of the font golden (R15.9)", async () => {
      const brain = buildStatuslineFont({ ...(await sources()), copies: [] });
      expect(wrongGlyphs(readSourceFont(brain, "Brain.ttf"), SHAPE_SET_NAMES)).toEqual({
        checked: 56,
        wrong: [],
      });
    });

    test("each glyph of the letter sets in Brain has the hash of the frozen font's glyph (R15.9)", async () => {
      const brain = buildStatuslineFont({ ...(await sources()), copies: [] });
      expect(wrongGlyphs(readSourceFont(brain, "Brain.ttf"), LETTER_SET_NAMES)).toEqual({
        checked: 600,
        wrong: [],
      });
    });

    // DEC-202: the reference setup draws each pixel as before, because the body of a moved shape
    // is the glyph of the frozen font, and the overlap is added contours.
    test.skipIf(!existsSync(FROZEN_FONT))(
      "each of the 46 moved shapes starts with the outline of the frozen font at its plane-16 code",
      async () => {
        const brain = readSourceFont(
          buildStatuslineFont({ ...(await sources()), copies: [] }),
          "Brain.ttf",
        );
        const frozen = await readInstalled(FROZEN_FONT, "BrainR89.ttf");
        const moved = MOVED_SET_NAMES.flatMap((name) => [...(GLYPH_SETS[name] ?? [])]);
        const wrong = moved.filter((code) => {
          const body = frozen.outline(code + 0xf_fc_00).contours;
          const built = brain.outline(code).contours.slice(0, body.length);
          return body.length === 0 || !isDeepStrictEqual(built, body);
        });
        expect(wrong.map((code) => codeText(code))).toEqual([]);
      },
    );

    test("Brain Mono holds each glyph of the 19 glyph sets, with the same hash (R10.5)", async () => {
      const { terminal, icons } = await sources();
      const full = buildFullFont({
        terminal,
        statusline: statuslineGlyphs({ terminal, icons, copies: [] }),
      });
      const names = [...SHAPE_SET_NAMES, ...LETTER_SET_NAMES];
      expect(wrongGlyphs(readSourceFont(full, "BrainMono.ttf"), names)).toEqual({
        checked: 656,
        wrong: [],
      });
    });
  },
);
