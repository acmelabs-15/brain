// The glyph codes of the shared components (SPEC-010 R15.9; RES-303, "The codes and why they
// were chosen"). This file is the one table of these codes in the mod. Each component takes its
// glyphs from here, and a test compares `GLYPH_SETS` with the code tables of the font build.
// The font `Brain` holds the glyph of each code (R10, R15.9); the plugin ships no glyph (DEC-124).
//
// Ghostty keeps a plane-16 glyph inside its cell. The Runic, Glagolitic, Coptic, Canadian
// Syllabics and Cyrillic Extended-B codes have no such rule: a glyph there reaches the edges of
// its cell and past them (R15.10). A shape that meets a neighbor cell has such a code: on a
// screen that draws at 1x, a plane-16 glyph leaves a part of a pixel open at the edges of its
// cell (DEC-202, RES-309).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/**
 * A blank cell. Right after a plane-16 glyph, and right after a shape of `MOVED_SHAPES`, a blank
 * cell is U+2800, not a space (R15.9).
 */
export const BLANK = "\u{2800}";

/**
 * The codes of the shapes that DEC-202 moved out of plane 16: the segment outline, the chip and
 * the item boxes, in U+1490 to U+14CD. Each one is its old code less 0xFFC00. The reference has
 * U+2800 in a blank cell right after one of them, from the time when they were plane-16 glyphs,
 * and the mod keeps that cell (DEC-185).
 */
export const MOVED_SHAPES = { first: 0x14_90, last: 0x14_cd } as const;

/** A set of shapes: each name is one glyph. */
type ShapeSet = Readonly<Record<string, string>>;

/** A set of letters: the glyph of the character at `index` has the code `first + index`. */
export type LetterSet = { readonly first: number; readonly characters: string };

/** The cells of one 1.5x title: `columns` codes of the top row, then those of the bottom row. */
export type TitleCells = { readonly first: number; readonly columns: number };

// The shapes ---------------------------------------------------------------------------------

/** The two ends of a key outline, as high as the cell. */
export const KEY_ENDS = { open: "\u{16D4}", close: "\u{16D5}" } as const;

/** The ends of a key outline that sits 9 px lower: the hint row under an item box. */
export const LOW_KEY_ENDS = { open: "\u{1560}", close: "\u{1561}" } as const;

/** The 3 px line of the dialog panel at the edges of its cells. */
export const PANEL_EDGES = {
  top: "\u{16D6}",
  bottom: "\u{16D7}",
  left: "\u{16DC}",
  right: "\u{16DD}",
} as const;

/**
 * The outline of a segment control. A corner takes three cells: the corner cell of the outline
 * row, the next cell of that row (`Next`), and the side cell of the row of the chip beside it
 * (`Side`).
 */
export const SEGMENT_OUTLINE = {
  topLeft: "\u{1490}",
  topRight: "\u{1491}",
  bottomLeft: "\u{1492}",
  bottomRight: "\u{1493}",
  top: "\u{1494}",
  bottom: "\u{1495}",
  left: "\u{1496}",
  right: "\u{1497}",
  topLeftSide: "\u{1498}",
  topRightSide: "\u{1499}",
  bottomLeftSide: "\u{149A}",
  bottomRightSide: "\u{149B}",
  topLeftNext: "\u{149C}",
  topRightNext: "\u{149D}",
  bottomLeftNext: "\u{149E}",
  bottomRightNext: "\u{149F}",
} as const;

/** The top row and the bottom row of the chip of a chosen value. `Next` is the second cell. */
export const CHIP = {
  topLeftNext: "\u{14A4}",
  topRightNext: "\u{14A5}",
  bottomLeftNext: "\u{14A6}",
  bottomRightNext: "\u{14A7}",
  top: "\u{14AC}",
  bottom: "\u{14AD}",
  topLeft: "\u{14AE}",
  topRight: "\u{14AF}",
  bottomLeft: "\u{14B0}",
  bottomRight: "\u{14B1}",
} as const;

/** The top row and the bottom row of the filled box of a chosen item. */
export const ITEM_BOX_FILL = {
  topLeft: "\u{14BA}",
  topRight: "\u{14BB}",
  topLeftNext: "\u{14BC}",
  topRightNext: "\u{14BD}",
  top: "\u{14BE}",
  bottomLeft: "\u{14BF}",
  bottomRight: "\u{14C0}",
  bottomLeftNext: "\u{14C1}",
  bottomRightNext: "\u{14C2}",
  bottom: "\u{14C3}",
} as const;

/**
 * The top row and the bottom row of the outline of an item that is not chosen. Its side lines
 * are `SEGMENT_OUTLINE.left` and `SEGMENT_OUTLINE.right`.
 */
export const ITEM_BOX_OUTLINE = {
  topLeft: "\u{14C4}",
  topRight: "\u{14C5}",
  topLeftNext: "\u{14C6}",
  topRightNext: "\u{14C7}",
  top: "\u{14C8}",
  bottomLeft: "\u{14C9}",
  bottomRight: "\u{14CA}",
  bottomLeftNext: "\u{14CB}",
  bottomRightNext: "\u{14CC}",
  bottom: "\u{14CD}",
} as const;

/**
 * The two ends of a chosen value or of an item in the one-row form: the segment ends of the
 * statusline pills. They are shapes of `Brain` already (R10.3), so no glyph set here has them.
 */
export const ONE_ROW_ENDS = { open: "\u{E0D7}", close: "\u{E0D6}" } as const;

/** The mark of the focus or of the cursor in the one-row form: a character of the text font. */
export const ONE_ROW_MARK = "\u{203A}";

/** The dot between two hints, on the center line of the keys. */
export const MID_DOT = "\u{1012B7}";

/** The dot between two hints of a row that sits 9 px lower. */
export const LOW_MID_DOT = "\u{1620}";

// The letters --------------------------------------------------------------------------------

/** Each ASCII character that shows, from "!" to "~": 94 characters. */
const ASCII = Array.from({ length: 94 }, (_, index) => String.fromCodePoint(0x21 + index)).join("");

/** The four arrows, U+2190 to U+2193: left, up, right, down. */
const ARROWS = "\u{2190}\u{2191}\u{2192}\u{2193}";

/** The characters that a label can show, as small capitals. */
const LABEL_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&-/";

/** The letters in a key outline. */
export const KEY_LETTERS: LetterSet = { first: 0x2c_01, characters: ASCII };

/** The arrows in a key outline. */
export const KEY_ARROWS: LetterSet = { first: 0x2c_82, characters: ARROWS };

/** The small letters of a hint word. */
export const HINT_LETTERS: LetterSet = { first: 0x10_12_21, characters: ASCII };

/** The small capitals of a label, 29 px below the top of their row. */
export const LABEL_LETTERS: LetterSet = { first: 0xa6_40, characters: LABEL_CHARACTERS };

/** The letters of a description that sits 9 px higher: the description above an item box. */
export const RAISED_LETTERS: LetterSet = { first: 0x15_00, characters: ASCII };

/** The letters in a key outline that sits 9 px lower. */
export const LOW_KEY_LETTERS: LetterSet = { first: 0x15_62, characters: ASCII };

/** The arrows in a key outline that sits 9 px lower. */
export const LOW_KEY_ARROWS: LetterSet = { first: 0x16_48, characters: ARROWS };

/** The small letters of a hint word that sits 9 px lower. */
export const LOW_HINT_LETTERS: LetterSet = { first: 0x15_c2, characters: ASCII };

/** The small capitals of a label that sits 9 px lower: the label under an item box. */
export const LOW_LABEL_LETTERS: LetterSet = { first: 0x16_21, characters: LABEL_CHARACTERS };

/** The dialog titles that have 1.5x cells. Each other title shows as plain bold text (R15.13). */
export const TITLE_CELLS: Readonly<Record<string, TitleCells>> = {
  Model: { first: 0x14_00, columns: 8 },
  Directory: { first: 0x14_10, columns: 14 },
};

/** The glyph of one character in a set of letters, or `undefined` when the set does not have it. */
export function letterGlyph(set: LetterSet, character: string): string | undefined {
  const index = character === "" ? -1 : set.characters.indexOf(character);
  return index === -1 ? undefined : String.fromCodePoint(set.first + index);
}

// The table by glyph set ---------------------------------------------------------------------

function shapeCodes(set: ShapeSet): number[] {
  return Object.values(set).map((glyph) => glyph.codePointAt(0) ?? 0);
}

function letterCodes(set: LetterSet): number[] {
  return Array.from({ length: set.characters.length }, (_, index) => set.first + index);
}

function titleCodes(titles: Readonly<Record<string, TitleCells>>): number[] {
  return Object.values(titles).flatMap((title) =>
    Array.from({ length: 2 * title.columns }, (_, index) => title.first + index),
  );
}

/**
 * Each code of this file under the name of its glyph set: the 19 sets and 656 glyphs that the
 * font build adds to `Brain` (R15.9; the names are those of the font golden of RES-303).
 */
export const GLYPH_SETS: Readonly<Record<string, readonly number[]>> = {
  "canadian-titles-1.5x": titleCodes(TITLE_CELLS),
  "canadian-raised-description": letterCodes(RAISED_LETTERS),
  "canadian-low-key-ends": shapeCodes(LOW_KEY_ENDS),
  "canadian-low-key-letters": letterCodes(LOW_KEY_LETTERS),
  "canadian-low-small-hint-text": letterCodes(LOW_HINT_LETTERS),
  "canadian-low-mid-dot": shapeCodes({ dot: LOW_MID_DOT }),
  "canadian-low-labels": letterCodes(LOW_LABEL_LETTERS),
  "canadian-low-arrow-key-letters": letterCodes(LOW_KEY_ARROWS),
  "cyrillic-labels": letterCodes(LABEL_LETTERS),
  "glagolitic-key-letters": letterCodes(KEY_LETTERS),
  "coptic-arrow-key-letters": letterCodes(KEY_ARROWS),
  "runic-key-ends": shapeCodes(KEY_ENDS),
  "runic-panel-edges": shapeCodes(PANEL_EDGES),
  "canadian-segment-outline": shapeCodes(SEGMENT_OUTLINE),
  "canadian-chip": shapeCodes(CHIP),
  "canadian-option-box-selected": shapeCodes(ITEM_BOX_FILL),
  "canadian-option-box-outline": shapeCodes(ITEM_BOX_OUTLINE),
  "p16-small-hint-text": letterCodes(HINT_LETTERS),
  "p16-mid-dot": shapeCodes({ dot: MID_DOT }),
};
