// The shapes that DEC-202 moved out of plane 16 (SPEC-010 R15.9, R15.11; RES-309): the segment
// outline, the chip and the two item boxes, 46 glyphs. The frozen prototype draws them at
// plane-16 codes, and the build draws them at Canadian Syllabics codes, which Ghostty does not
// constrain. The golden states and the font golden of the frozen prototype keep the old codes.
// This file is the one map from an old code to its new code: the reference test reads each
// golden state through it, and the import leaves the four sets out of its glyph hashes.

/** A new code is its old code less this number: U+1010AC is now U+14AC. */
const SHIFT = 0xf_fc_00;

/** The old codes, as runs: the first code and the number of codes. */
const OLD_RUNS: readonly (readonly [first: number, count: number])[] = [
  [0x10_10_90, 16],
  [0x10_10_a4, 4],
  [0x10_10_ac, 6],
  [0x10_10_ba, 20],
];

/**
 * The four glyph sets of the font golden of the frozen prototype whose shapes moved, each with
 * the name of its set in the build.
 */
export const MOVED_SETS: Readonly<Record<string, string>> = {
  "p16-segment-outline": "canadian-segment-outline",
  "p16-chip": "canadian-chip",
  "p16-option-box-selected": "canadian-option-box-selected",
  "p16-option-box-outline": "canadian-option-box-outline",
};

/** The code that the build draws for a code of the frozen prototype. */
export function movedCode(code: number): number {
  const isMoved = OLD_RUNS.some(([first, count]) => code >= first && code < first + count);
  return isMoved ? code - SHIFT : code;
}

/** A text of a golden state with each old code as its new code. */
export function movedText(text: string): string {
  return [...text]
    .map((char) => String.fromCodePoint(movedCode(char.codePointAt(0) ?? 0)))
    .join("");
}
