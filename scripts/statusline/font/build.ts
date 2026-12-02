// The build of the statusline font `Brain` (SPEC-010 R10, DEC-124, DEC-158), on Bun with no
// library. The metrics come from the Mono file of the person's terminal style, the icons from the
// normal file of Google Sans Code Nerd Font (R10.2).
//
// usage: bun scripts/statusline/font/build.ts TERMINAL.ttf ICONS.ttf OUT.ttf
//
// This build holds the shapes of R10.3. The icon copies (task 08) come in through `copies`; the
// write to a temporary name and the rename (R10.6) are task 08 too.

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

/** The bytes of the statusline font `Brain`: the shapes of R10.3 and the given copies. */
export function buildStatuslineFont({ terminal, icons, copies }: BuildSources): Uint8Array {
  checkIconSource(icons);
  const metrics = terminal.metrics();
  if (icons.metrics().unitsPerEm !== metrics.unitsPerEm) {
    throw new FontBuildError(
      `${terminal.label} and ${icons.label} have different units per em: they are not one font family`,
    );
  }
  const cell: Cell = {
    width: terminal.advanceOf(CAPITAL_F),
    top: metrics.ascent,
    bottom: metrics.descent,
    capHeight: metrics.capHeight,
  };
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

async function readFont(file: string): Promise<SourceFont> {
  const source = Bun.file(file);
  if (!(await source.exists())) {
    throw new FontBuildError(`no font file at ${file}`);
  }
  return readSourceFont(new Uint8Array(await source.arrayBuffer()), file);
}

async function main(args: string[]): Promise<number> {
  const [terminalFile, iconsFile, outFile] = args;
  if (!(terminalFile && iconsFile && outFile)) {
    console.error("usage: bun scripts/statusline/font/build.ts TERMINAL.ttf ICONS.ttf OUT.ttf");
    return 2;
  }
  try {
    const bytes = buildStatuslineFont({
      terminal: await readFont(terminalFile),
      icons: await readFont(iconsFile),
      copies: [],
    });
    await Bun.write(outFile, bytes);
    console.log(`saved ${outFile}: the font ${FAMILY}, ${bytes.length} bytes`);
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
