// The full font `Brain Mono` for Apple Terminal (SPEC-010 R10.5, DEC-160, DEC-169). Apple Terminal
// has one font for each profile and no map from a code range to a font, so this font holds the
// letters of Google Sans Code Nerd Font Mono and each glyph of the statusline font `Brain`.
//
// It keeps the line of its source: the hhea, typo and win metrics and the flag for the typo
// metrics, as the test font of RES-296 did. Apple Terminal draws that font correctly with the line
// spacing 0.8333 at size 16 (RES-296, test D); the setup sets that spacing (task 33).

import { cellOf, DIVIDER_CODE, dividerGlyphs } from "./shapes";
import { codeText, fontNames, FontBuildError, unicodeRangeBits, writeFont } from "./tables";
import type { Glyph, SourceFont } from "./tables";

/** The family name of the full font (DEC-169). */
export const FULL_FAMILY = "Brain Mono";

/**
 * The two pill caps and the spacer row. Ghostty draws them itself; Apple Terminal takes them from
 * the font, so the full font copies them from its source (RES-287).
 */
const PILL_CAP_CODES = [0xe0_b4, 0xe0_b6];
const SPACER_CODE = 0x28_00;

/**
 * How far each divider of the full font reaches past its outer cell edge, in font units: as far as
 * the pill cap U+E0B6 of Google Sans Code Nerd Font Mono 3.5.1 (to x 1272 of 1200). Apple Terminal
 * draws a cell 10 pixels wide at size 16 and a glyph 9.6 pixels wide; without the reach a faint line
 * stays at each divider (RES-296). The statusline font keeps its dividers: Ghostty draws them right.
 */
export const DIVIDER_REACH = 72;

/**
 * The records of the source that the full font keeps: the copyright, the trademark notice, the
 * maker, the designer, the address of the maker, the license and the address of the license.
 */
const SOURCE_NAME_IDS = [0, 7, 8, 9, 11, 13, 14];

export type FullFontSources = {
  /** The Mono file of the person's terminal style: the letters, the pill caps and the line. */
  terminal: SourceFont;
  /** The glyphs of the statusline font, `.notdef` first (`statuslineGlyphs`). */
  statusline: Glyph[];
};

function checkSource(terminal: SourceFont): void {
  for (const cp of [...PILL_CAP_CODES, SPACER_CODE]) {
    if (!terminal.has(cp)) {
      throw new FontBuildError(
        `${terminal.label} has no glyph at ${codeText(cp)}: the font ${FULL_FAMILY} needs the pill caps U+E0B4 and U+E0B6 and the spacer U+2800 of Google Sans Code Nerd Font Mono`,
      );
    }
  }
}

/**
 * The bytes of the full font `Brain Mono`: each code of the source with its outline, a composite
 * glyph as simple contours, and each glyph of the statusline font in place of a source glyph at
 * the same code. Its dividers reach `DIVIDER_REACH` units past the cell.
 */
export function buildFullFont({ terminal, statusline }: FullFontSources): Uint8Array {
  checkSource(terminal);
  const cell = cellOf(terminal);
  const own = new Map<number, Glyph>();
  for (const glyph of [...statusline, ...dividerGlyphs(cell, DIVIDER_REACH)]) {
    if (glyph.cp !== null) {
      own.set(glyph.cp, glyph);
    }
  }
  if (!(own.has(DIVIDER_CODE) && own.has(DIVIDER_CODE + 1))) {
    throw new FontBuildError("the statusline glyphs of the full font have no dividers");
  }
  const letters: Glyph[] = terminal
    .codes()
    .filter((cp) => !own.has(cp))
    .map((cp) => ({
      cp,
      contours: terminal.flatOutline(cp).contours,
      advance: terminal.advanceOf(cp),
    }));
  const glyphs: Glyph[] = [
    { cp: null, contours: [], advance: cell.width },
    ...letters,
    ...own.values(),
  ];
  const source = terminal.os2();
  const codes = glyphs.flatMap((g) => (g.cp === null ? [] : [g.cp]));
  const unicodeRanges = [...new Set([...source.unicodeRanges, ...unicodeRangeBits(codes)])];
  return writeFont(glyphs, terminal.metrics(), fontNames(FULL_FAMILY, terminal, SOURCE_NAME_IDS), {
    ...source,
    unicodeRanges: unicodeRanges.toSorted((a, b) => a - b),
  });
}
