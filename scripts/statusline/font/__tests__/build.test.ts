import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

import { buildStatuslineFont, buildStatuslineFontWithIcons, FAMILY } from "../build";
import { NAME_LIST, nameListCodes } from "../names";
import { familyOf, FONT_INFO } from "../output";
import { statuslineShapes } from "../shapes";
import { FontBuildError, readSourceFont, writeFont } from "../tables";
import type { FontMetrics, Glyph } from "../tables";

// Small source fonts built inside the test, so the test needs no font file on the machine.
const TERMINAL_METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1047,
  underlinePosition: -200,
  underlineThickness: 100,
};
const SQUARE = [
  [
    { x: 100, y: 0, on: true },
    { x: 100, y: 1432, on: true },
    { x: 1100, y: 1432, on: true },
    { x: 1100, y: 0, on: true },
  ],
];
const NOTDEF: Glyph = { cp: null, contours: [], advance: 1200 };

/** The characters that the letter sets of R15.9 read: "!" to "~" and the four arrows. */
const LETTER_CODES = [
  ...Array.from({ length: 94 }, (_, index) => 0x21 + index),
  ...Array.from({ length: 4 }, (_, index) => 0x21_90 + index),
];

/**
 * A Mono source with the characters and the mid dot that the glyph sets of R15.9 read, the
 * capital F among them, and the pill caps and the spacer that Brain Mono needs.
 */
function terminalFont(): Uint8Array {
  const glyphs = [
    NOTDEF,
    ...LETTER_CODES.map((cp) => ({ cp, contours: SQUARE, advance: 1200 })),
    { cp: 0xb7, contours: SQUARE, advance: 1200 },
    { cp: 0x28_00, contours: [], advance: 1200 },
    { cp: 0xe0_b4, contours: SQUARE, advance: 1200 },
    { cp: 0xe0_b6, contours: SQUARE, advance: 1200 },
  ];
  return writeFont(glyphs, TERMINAL_METRICS, new Map([[1, "Terminal Test"]]));
}

function iconFont(codes: number[]): Uint8Array {
  const glyphs = [NOTDEF, ...codes.map((cp) => ({ cp, contours: SQUARE, advance: 1200 }))];
  return writeFont(
    glyphs,
    TERMINAL_METRICS,
    new Map([
      [1, "Icons Test"],
      [5, "Version 7.001;Nerd Fonts 3.5.1"],
    ]),
  );
}

/** The icon font with U+EC7D as a composite glyph: its contour count set to -1. */
function iconFontWithCompositeWorktreeIcon(): Uint8Array {
  const bytes = iconFont([0xec_7d]);
  const view = new DataView(bytes.buffer);
  let glyf = 0;
  for (let i = 0; i < view.getUint16(4); i += 1) {
    const at = 12 + i * 16;
    if (new TextDecoder().decode(bytes.subarray(at, at + 4)) === "glyf") {
      glyf = view.getUint32(at + 8);
    }
  }
  // Glyph 1 holds U+EC7D, and glyph 0 has no record, so its record starts the glyf table.
  view.setInt16(glyf, -1);
  return bytes;
}

function build(terminal: Uint8Array, icons: Uint8Array, copies: Glyph[] = []): Uint8Array {
  return buildStatuslineFont({
    terminal: readSourceFont(terminal, "terminal.ttf"),
    icons: readSourceFont(icons, "icons.ttf"),
    copies,
  });
}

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

const SHAPE_CODES = statuslineShapes({ width: 1200, top: 1932, bottom: -572, capHeight: 1432 }).map(
  (g) => g.cp ?? 0,
);

let work: string;

beforeAll(async () => {
  work = await mkdtemp(`${tmpdir()}/brain-font-`);
});

afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("buildStatuslineFont", () => {
  test("names the font family Brain (DEC-158)", () => {
    const font = readSourceFont(build(terminalFont(), iconFont([0xec_7d])), "Brain.ttf");
    expect(FAMILY).toBe("Brain");
    expect(font.nameRecord(1)).toBe("Brain");
    expect(font.nameRecord(4)).toBe("Brain");
    expect(font.nameRecord(6)).toBe("Brain-Regular");
  });

  test("copies the cell, the cap height and the x-height of the terminal style (R10.4)", () => {
    const font = readSourceFont(build(terminalFont(), iconFont([0xec_7d])), "Brain.ttf");
    expect(font.metrics()).toEqual(TERMINAL_METRICS);
  });

  test("holds each shape of R10.3", () => {
    const font = readSourceFont(build(terminalFont(), iconFont([0xec_7d])), "Brain.ttf");
    expect(SHAPE_CODES.filter((cp) => !font.has(cp))).toEqual([]);
  });

  test("holds the glyphs given as copies, beside the shapes", () => {
    const copy: Glyph = { cp: 0x10_ec_7d, contours: SQUARE, advance: 1200 };
    const font = readSourceFont(build(terminalFont(), iconFont([0xec_7d]), [copy]), "Brain.ttf");
    expect(font.outline(0x10_ec_7d).contours).toEqual(SQUARE);
  });

  test("stops with a message for an icon source with no U+EC7D", () => {
    expect(() => build(terminalFont(), iconFont([0xe7_25]))).toThrow(
      "icons.ttf has no glyph at U+EC7D: the build needs Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer",
    );
  });

  test("stops with a message for an icon source with a composite glyph", () => {
    expect(() => build(terminalFont(), iconFontWithCompositeWorktreeIcon())).toThrow(
      "the glyph at U+EC7D of icons.ttf is a composite glyph; the build reads simple glyphs only",
    );
  });

  test("stops when the two sources have different units per em", () => {
    const icons = writeFont(
      [NOTDEF, { cp: 0xec_7d, contours: SQUARE, advance: 1200 }],
      { ...TERMINAL_METRICS, unitsPerEm: 1000 },
      new Map(),
    );
    expect(() => build(terminalFont(), icons)).toThrow(FontBuildError);
  });
});

describe("buildStatuslineFontWithIcons (R10.3)", () => {
  test("holds a copy of each icon at its copy code, and names the copied codes", () => {
    const built = buildStatuslineFontWithIcons({
      terminal: readSourceFont(terminalFont(), "terminal.ttf"),
      icons: readSourceFont(iconFont([0xec_7d, 0xf_02_56]), "icons.ttf"),
      sources: [0xf_02_56, 0xe7_25, 0xec_7d],
    });
    expect(built.nerdFonts).toBe("3.5.1");
    expect(built.sourceCodes).toEqual([0xec_7d, 0xf_02_56]);
    expect(built.skipped).toEqual([
      { code: 0xe7_25, reason: "the font has no glyph at this code" },
    ]);
    const font = readSourceFont(built.bytes, "Brain.ttf");
    expect([0x10_ec_7d, 0x10_42_56, 0x10_e7_25].map((cp) => font.has(cp))).toEqual([
      true,
      true,
      false,
    ]);
    expect(SHAPE_CODES.filter((cp) => !font.has(cp))).toEqual([]);
  });
});

describe("the command bun run statusline:font", () => {
  const BUILD = path.join(import.meta.dir, "../build.ts");

  async function sources(): Promise<[string, string]> {
    const terminal = path.join(work, "terminal.ttf");
    const icons = path.join(work, "icons.ttf");
    await Bun.write(terminal, terminalFont());
    await Bun.write(icons, iconFont([0xec_7d, 0xe7_25]));
    return [terminal, icons];
  }

  function run(args: string[], env: Record<string, string | undefined> = {}) {
    const result = Bun.spawnSync(["bun", BUILD, ...args], {
      env: { ...process.env, CLAUDE_PLUGIN_DATA: undefined, ...env },
    });
    return { code: result.exitCode, out: result.stdout.toString(), err: result.stderr.toString() };
  }

  test("a second build leaves one file of Brain and one of Brain Mono, and writes statusline-font.json", async () => {
    const [terminal, icons] = await sources();
    const fonts = path.join(work, "cli-fonts");
    const data = path.join(work, "cli-data");
    expect(run([terminal, icons, fonts, data]).code).toBe(0);
    const second = run([terminal, icons, fonts], { CLAUDE_PLUGIN_DATA: data });
    expect(second).toMatchObject({ code: 0, err: "" });
    expect(second.out).toContain(`saved ${path.join(fonts, "Brain.ttf")}: the font Brain`);
    expect(second.out).toContain(`saved ${path.join(fonts, "BrainMono.ttf")}: the font Brain Mono`);
    const files = await readdir(fonts);
    files.sort();
    expect(files).toEqual(["Brain.ttf", "BrainMono.ttf"]);
    const families = await Promise.all(files.map((f) => familyOf(path.join(fonts, f))));
    expect(families).toEqual(["Brain", "Brain Mono"]);
    expect(await Bun.file(path.join(data, FONT_INFO)).json()).toEqual({
      family: "Brain",
      nerdFonts: "3.5.1",
      sourceCodes: [0xe7_25, 0xec_7d],
    });
  });

  test("asks for the data folder when CLAUDE_PLUGIN_DATA is not set", async () => {
    const [terminal, icons] = await sources();
    const result = run([terminal, icons, path.join(work, "no-data-fonts")]);
    expect(result.code).toBe(2);
    expect(result.err).toContain("usage:");
  });

  test("stops with a message for a font file that does not exist", () => {
    const result = run(["missing.ttf", "missing.ttf", work, work]);
    expect(result).toMatchObject({
      code: 1,
      err: "The font build stopped: no font file at missing.ttf\n",
    });
  });
});

describe.skipIf(process.platform !== "darwin")("Core Text (macOS only)", () => {
  test("loads the built font with the family Brain and each shape", async () => {
    const file = path.join(work, "Brain.ttf");
    await Bun.write(file, build(terminalFont(), iconFont([0xec_7d])));
    const result = coreTextLoad(file, SHAPE_CODES);
    expect(result).toEqual({ loaded: true, family: "Brain", codes: SHAPE_CODES });
  });

  test("loads no font from a file that is not a font", async () => {
    const file = path.join(work, "not-a-font.ttf");
    await Bun.write(file, "not a font");
    expect(coreTextLoad(file, SHAPE_CODES)).toEqual({ loaded: false });
  });
});

// The real source: Google Sans Code Nerd Font, Mono for the metrics and the normal file for the
// icons (R10.2). CI has no Nerd Font, so this part runs only on a machine that has one installed.
const FONT_FOLDERS = [
  path.join(homedir(), "Library/Fonts"),
  path.join(homedir(), ".local/share/fonts"),
];
function installed(file: string): string | undefined {
  return FONT_FOLDERS.map((folder) => path.join(folder, file)).find((p) => existsSync(p));
}
const MONO = installed("GoogleSansCodeNerdFontMono-SemiBold.ttf");
const ICONS = installed("GoogleSansCodeNerdFont-SemiBold.ttf");

describe.skipIf(!(MONO && ICONS))(
  "the installed Google Sans Code Nerd Font (skipped without it)",
  () => {
    async function buildFromInstalled(): Promise<Uint8Array> {
      const terminal = readSourceFont(
        new Uint8Array(await Bun.file(MONO ?? "").arrayBuffer()),
        "Mono",
      );
      const icons = readSourceFont(
        new Uint8Array(await Bun.file(ICONS ?? "").arrayBuffer()),
        "Icons",
      );
      return buildStatuslineFont({ terminal, icons, copies: [] });
    }

    test("builds Brain with the cell, cap height and x-height of the SemiBold style", async () => {
      const font = readSourceFont(await buildFromInstalled(), "Brain.ttf");
      const { ascent, descent, capHeight, xHeight } = font.metrics();
      expect({ ascent, descent, capHeight, xHeight }).toEqual({
        ascent: 1932,
        descent: -572,
        capHeight: 1432,
        xHeight: 1050,
      });
      expect(SHAPE_CODES.filter((cp) => !font.has(cp))).toEqual([]);
    });

    test("builds Brain with 10616 copies of Nerd Fonts 3.5.1 in under 5 seconds", async () => {
      const start = performance.now();
      const built = buildStatuslineFontWithIcons({
        terminal: readSourceFont(new Uint8Array(await Bun.file(MONO ?? "").arrayBuffer()), "Mono"),
        icons: readSourceFont(new Uint8Array(await Bun.file(ICONS ?? "").arrayBuffer()), "Icons"),
        sources: nameListCodes(await Bun.file(NAME_LIST).text()),
      });
      const seconds = (performance.now() - start) / 1000;
      expect(seconds).toBeLessThan(5);
      expect(built.nerdFonts).toBe("3.5.1");
      expect(built.sourceCodes).toHaveLength(10_616);
      const font = readSourceFont(built.bytes, "Brain.ttf");
      expect([0x10_ec_7d, 0x10_e7_25, 0x10_42_56, 0x10_23_fb].map((cp) => font.has(cp))).toEqual([
        true,
        true,
        true,
        true,
      ]);
    });

    test.skipIf(process.platform !== "darwin")(
      "Core Text loads the font built from it",
      async () => {
        const file = path.join(work, "Brain-installed.ttf");
        await Bun.write(file, await buildFromInstalled());
        expect(coreTextLoad(file, SHAPE_CODES)).toEqual({
          loaded: true,
          family: "Brain",
          codes: SHAPE_CODES,
        });
      },
    );
  },
);
