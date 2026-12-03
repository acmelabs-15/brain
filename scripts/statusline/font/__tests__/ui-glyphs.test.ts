import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { GLYPH_SETS } from "../../../../mod/ui/glyphs";
import { glyphFactsOf, glyphHashSets, glyphSha256 } from "../../golden/focus-glyphs";
import { buildStatuslineFont, statuslineGlyphs } from "../build";
import { buildFullFont } from "../full-font";
import { codeText, readSourceFont, writeFont } from "../tables";
import type { Glyph, SourceFont } from "../tables";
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
// no other letter.
function smallTerminal(): SourceFont {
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
