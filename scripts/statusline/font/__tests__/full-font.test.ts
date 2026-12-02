import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

import { buildStatuslineFontWithIcons, statuslineGlyphs } from "../build";
import { buildFullFont, FULL_FAMILY } from "../full-font";
import { iconCopies } from "../icons";
import { NAME_LIST, nameListCodes } from "../names";
import { cellOf } from "../shapes";
import { readSourceFont, writeFont } from "../tables";
import type { FontMetrics, Glyph, Os2Fields, SourceFont } from "../tables";

// Small source fonts built inside the test, so the test needs no font file on the machine.
const METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1050,
  underlinePosition: -320,
  underlineThickness: 168,
};
// OS/2 fields that differ from the ones of the statusline font, so a test sees where they come from.
const SOURCE_OS2: Os2Fields = {
  weightClass: 600,
  widthClass: 5,
  panose: [2, 11, 5, 9, 3, 5, 2, 4, 2, 4],
  unicodeRanges: [0, 1, 29, 31, 33],
  fsSelection: 0x01_80,
  typoAscender: 1900,
  typoDescender: -600,
  typoLineGap: 40,
  winAscent: 2340,
  winDescent: 868,
  codePageRanges: [0x01_01, 0],
};
const SQUARE = [
  [
    { x: 100, y: 0, on: true },
    { x: 100, y: 1432, on: true },
    { x: 1100, y: 1432, on: true },
    { x: 1100, y: 0, on: true },
  ],
];
const TRIANGLE = [
  [
    { x: 30, y: 0, on: true },
    { x: 600, y: 1432, on: true },
    { x: 1170, y: 0, on: true },
  ],
];
// The left pill cap of Google Sans Code Nerd Font Mono reaches to x 1272 (RES-296).
const CAP = [
  [
    { x: 1, y: -585, on: true },
    { x: 1, y: 1945, on: true },
    { x: 1272, y: 1945, on: true },
    { x: 1272, y: -585, on: true },
  ],
];
const NOTDEF: Glyph = { cp: null, contours: [], advance: 1200 };

/** The characters that the letter sets of R15.9 read: "!" to "~" and the four arrows. */
const LETTER_CODES = [
  ...Array.from({ length: 94 }, (_, index) => 0x21 + index),
  ...Array.from({ length: 4 }, (_, index) => 0x21_90 + index),
];

/**
 * A Mono source: the characters and the mid dot that the glyph sets of R15.9 read, the two pill
 * caps, the spacer, and a divider of its own at U+E0D6. The capital A is a triangle, and each
 * other character a square.
 */
function monoFont(leave: number[] = []): Uint8Array {
  const glyphs: Glyph[] = [
    NOTDEF,
    { cp: 0x20, contours: [], advance: 1200 },
    ...LETTER_CODES.map((cp) => ({
      cp,
      contours: cp === 0x41 ? TRIANGLE : SQUARE,
      advance: 1200,
    })),
    { cp: 0xb7, contours: SQUARE, advance: 1200 },
    { cp: 0x28_00, contours: [], advance: 1200 },
    { cp: 0xe0_b4, contours: CAP, advance: 1200 },
    { cp: 0xe0_b6, contours: CAP, advance: 1200 },
    { cp: 0xe0_d6, contours: TRIANGLE, advance: 1200 },
  ].filter((g) => g.cp === null || !leave.includes(g.cp));
  const names = new Map([
    [0, "Copyright of the source"],
    [1, "Mono Test"],
    [7, "A trademark notice"],
    [13, "The license of the source"],
  ]);
  return writeFont(glyphs, METRICS, names, SOURCE_OS2);
}

function iconFont(): Uint8Array {
  const glyphs = [
    NOTDEF,
    ...[0xec_7d, 0xe7_25].map((cp) => ({ cp, contours: SQUARE, advance: 1200 })),
  ];
  return writeFont(glyphs, METRICS, new Map([[5, "Version 7.001;Nerd Fonts 3.5.1"]]));
}

/** The statusline glyphs of the small sources, with a copy of each icon, as the build makes them. */
function brainGlyphs(terminal: SourceFont, icons: SourceFont): Glyph[] {
  const { copies } = iconCopies(icons, [0xec_7d, 0xe7_25], cellOf(terminal));
  return statuslineGlyphs({ terminal, icons, copies });
}

function fullFont(leave: number[] = []): SourceFont {
  const terminal = readSourceFont(monoFont(leave), "mono.ttf");
  const icons = readSourceFont(iconFont(), "icons.ttf");
  const bytes = buildFullFont({ terminal, statusline: brainGlyphs(terminal, icons) });
  return readSourceFont(bytes, "BrainMono.ttf");
}

const DIVIDERS = [0xe0_d6, 0xe0_d7];

describe("buildFullFont (R10.5)", () => {
  test("names the font family Brain Mono (DEC-169)", () => {
    const font = fullFont();
    expect(FULL_FAMILY).toBe("Brain Mono");
    expect(font.nameRecord(1)).toBe("Brain Mono");
    expect(font.nameRecord(2)).toBe("Regular");
    expect(font.nameRecord(6)).toBe("BrainMono-Regular");
  });

  test("keeps the copyright, the trademark notice and the license of the source", () => {
    const font = fullFont();
    expect([0, 7, 13].map((id) => font.nameRecord(id))).toEqual([
      "Copyright of the source",
      "A trademark notice",
      "The license of the source",
    ]);
  });

  test("holds each letter of the source with its outline and advance", () => {
    const font = fullFont();
    expect(font.outline(0x41).contours).toEqual(TRIANGLE);
    expect(font.outline(0x46).contours).toEqual(SQUARE);
    expect(font.advanceOf(0x41)).toBe(1200);
    expect(font.has(0x20)).toBe(true);
  });

  test("holds the pill caps U+E0B4 and U+E0B6 and the spacer U+2800 of the source", () => {
    const font = fullFont();
    expect(font.outline(0xe0_b6).contours).toEqual(CAP);
    expect(font.outline(0xe0_b4).contours).toEqual(CAP);
    expect(font.has(0x28_00)).toBe(true);
  });

  test("holds each code of Brain with the same outline, except the two dividers", () => {
    const terminal = readSourceFont(monoFont(), "mono.ttf");
    const icons = readSourceFont(iconFont(), "icons.ttf");
    const brain = brainGlyphs(terminal, icons).filter((g) => g.cp !== null);
    const font = fullFont();
    const differ = brain
      .filter(
        (g) => JSON.stringify(font.outline(g.cp ?? 0).contours) !== JSON.stringify(g.contours),
      )
      .map((g) => g.cp);
    // 46 shapes of R10.3, 656 glyphs of the glyph sets of R15.9 and 2 icon copies.
    expect(brain.length).toBe(704);
    expect(differ).toEqual(DIVIDERS);
  });

  test("lets U+E0D6 reach to x -72 and U+E0D7 to x 1272, past the cell, as U+E0B6 does (RES-296)", () => {
    const font = fullFont();
    expect(font.outline(0xe0_d6).box).toEqual({ xMin: -72, yMin: -572, xMax: 1200, yMax: 1932 });
    expect(font.outline(0xe0_d7).box).toEqual({ xMin: 0, yMin: -572, xMax: 1272, yMax: 1932 });
  });

  test("keeps the line of the source: hhea, typo and win metrics, and the typo flag", () => {
    const font = fullFont();
    expect(font.metrics()).toEqual(METRICS);
    expect(font.os2()).toMatchObject({
      weightClass: 600,
      fsSelection: 0x01_80,
      typoAscender: 1900,
      typoDescender: -600,
      typoLineGap: 40,
      winAscent: 2340,
      winDescent: 868,
      panose: SOURCE_OS2.panose,
      codePageRanges: SOURCE_OS2.codePageRanges,
    });
  });

  test("sets the Unicode ranges of the source and of its own codes", () => {
    // Bit 60 private use, 79 Runic, 82 Braille, 90 planes 15 and 16.
    expect(fullFont().os2().unicodeRanges).toEqual([0, 1, 29, 31, 33, 60, 79, 82, 90]);
  });

  test("stops with a message for a source with no pill cap or no spacer", () => {
    expect(() => fullFont([0xe0_b4])).toThrow(
      "mono.ttf has no glyph at U+E0B4: the font Brain Mono needs the pill caps U+E0B4 and U+E0B6 and the spacer U+2800 of Google Sans Code Nerd Font Mono",
    );
    expect(() => fullFont([0x28_00])).toThrow("mono.ttf has no glyph at U+2800");
  });
});

// Core Text loads a font file with no install. The script runs in JavaScript for Automation,
// which macOS has built in. It prints the family name and the codes of the list that the font has.
const CORE_TEXT_LOAD = `
ObjC.import("CoreText");
ObjC.bindFunction("CTFontManagerCreateFontDescriptorsFromURL", ["id", ["id"]]);
ObjC.bindFunction("CTFontCreateWithFontDescriptor", ["id", ["id", "double", "pointer"]]);
ObjC.bindFunction("CTFontCopyFamilyName", ["id", ["id"]]);
ObjC.bindFunction("CTFontCopyCharacterSet", ["id", ["id"]]);
function run(argv) {
  const descriptors = $.CTFontManagerCreateFontDescriptorsFromURL($.NSURL.fileURLWithPath(argv[0]));
  if (descriptors.isNil() || descriptors.count === 0) return JSON.stringify({ loaded: false });
  const font = $.CTFontCreateWithFontDescriptor(descriptors.objectAtIndex(0), 16, null);
  const characters = $.CTFontCopyCharacterSet(font);
  const codes = JSON.parse(argv[1]).filter((cp) => characters.longCharacterIsMember(cp));
  return JSON.stringify({ loaded: true, family: ObjC.unwrap($.CTFontCopyFamilyName(font)), codes });
}`;

type CoreTextResult = { loaded: boolean; family?: string; codes?: number[] };

function coreTextLoad(file: string, codes: number[]): CoreTextResult {
  const run = Bun.spawnSync([
    "osascript",
    "-l",
    "JavaScript",
    "-e",
    CORE_TEXT_LOAD,
    file,
    JSON.stringify(codes),
  ]);
  if (run.exitCode !== 0) {
    throw new Error(`osascript failed: ${run.stderr.toString()}`);
  }
  return JSON.parse(run.stdout.toString()) as CoreTextResult;
}

let work: string;

beforeAll(async () => {
  work = await mkdtemp(`${tmpdir()}/brain-full-font-`);
});

afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

// The letters, a pill cap, the spacer, a divider, a progress icon step and an icon copy.
const CHECK_CODES = [0x41, 0x46, 0xe0_b6, 0x28_00, 0xe0_d7, 0x16_a1, 0x10_ec_7d];

describe.skipIf(process.platform !== "darwin")("Core Text (macOS only)", () => {
  test("loads the full font with the family Brain Mono and its codes", async () => {
    const terminal = readSourceFont(monoFont(), "mono.ttf");
    const icons = readSourceFont(iconFont(), "icons.ttf");
    const file = path.join(work, "BrainMono.ttf");
    await Bun.write(file, buildFullFont({ terminal, statusline: brainGlyphs(terminal, icons) }));
    expect(coreTextLoad(file, CHECK_CODES)).toEqual({
      loaded: true,
      family: "Brain Mono",
      codes: CHECK_CODES,
    });
  });
});

// The real source: Google Sans Code Nerd Font, Mono for the letters and the metrics, the normal
// file for the icons (R10.2). CI has no Nerd Font, so this part runs only on a machine that has
// one installed.
const FONT_FOLDERS = [
  path.join(homedir(), "Library/Fonts"),
  path.join(homedir(), ".local/share/fonts"),
];
function installed(file: string): string | undefined {
  return FONT_FOLDERS.map((folder) => path.join(folder, file)).find((p) => existsSync(p));
}
const MONO = installed("GoogleSansCodeNerdFontMono-SemiBold.ttf");
const ICONS = installed("GoogleSansCodeNerdFont-SemiBold.ttf");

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

    test("Brain Mono holds each code of Brain with the same outline, except the two dividers", async () => {
      const { terminal, icons } = await sources();
      const sourceCodes = nameListCodes(await Bun.file(NAME_LIST).text());
      const brain = readSourceFont(
        buildStatuslineFontWithIcons({ terminal, icons, sources: sourceCodes }).bytes,
        "Brain.ttf",
      );
      const { copies } = iconCopies(icons, sourceCodes, cellOf(terminal));
      const full = readSourceFont(
        buildFullFont({ terminal, statusline: statuslineGlyphs({ terminal, icons, copies }) }),
        "BrainMono.ttf",
      );
      const brainCodes = brain.codes();
      expect(brainCodes).toHaveLength(46 + 656 + 10_616);
      const differ = brainCodes.filter(
        (cp) =>
          !full.has(cp) ||
          JSON.stringify(full.outline(cp).contours) !== JSON.stringify(brain.outline(cp).contours),
      );
      expect(differ).toEqual(DIVIDERS);
      // Each code of the source, with the two dividers of the source replaced.
      const all = new Set([...terminal.codes(), ...brainCodes]);
      expect(full.codes()).toEqual([...all].toSorted((a, b) => a - b));
    });

    test("Brain Mono holds each letter of the source with its outline, composite letters too", async () => {
      const { terminal, icons } = await sources();
      const full = readSourceFont(
        buildFullFont({ terminal, statusline: statuslineGlyphs({ terminal, icons, copies: [] }) }),
        "BrainMono.ttf",
      );
      // A, the capital F, Å (a composite glyph in the source), the pill caps and a Nerd Font icon.
      for (const cp of [0x41, 0x46, 0xc5, 0xe0_b4, 0xe0_b6, 0xf_00_01]) {
        expect(full.outline(cp).contours).toEqual(terminal.flatOutline(cp).contours);
      }
      expect(full.metrics()).toEqual(terminal.metrics());
    });

    test.skipIf(process.platform !== "darwin")(
      "Core Text loads Brain Mono built from it",
      async () => {
        const { terminal, icons } = await sources();
        const sourceCodes = nameListCodes(await Bun.file(NAME_LIST).text());
        const { copies } = iconCopies(icons, sourceCodes, cellOf(terminal));
        const file = path.join(work, "BrainMono-installed.ttf");
        await Bun.write(
          file,
          buildFullFont({ terminal, statusline: statuslineGlyphs({ terminal, icons, copies }) }),
        );
        expect(coreTextLoad(file, CHECK_CODES)).toEqual({
          loaded: true,
          family: "Brain Mono",
          codes: CHECK_CODES,
        });
      },
    );
  },
);
