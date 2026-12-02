// The glyph codes of the shared components (SPEC-010 R15.9; RES-303, "The codes and why they
// were chosen"). This file is the one table of these codes in the mod. Each component takes its
// glyphs from here, and a test compares `GLYPH_SETS` with the code tables of the font build.
// The font `Brain` holds the glyph of each code (R10, R15.9); the plugin ships no glyph (DEC-124).
//
// Ghostty keeps a plane-16 glyph inside its cell. The Runic, Glagolitic, Coptic, Canadian
// Syllabics and Cyrillic Extended-B codes have no such rule: a glyph there reaches the edges of
// its cell and past them (R15.10).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** A blank cell. Right after a plane-16 glyph a blank cell is U+2800, not a space (R15.9). */
export const BLANK = "\u{2800}";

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
  topLeft: "\u{101090}",
  topRight: "\u{101091}",
  bottomLeft: "\u{101092}",
  bottomRight: "\u{101093}",
  top: "\u{101094}",
  bottom: "\u{101095}",
  left: "\u{101096}",
  right: "\u{101097}",
  topLeftSide: "\u{101098}",
  topRightSide: "\u{101099}",
  bottomLeftSide: "\u{10109A}",
  bottomRightSide: "\u{10109B}",
  topLeftNext: "\u{10109C}",
  topRightNext: "\u{10109D}",
  bottomLeftNext: "\u{10109E}",
  bottomRightNext: "\u{10109F}",
} as const;

/** The top row and the bottom row of the chip of a chosen value. `Next` is the second cell. */
export const CHIP = {
  topLeftNext: "\u{1010A4}",
  topRightNext: "\u{1010A5}",
  bottomLeftNext: "\u{1010A6}",
  bottomRightNext: "\u{1010A7}",
  top: "\u{1010AC}",
  bottom: "\u{1010AD}",
  topLeft: "\u{1010AE}",
  topRight: "\u{1010AF}",
  bottomLeft: "\u{1010B0}",
  bottomRight: "\u{1010B1}",
} as const;

/** The top row and the bottom row of the filled box of a chosen item. */
export const ITEM_BOX_FILL = {
  topLeft: "\u{1010BA}",
  topRight: "\u{1010BB}",
  topLeftNext: "\u{1010BC}",
  topRightNext: "\u{1010BD}",
  top: "\u{1010BE}",
  bottomLeft: "\u{1010BF}",
  bottomRight: "\u{1010C0}",
  bottomLeftNext: "\u{1010C1}",
  bottomRightNext: "\u{1010C2}",
  bottom: "\u{1010C3}",
} as const;

/**
 * The top row and the bottom row of the outline of an item that is not chosen. Its side lines
 * are `SEGMENT_OUTLINE.left` and `SEGMENT_OUTLINE.right`.
 */
export const ITEM_BOX_OUTLINE = {
  topLeft: "\u{1010C4}",
  topRight: "\u{1010C5}",
  topLeftNext: "\u{1010C6}",
  topRightNext: "\u{1010C7}",
  top: "\u{1010C8}",
  bottomLeft: "\u{1010C9}",
  bottomRight: "\u{1010CA}",
  bottomLeftNext: "\u{1010CB}",
  bottomRightNext: "\u{1010CC}",
  bottom: "\u{1010CD}",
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
  "p16-segment-outline": shapeCodes(SEGMENT_OUTLINE),
  "p16-chip": shapeCodes(CHIP),
  "p16-option-box-selected": shapeCodes(ITEM_BOX_FILL),
  "p16-option-box-outline": shapeCodes(ITEM_BOX_OUTLINE),
  "p16-small-hint-text": letterCodes(HINT_LETTERS),
  "p16-mid-dot": shapeCodes({ dot: MID_DOT }),
};
