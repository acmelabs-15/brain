// The cut of a name of the statusline (SPEC-010 R4.1, R4.4): the cells that a text takes in the
// terminal, a name cut to a number of cells with the mark `…`, and the fixed cut of the directory
// name, the repo name and the branch name (DEC-178, DEC-179, DEC-180). `pills-left.ts` applies the
// fixed cut before the layout measures; the width cut of `layout.ts` cuts a name further in a row
// that is too wide.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { numberValue, pickValue } from "./values";
import type { OptionValues } from "./values";

/** The mark at the end of a cut name: U+2026, which takes one cell (DEC-178). */
export const CUT_MARK = "…";

// The characters that take no cell: the ones that the layout removes (control and format
// characters, the line and paragraph separators), each combining mark, and the middle and end
// parts of a Hangul syllable, which macOS writes one by one in a file name.
const NO_CELL = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Mn}\p{Me}ᅠ-ᇿힰ-퟿]/u;

// The characters that take two cells: the wide and the fullwidth characters of East Asian Width
// (Unicode Annex 11) by their blocks, and each emoji that shows as a picture. A regional
// indicator takes one cell, so that the two of a flag take two.
const TWO_CELLS =
  /[ᄀ-ᅟ〈〉☰-☷⚊-⚏⺀-〾ぁ-㉇㉐-꓏ꥠ-꥿가-힣豈-﫿︐-︙︰-﹯＀-｠￠-￦\u{16FE0}-\u{16FE4}\u{16FF0}-\u{16FF6}\u{17000}-\u{18DFF}\u{1AFF0}-\u{1B2FF}\u{1D300}-\u{1D376}\u{1F200}-\u{1F2FF}\u{20000}-\u{3FFFD}]|(?![\u{1F1E6}-\u{1F1FF}])\p{Emoji_Presentation}/u;

// The printable characters of ASCII, from the space to `~`: each takes one cell.
const ASCII_FIRST = 0x20;
const ASCII_LAST = 0x7e;

/** The cells that one character takes: 0, 1 or 2. */
function cellsOfCharacter(character: string): number {
  // Most characters of a row are ASCII: the layout measures each cell of each row at each draw.
  const code = character.codePointAt(0) ?? 0;
  if (code >= ASCII_FIRST && code <= ASCII_LAST) {
    return 1;
  }
  if (NO_CELL.test(character)) {
    return 0;
  }
  return TWO_CELLS.test(character) ? 2 : 1;
}

/** The cells that a text takes in the terminal: the unit of a cut length (R4.1). */
export function cellsOf(text: string): number {
  let cells = 0;
  for (const character of text) {
    cells += cellsOfCharacter(character);
  }
  return cells;
}

/**
 * A name that takes `cells` cells at most. A name that takes more shows its first cells and the
 * mark. The cut does not split a character that takes two cells: that character goes too, and the
 * name and the mark then take one cell less (the agent's choices 26 and 45). Nothing here has the
 * size of `cells`, so a very large number costs nothing.
 */
export function cutToCells(name: string, cells: number): string {
  if (!(cellsOf(name) > cells)) {
    return name;
  }
  const room = cells - cellsOf(CUT_MARK);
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

/** The switch and the length of a fixed cut, as its two options give them (R9.1). */
export type FixedCut = {
  /** The cut switch is `on`. The key `t` of the keyboard focus gives another value (R15.6). */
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

/** The length option of each cut switch (R9.1). */
const lengthKeyOf = {
  statuslineDirectoryCut: "statuslineDirectoryCutLength",
  statuslineRepoCut: "statuslineRepoCutLength",
  statuslineRepoBranchCut: "statuslineRepoBranchCutLength",
} as const;

/** The switch option of a fixed cut: of the directory name, the repo name or the branch name. */
export type CutSwitchKey = keyof typeof lengthKeyOf;

/** The fixed cut that the options give a name: its switch and its length. */
export function fixedCutOf(options: OptionValues, key: CutSwitchKey): FixedCut {
  return {
    on: pickValue(options, key) === "on",
    length: numberValue(options, lengthKeyOf[key]),
  };
}
