// The build of the statusline font `Brain` (SPEC-010 R10, DEC-124, DEC-158), on Bun with no
// library. The metrics come from the Mono file of the person's terminal style, the icons from the
// normal file of Google Sans Code Nerd Font (R10.2).
//
// usage: bun run statusline:font -- TERMINAL.ttf ICONS.ttf FONT_FOLDER [DATA_FOLDER]
//
// The font holds the shapes of R10.3 and a copy of each icon of the name list of Nerd Fonts
// (R5.3). It goes to FONT_FOLDER/Brain.ttf; statusline-font.json goes to DATA_FOLDER, by default
// the data folder of the plugin, CLAUDE_PLUGIN_DATA (R10.6).

import { iconCopies, nameListCodes, nerdFontsRelease } from "./icons";
import type { SkippedIcon } from "./icons";
import { NAME_LIST } from "./names";
import { saveStatuslineFont } from "./output";
import { statuslineShapes } from "./shapes";
import type { Cell } from "./shapes";
import { codeText, FontBuildError, readSourceFont, writeFont } from "./tables";
import type { Glyph, SourceFont } from "./tables";

/** The fixed family name of the statusline font (DEC-158). */
export const FAMILY = "Brain";

/** The worktree icon (DEC-122): Nerd Fonts has it from release 3.5.0, the oldest source of R10.2. */
const WORKTREE_ICON = 0xec_7d;
/** The capital F: its advance is the width of one cell. */
const CAPITAL_F = 0x46;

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

/** The cell of the terminal style: the advance of the capital F, the line and the cap height. */
function cellOf(terminal: SourceFont): Cell {
  const metrics = terminal.metrics();
  return {
    width: terminal.advanceOf(CAPITAL_F),
    top: metrics.ascent,
    bottom: metrics.descent,
    capHeight: metrics.capHeight,
  };
}

/** The bytes of the statusline font `Brain`: the shapes of R10.3 and the given copies. */
export function buildStatuslineFont({ terminal, icons, copies }: BuildSources): Uint8Array {
  checkIconSource(icons);
  const metrics = terminal.metrics();
  if (icons.metrics().unitsPerEm !== metrics.unitsPerEm) {
    throw new FontBuildError(
      `${terminal.label} and ${icons.label} have different units per em: they are not one font family`,
    );
  }
  const cell = cellOf(terminal);
  const glyphs: Glyph[] = [
    { cp: null, contours: [], advance: cell.width },
    ...statuslineShapes(cell),
    ...copies,
  ];
  const postScriptName = `${FAMILY}-Regular`;
  const names = new Map<number, string>([
    [1, FAMILY],
    [2, "Regular"],
    [3, `${postScriptName};1.0`],
    [4, FAMILY],
    [5, "Version 1.0"],
    [6, postScriptName],
  ]);
  // Name IDs 0, 13 and 14: the copyright, the license and the license address of the source font.
  for (const id of [0, 13, 14]) {
    const text = terminal.nameRecord(id);
    if (text !== null) {
      names.set(id, text);
    }
  }
  return writeFont(glyphs, metrics, names);
}

export type BuiltFont = {
  bytes: Uint8Array;
  /** The Nerd Fonts release of the icon source. */
  nerdFonts: string;
  /** The source codes that got a copy, in order. */
  sourceCodes: number[];
  skipped: SkippedIcon[];
};

/**
 * The statusline font with a copy of each icon of `icons` at the codes `sources`, such as the
 * codes of the name list of Nerd Fonts (R10.3, R5.3).
 */
export function buildStatuslineFontWithIcons({
  terminal,
  icons,
  sources,
}: Omit<BuildSources, "copies"> & { sources: Iterable<number> }): BuiltFont {
  checkIconSource(icons);
  const nerdFonts = nerdFontsRelease(icons);
  const { copies, sourceCodes, skipped } = iconCopies(icons, sources, cellOf(terminal));
  return {
    bytes: buildStatuslineFont({ terminal, icons, copies }),
    nerdFonts,
    sourceCodes,
    skipped,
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
    const built = buildStatuslineFontWithIcons({
      terminal: await readFont(terminalFile),
      icons: await readFont(iconsFile),
      sources: nameListCodes(await Bun.file(NAME_LIST).text()),
    });
    const { file, info, removed } = await saveStatuslineFont({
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
    console.log(`wrote ${info}`);
    for (const old of removed) {
      console.log(`removed ${old}: an older file of the font ${FAMILY}`);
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
