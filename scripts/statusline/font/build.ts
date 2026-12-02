// The build of the statusline font `Brain` and the full font `Brain Mono` (SPEC-010 R10, DEC-124,
// DEC-158, DEC-169), on Bun with no library. The metrics come from the Mono file of the person's
// terminal style, the icons from the normal file of Google Sans Code Nerd Font (R10.2).
//
// usage: bun run statusline:font -- TERMINAL.ttf ICONS.ttf FONT_FOLDER [DATA_FOLDER]
//
// Brain holds the shapes of R10.3, the glyph sets of the keyboard focus and the dialogs (R15.9)
// and a copy of each icon of the name list of Nerd Fonts (R5.3).
// It goes to FONT_FOLDER/Brain.ttf; statusline-font.json goes to DATA_FOLDER, by default the data
// folder of the plugin, CLAUDE_PLUGIN_DATA (R10.6). Brain Mono, for Apple Terminal, holds the
// letters of the Mono file and each glyph of Brain (R10.5); it goes to FONT_FOLDER/BrainMono.ttf.

import { buildFullFont, FULL_FAMILY } from "./full-font";
import { iconCopies, nerdFontsRelease } from "./icons";
import type { SkippedIcon } from "./icons";
import { NAME_LIST, nameListCodes } from "./names";
import { saveFontFile, saveStatuslineFont } from "./output";
import { cellOf, statuslineShapes } from "./shapes";
import {
  codeText,
  fontNames,
  FontBuildError,
  glyphCodes,
  readSourceFont,
  statuslineOs2,
  writeFont,
} from "./tables";
import type { Glyph, SourceFont } from "./tables";
import { uiLetterGlyphs, uiShapeGlyphs } from "./ui-glyphs";

/** The fixed family name of the statusline font (DEC-158). */
export const FAMILY = "Brain";

/** The worktree icon (DEC-122): Nerd Fonts has it from release 3.5.0, the oldest source of R10.2. */
const WORKTREE_ICON = 0xec_7d;
/** The records of the source font that the statusline font keeps: copyright, license, its address. */
const SOURCE_NAME_IDS = [0, 13, 14];

/**
 * Stops the build when the icon source is older than Nerd Fonts 3.5.0 or not a Nerd Font. It reads
 * the outline of U+EC7D on purpose: a composite glyph there stops the build too (R10.2).
 */
function checkIconSource(icons: SourceFont): void {
  if (!icons.has(WORKTREE_ICON)) {
    throw new FontBuildError(
      `${icons.label} has no glyph at ${codeText(WORKTREE_ICON)}: the build needs Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer`,
    );
  }
  // A composite glyph stops the build with its own message.
  icons.outline(WORKTREE_ICON);
}

export type BuildSources = {
  /** The Mono file of the person's terminal style: the cell, the cap height, the x-height. */
  terminal: SourceFont;
  /** The normal file of Google Sans Code Nerd Font: the icons. */
  icons: SourceFont;
  /** More glyphs for the font beside the shapes, such as the icon copies. */
  copies: Glyph[];
};

/**
 * The glyphs of the statusline font `Brain`: `.notdef`, the shapes of R10.3, the glyph sets of
 * R15.9 and the given copies. The full font `Brain Mono` holds them too (R10.5).
 */
export function statuslineGlyphs({ terminal, icons, copies }: BuildSources): Glyph[] {
  checkIconSource(icons);
  if (icons.metrics().unitsPerEm !== terminal.metrics().unitsPerEm) {
    throw new FontBuildError(
      `${terminal.label} and ${icons.label} have different units per em: they are not one font family`,
    );
  }
  const cell = cellOf(terminal);
  return [
    { cp: null, contours: [], advance: cell.width },
    ...statuslineShapes(cell),
    ...uiShapeGlyphs(terminal),
    ...uiLetterGlyphs(terminal),
    ...copies,
  ];
}

/** The bytes of the statusline font `Brain` with the given glyphs of `statuslineGlyphs`. */
function writeStatuslineFont(terminal: SourceFont, glyphs: Glyph[]): Uint8Array {
  const metrics = terminal.metrics();
  return writeFont(
    glyphs,
    metrics,
    fontNames(FAMILY, terminal, SOURCE_NAME_IDS),
    statuslineOs2(metrics, glyphCodes(glyphs)),
  );
}

/** The bytes of the statusline font `Brain`: the shapes of R10.3 and the given copies. */
export function buildStatuslineFont(sources: BuildSources): Uint8Array {
  return writeStatuslineFont(sources.terminal, statuslineGlyphs(sources));
}

export type BuiltFont = {
  bytes: Uint8Array;
  /** The Nerd Fonts release of the icon source. */
  nerdFonts: string;
  /** The source codes that got a copy, in order. */
  sourceCodes: number[];
  skipped: SkippedIcon[];
};

/** The two sources and the codes of the icons to copy, such as the codes of the name list. */
export type IconSources = Omit<BuildSources, "copies"> & { sources: Iterable<number> };

/** The glyphs of the statusline font with a copy of each icon, and what the copy step found. */
function glyphsWithIcons({ terminal, icons, sources }: IconSources) {
  const nerdFonts = nerdFontsRelease(icons);
  const { copies, sourceCodes, skipped } = iconCopies(icons, sources, cellOf(terminal));
  return { glyphs: statuslineGlyphs({ terminal, icons, copies }), nerdFonts, sourceCodes, skipped };
}

/**
 * The statusline font with a copy of each icon of `icons` at the codes `sources`, such as the
 * codes of the name list of Nerd Fonts (R10.3, R5.3).
 */
export function buildStatuslineFontWithIcons(input: IconSources): BuiltFont {
  const { glyphs, ...found } = glyphsWithIcons(input);
  return { bytes: writeStatuslineFont(input.terminal, glyphs), ...found };
}

export type BuiltFonts = BuiltFont & {
  /** The full font `Brain Mono` for Apple Terminal (R10.5). */
  full: Uint8Array;
};

/**
 * Both outputs of the build: the statusline font `Brain` with each icon copy, and the full font
 * `Brain Mono` with the letters of the terminal style and the same glyphs (R10.3, R10.5).
 */
export function buildFonts(input: IconSources): BuiltFonts {
  const { glyphs, ...found } = glyphsWithIcons(input);
  return {
    bytes: writeStatuslineFont(input.terminal, glyphs),
    full: buildFullFont({ terminal: input.terminal, statusline: glyphs }),
    ...found,
  };
}

async function readFont(file: string): Promise<SourceFont> {
  const source = Bun.file(file);
  if (!(await source.exists())) {
    throw new FontBuildError(`no font file at ${file}`);
  }
  return readSourceFont(new Uint8Array(await source.arrayBuffer()), file);
}

const USAGE =
  "usage: bun run statusline:font -- TERMINAL.ttf ICONS.ttf FONT_FOLDER [DATA_FOLDER]\n" +
  "DATA_FOLDER is CLAUDE_PLUGIN_DATA when it is not given.";

/** One line for each reason that a code of the name list gets no copy, with the first codes. */
function skippedLines(skipped: SkippedIcon[]): string[] {
  return [...Map.groupBy(skipped, (icon) => icon.reason)].map(([reason, icons]) => {
    const codes = icons.slice(0, 5).map((icon) => codeText(icon.code));
    const more = icons.length > 5 ? ", ..." : "";
    const count = icons.length === 1 ? "1 code" : `${icons.length} codes`;
    return `no copy for ${count} of the name list (${reason}): ${codes.join(", ")}${more}`;
  });
}

async function main(args: string[]): Promise<number> {
  const [terminalFile, iconsFile, fontFolder, dataArg] = args;
  const dataFolder = dataArg ?? process.env.CLAUDE_PLUGIN_DATA;
  if (!(terminalFile && iconsFile && fontFolder && dataFolder)) {
    console.error(USAGE);
    return 2;
  }
  try {
    const built = buildFonts({
      terminal: await readFont(terminalFile),
      icons: await readFont(iconsFile),
      sources: nameListCodes(await Bun.file(NAME_LIST).text()),
    });
    const { file, infoFile, removed } = await saveStatuslineFont({
      bytes: built.bytes,
      fontFolder,
      dataFolder,
      family: FAMILY,
      nerdFonts: built.nerdFonts,
      sourceCodes: built.sourceCodes,
    });
    console.log(
      `saved ${file}: the font ${FAMILY}, ${built.bytes.length} bytes, ${built.sourceCodes.length} icon copies of Nerd Fonts ${built.nerdFonts}`,
    );
    for (const line of skippedLines(built.skipped)) {
      console.log(line);
    }
    console.log(`wrote ${infoFile}`);
    for (const removedFile of removed) {
      console.log(`removed ${removedFile}: an older file of the font ${FAMILY}`);
    }
    const full = await saveFontFile({ bytes: built.full, fontFolder, family: FULL_FAMILY });
    console.log(`saved ${full.file}: the font ${FULL_FAMILY}, ${built.full.length} bytes`);
    for (const removedFile of full.removed) {
      console.log(`removed ${removedFile}: an older file of the font ${FULL_FAMILY}`);
    }
    return 0;
  } catch (error) {
    if (error instanceof FontBuildError) {
      console.error(`The font build stopped: ${error.message}`);
      return 1;
    }
    throw error;
  }
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
