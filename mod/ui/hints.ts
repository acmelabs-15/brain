// The hint row (SPEC-010 R15.4, R15.5, R15.8; RES-303, "Hints"): each hint is a key in its
// outline and a word, all in dim gray. This file holds the fixed table of the known hints, each
// with its keys, its word and its place in the order. A caller lists the hints to show; when a
// hint shows is the decision of the caller.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { DIM_GRAY, rowTree } from "./cells";
import type { Color, Elements, UiCell } from "./cells";
import {
  BLANK,
  HINT_LETTERS,
  KEY_ARROWS,
  KEY_ENDS,
  KEY_LETTERS,
  LOW_HINT_LETTERS,
  LOW_KEY_ARROWS,
  LOW_KEY_ENDS,
  LOW_KEY_LETTERS,
  LOW_MID_DOT,
  MID_DOT,
  letterGlyph,
} from "./glyphs";
import type { LetterSet } from "./glyphs";

/**
 * The known hints, in the order of a row. A hint has one chord or more: the keys of a chord are
 * pressed together and show with a small "+" between them, and the chords follow one another.
 */
const HINTS = [
  { name: "move", chords: [["\u{2191}/\u{2193}"]], word: "move" },
  { name: "select", chords: [["space"]], word: "select" },
  { name: "change", chords: [["\u{2190}/\u{2192}"]], word: "change" },
  { name: "open", chords: [["enter"]], word: "open" },
  { name: "apply", chords: [["enter"]], word: "apply" },
  { name: "copy", chords: [["c"]], word: "copy" },
  { name: "truncate", chords: [["t"]], word: "truncate" },
  { name: "fastMode", chords: [["f"]], word: "fast mode" },
  // The key of the test dialog of the multi select, which a caller shows only with a test flag
  // (SPEC-010 agent's choice 44). Prototype version 4.20 had this word for the key `g`.
  { name: "test", chords: [["g"]], word: "test" },
  { name: "close", chords: [["esc"]], word: "close" },
  { name: "toggle", chords: [["ctrl", "x"], ["s"]], word: "toggle" },
] as const;

/** The name of a known hint. */
export type HintName = (typeof HINTS)[number]["name"];

type Hint = (typeof HINTS)[number];

export type HintsProps = {
  /** The hints to show. The table gives their order, and each hint shows one time. */
  readonly hints: readonly HintName[];
  /** The color under the row: the fill of the panel in a dialog, none in the statusline. */
  readonly backgroundColor?: Color;
  /** The row sits 9 px lower: the hint row of a dialog whose last item is an item box. */
  readonly low?: boolean;
};

/** The glyphs of a hint row at one height. */
type HintGlyphs = {
  readonly keyEnds: { readonly open: string; readonly close: string };
  readonly keyLetters: LetterSet;
  readonly keyArrows: LetterSet;
  readonly letters: LetterSet;
  readonly midDot: string;
};

const USUAL: HintGlyphs = {
  keyEnds: KEY_ENDS,
  keyLetters: KEY_LETTERS,
  keyArrows: KEY_ARROWS,
  letters: HINT_LETTERS,
  midDot: MID_DOT,
};

const LOW: HintGlyphs = {
  keyEnds: LOW_KEY_ENDS,
  keyLetters: LOW_KEY_LETTERS,
  keyArrows: LOW_KEY_ARROWS,
  letters: LOW_HINT_LETTERS,
  midDot: LOW_MID_DOT,
};

/** One key: a cell for each letter or arrow of its word, between the two ends of its outline. */
function keyChars(key: string, glyphs: HintGlyphs): string[] {
  const letters = [...key].map(
    (character) =>
      letterGlyph(glyphs.keyLetters, character) ??
      letterGlyph(glyphs.keyArrows, character) ??
      BLANK,
  );
  return [glyphs.keyEnds.open, ...letters, glyphs.keyEnds.close];
}

/** A text in the small letters of the hint words. A space is a blank cell. */
function wordChars(text: string, glyphs: HintGlyphs): string[] {
  return [...text].map((character) => letterGlyph(glyphs.letters, character) ?? BLANK);
}

/** One hint: its chords one blank cell apart, one blank cell, and its word. */
function hintChars(hint: Hint, glyphs: HintGlyphs): string[] {
  const chords = hint.chords.map((chord) =>
    chord.flatMap((key, index) => [
      ...(index > 0 ? wordChars("+", glyphs) : []),
      ...keyChars(key, glyphs),
    ]),
  );
  return [
    ...chords.flatMap((chord, index) => [...(index > 0 ? [BLANK] : []), ...chord]),
    BLANK,
    ...wordChars(hint.word, glyphs),
  ];
}

/**
 * The cells of a hint row: the listed hints in the order of the table. Between two hints: two
 * blank cells, the mid dot, two blank cells. Each blank cell is U+2800 (R15.9).
 */
export function hintCells(props: HintsProps): UiCell[] {
  const { backgroundColor } = props;
  const glyphs = props.low === true ? LOW : USUAL;
  return HINTS.filter((hint) => props.hints.includes(hint.name))
    .flatMap((hint, index) => [
      ...(index > 0 ? [BLANK, BLANK, glyphs.midDot, BLANK, BLANK] : []),
      ...hintChars(hint, glyphs),
    ])
    .map((char) => ({
      char,
      fg: DIM_GRAY,
      ...(backgroundColor === undefined ? {} : { bg: backgroundColor }),
    }));
}

/** The hint row as a row of the tree. */
export function Hints<Tree>(props: HintsProps, elements: Elements<Tree>): Tree {
  return rowTree(hintCells(props), elements);
}
