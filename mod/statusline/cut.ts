// The cut of a name of the statusline (SPEC-010 R4.1, R4.4): the cells that a text takes in the
// terminal, a name cut to a number of cells with the mark `…`, and the fixed cut of the directory
// name, the repo name and the branch name (DEC-178, DEC-179, DEC-180). `pills-left.ts` applies the
// limit of `limitNoCellRuns` and then the fixed cut, before the layout measures; the width cut of
// `layout.ts` cuts a name further in a row that is too wide. `fixedCutOf` in `values.ts` reads the
// switch and the length from the options. `printable` is here too: the measure and it take one
// list of the characters that a text loses.
// Mod code: no `node:`, no `Bun`, no mods API, no import (RES-288).

/** The mark at the end of a cut name: U+2026, which takes one cell (DEC-178). */
export const CUT_MARK = "…";

/** The first and the last code of a run of characters. */
type CodeRange = readonly [first: number, last: number];

// The Unicode classes of the characters that a text loses: control characters (C0, DEL, C1),
// format characters (bidi overrides, zero-width characters, the byte order mark, tag characters)
// and the line and paragraph separators. The two patterns below take this one list, so the
// measure gives no cell to each character that `printable` removes.
const NOT_PRINTABLE_CLASSES = String.raw`\p{Cc}\p{Cf}\p{Zl}\p{Zp}`;

const NOT_PRINTABLE = new RegExp(`[${NOT_PRINTABLE_CLASSES}]`, "gu");

// The characters that take no cell, by their Unicode class: the ones that a text loses and each
// combining mark, except the two marks that draw with cells (`EMOJI_SELECTOR` and `KEYCAP_MARK`
// below).
const NO_CELL_CLASS = new RegExp(String.raw`[${NOT_PRINTABLE_CLASSES}\p{Mn}\p{Me}]`, "u");

/**
 * A text with no character that acts on the terminal or hides from the reader: a branch name, a
 * directory name, an effort level or a label can hold one. The layout draws printable texts only.
 */
export function printable(text: string): string {
  return text.replaceAll(NOT_PRINTABLE, "");
}

// The middle and the end parts of a Hangul syllable take no cell either: they join the first
// part. macOS writes a syllable of a file name in its parts.
const NO_CELL_RANGES: readonly CodeRange[] = [
  // Hangul Jamo, the middle and the end parts.
  [0x11_60, 0x11_ff],
  // Hangul Jamo Extended-B.
  [0xd7_b0, 0xd7_ff],
];

// The characters that take two cells: the wide and the fullwidth characters of East Asian Width
// (Unicode Annex 11), by their blocks, in the order of their codes.
const TWO_CELL_RANGES: readonly CodeRange[] = [
  // Hangul Jamo, the first part of a syllable.
  [0x11_00, 0x11_5f],
  // The two angle brackets.
  [0x23_29, 0x23_2a],
  // The trigrams.
  [0x26_30, 0x26_37],
  // The digrams.
  [0x26_8a, 0x26_8f],
  // CJK radicals, Kangxi radicals, CJK symbols and punctuation.
  [0x2e_80, 0x30_3e],
  // Hiragana, Katakana, Bopomofo, Hangul compatibility Jamo.
  [0x30_41, 0x32_47],
  // Enclosed CJK, the CJK ideographs, the hexagrams, Yi.
  [0x32_50, 0xa4_cf],
  // Hangul Jamo Extended-A.
  [0xa9_60, 0xa9_7f],
  // The Hangul syllables.
  [0xac_00, 0xd7_a3],
  // CJK compatibility ideographs.
  [0xf9_00, 0xfa_ff],
  // Vertical forms.
  [0xfe_10, 0xfe_19],
  // CJK compatibility forms, small form variants.
  [0xfe_30, 0xfe_6f],
  // The fullwidth forms.
  [0xff_00, 0xff_60],
  // The fullwidth signs.
  [0xff_e0, 0xff_e6],
  // Ideographic symbols and punctuation: two runs of one block.
  [0x1_6f_e0, 0x1_6f_e4],
  [0x1_6f_f0, 0x1_6f_f6],
  // Tangut, Khitan small script.
  [0x1_70_00, 0x1_8d_ff],
  // Kana Extended-B, Kana Supplement, Nushu.
  [0x1_af_f0, 0x1_b2_ff],
  // Tai Xuan Jing symbols, counting rods.
  [0x1_d3_00, 0x1_d3_76],
  // Enclosed Ideographic Supplement.
  [0x1_f2_00, 0x1_f2_ff],
  // The CJK ideographs of planes 2 and 3.
  [0x2_00_00, 0x3_ff_fd],
];

// An emoji that shows as a picture takes two cells.
const PICTURE_EMOJI = /\p{Emoji_Presentation}/u;

// A regional indicator takes one cell, so that the two of a flag take two.
const REGIONAL_INDICATORS: CodeRange = [0x1_f1_e6, 0x1_f1_ff];

// Two combining marks draw with cells, so each takes one cell here. The measure reads one
// character at a time, so it cannot ask what comes before a mark.
// - The emoji selector U+FE0F makes the text sign before it a picture of two cells: the selector
//   takes the second cell. After a character that is already a picture, the selector adds one
//   cell that the terminal does not take.
// - The keycap mark U+20E3 draws a key of two cells around the character before it.
// The measure is then never less than the terminal takes: a row can be shorter by one cell for
// each such mark, and never wider than the terminal.
const EMOJI_SELECTOR = 0xfe_0f;
const KEYCAP_MARK = 0x20_e3;

// The printable characters of ASCII, from the space to `~`: each takes one cell.
const ASCII: CodeRange = [0x20, 0x7e];

function isIn(code: number, [first, last]: CodeRange): boolean {
  return code >= first && code <= last;
}

/** `ranges` is in the order of the codes, so the search stops at the first range above `code`. */
function isInOneOf(code: number, ranges: readonly CodeRange[]): boolean {
  for (const [first, last] of ranges) {
    if (code < first) {
      return false;
    }
    if (code <= last) {
      return true;
    }
  }
  return false;
}

/** The cells that one character takes: 0, 1 or 2. */
function cellsOfCharacter(character: string): number {
  // Most characters of a row are ASCII: the layout measures each cell of each row at each draw.
  const code = character.codePointAt(0) ?? 0;
  if (isIn(code, ASCII)) {
    return 1;
  }
  // This test comes before the class test: the two marks are in the class of the combining marks.
  if (code === EMOJI_SELECTOR || code === KEYCAP_MARK) {
    return 1;
  }
  if (NO_CELL_CLASS.test(character) || isInOneOf(code, NO_CELL_RANGES)) {
    return 0;
  }
  if (isInOneOf(code, TWO_CELL_RANGES)) {
    return 2;
  }
  return PICTURE_EMOJI.test(character) && !isIn(code, REGIONAL_INDICATORS) ? 2 : 1;
}

/** The cells that a text takes in the terminal: the unit of a cut length (R4.1). */
export function cellsOf(text: string): number {
  let cells = 0;
  for (const character of text) {
    cells += cellsOfCharacter(character);
  }
  return cells;
}

// The most characters in a row that take no cell and that a name keeps: the limit of the
// Stream-Safe Text Format of Unicode (UAX #15).
const NO_CELL_RUN_LIMIT = 30;

/**
 * A name with at most 30 characters in a row that take no cell: the characters after the 30th of
 * such a run go (R4.1, the agent's choice 48). A real name has no such run, so it stays as it is.
 * The cells of the result then bound its characters: at most 31 for each cell, and 30 at the
 * start. So a cut to a number of cells bounds the characters that a row gets, and the hide order
 * can hide a name that is too wide. Without the limit, a name of one letter and 100 000 combining
 * marks takes one cell, passes each cut, and gives each mark to the terminal at each draw.
 */
export function limitNoCellRuns(name: string): string {
  let kept = "";
  let run = 0;
  for (const character of name) {
    run = cellsOfCharacter(character) === 0 ? run + 1 : 0;
    if (run <= NO_CELL_RUN_LIMIT) {
      kept += character;
    }
  }
  return kept;
}

/**
 * A name that takes `cutLength` cells at most. A name that takes more shows its first cells and
 * the mark. The cut does not split a character that takes two cells: that character goes too, and
 * the name and the mark then take one cell less (the agent's choices 26 and 45). The work depends
 * on the length of the name only, so a very large `cutLength` costs nothing. The fixed cut gives
 * 9 cells or more (`leastCutLength`); the width cut can give 8, the cells of a cut before a
 * character of two cells. Below 1 cell the result is the mark alone, which takes 1 cell.
 */
export function cutToCells(name: string, cutLength: number): string {
  // Written as "not more", so that a `cutLength` that is not a number cuts nothing.
  if (!(cellsOf(name) > cutLength)) {
    return name;
  }
  const room = cutLength - cellsOf(CUT_MARK);
  let kept = "";
  let taken = 0;
  for (const character of name) {
    taken += cellsOfCharacter(character);
    if (taken > room) {
      break;
    }
    kept += character;
  }
  return `${kept}${CUT_MARK}`;
}

/** The switch and the length of a fixed cut, as its two options give them (R9.1, `fixedCutOf`). */
export type FixedCut = {
  /**
   * The cut switch is `on`. It is an input, so that a caller can give the value of one session
   * in its place: the key `t` of R15.6, a later task, needs that for the directory name.
   */
  readonly on: boolean;
  /** The cut length in cells, by the rules of the agent's choice 25 (`numberValue`). */
  readonly length: number;
};

/**
 * The fixed cut of a name (R4.1): while the switch is on, a name that takes more cells than the
 * length shows its first cells and the mark, so that both take the length.
 */
export function fixedCut(name: string, cut: FixedCut): string {
  return cut.on ? cutToCells(name, cut.length) : name;
}
