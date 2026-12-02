import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { GLYPH_SETS } from "../../../../mod/ui/glyphs";
import { glyphFactsOf, glyphSha256 } from "../../golden/focus-glyphs";
import { buildStatuslineFont, statuslineGlyphs } from "../build";
import { buildFullFont } from "../full-font";
import { codeText, readSourceFont, writeFont } from "../tables";
import type { Glyph, SourceFont } from "../tables";
import { UI_SHAPE_SETS, uiShapeGlyphs } from "../ui-glyphs";

// The glyph sets of the keyboard focus and the dialogs that the font build draws from its own
// geometry (SPEC-010 R15.9). The names are those of the font golden of RES-303.
const SHAPE_SET_NAMES = [
  "canadian-low-key-ends",
  "canadian-low-mid-dot",
  "runic-key-ends",
  "runic-panel-edges",
  "p16-segment-outline",
  "p16-chip",
  "p16-option-box-selected",
  "p16-option-box-outline",
  "p16-mid-dot",
];

function sorted(codes: readonly number[] = []): number[] {
  return codes.toSorted((a, b) => a - b);
}

describe("the code table of the shape sets (R15.8, R15.9)", () => {
  test("has the nine shape sets, each with the codes of mod/ui/glyphs.ts", () => {
    const build: Record<string, readonly number[]> = UI_SHAPE_SETS;
    expect(Object.keys(build).toSorted()).toEqual(SHAPE_SET_NAMES.toSorted());
    for (const name of SHAPE_SET_NAMES) {
      expect({ name, codes: sorted(build[name]) }).toEqual({
        name,
        codes: sorted(GLYPH_SETS[name]),
      });
    }
  });

  test("has 56 codes, and no code two times", () => {
    const codes = Object.values(UI_SHAPE_SETS).flat();
    expect(codes).toHaveLength(56);
    expect(new Set(codes).size).toBe(56);
  });
});

describe("uiShapeGlyphs", () => {
  test("stops with a message for a terminal style with no mid dot", () => {
    // A small Mono source built inside the test: the capital F and the letter "e", no U+00B7.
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
    const terminal = readSourceFont(writeFont(glyphs, metrics, new Map()), "mono.ttf");
    expect(() => uiShapeGlyphs(terminal)).toThrow(
      'mono.ttf has no outline at U+00B7: the glyph sets of the keyboard focus need the letter "e" and the mid dot U+00B7 of Google Sans Code Nerd Font Mono',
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

type HashFile = { sets: Record<string, Record<string, string>> };

/** Each code of the shape sets whose glyph in `font` does not have the hash of the frozen font. */
async function wrongGlyphs(font: SourceFont): Promise<{ checked: number; wrong: string[] }> {
  const file = path.join(import.meta.dir, "fixtures/ui-glyph-hashes.json");
  const hashes = (await Bun.file(file).json()) as HashFile;
  const wrong: string[] = [];
  let checked = 0;
  for (const name of SHAPE_SET_NAMES) {
    for (const code of GLYPH_SETS[name] ?? []) {
      checked += 1;
      const hash = font.has(code) ? glyphSha256(glyphFactsOf(font, code)) : "no glyph";
      if (hash !== hashes.sets[name]?.[codeText(code)]) {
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

    test("each glyph of the shape sets in Brain has the hash of the frozen font's glyph (R15.9)", async () => {
      const brain = buildStatuslineFont({ ...(await sources()), copies: [] });
      expect(await wrongGlyphs(readSourceFont(brain, "Brain.ttf"))).toEqual({
        checked: 56,
        wrong: [],
      });
    });

    test("Brain Mono holds each glyph of the shape sets, with the same hash (R10.5)", async () => {
      const { terminal, icons } = await sources();
      const full = buildFullFont({
        terminal,
        statusline: statuslineGlyphs({ terminal, icons, copies: [] }),
      });
      expect(await wrongGlyphs(readSourceFont(full, "BrainMono.ttf"))).toEqual({
        checked: 56,
        wrong: [],
      });
    });
  },
);
