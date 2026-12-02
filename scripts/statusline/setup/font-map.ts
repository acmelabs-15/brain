/**
 * The map from the codes of the statusline to the statusline font, which each terminal config of
 * the setup writes (SPEC-010 R11.7, DEC-158, DEC-159).
 */
import { codeText } from "../font/tables";

export { FAMILY } from "../font/build";

/**
 * The first and the last code of each range that the terminal maps to Brain (R11.7). The first
 * three hold the shapes of the pills and the copies of the icons (DEC-159). The last four hold the
 * glyph sets of the keyboard focus and the dialogs (R15.9, RES-303): Canadian Aboriginal
 * Syllabics, Glagolitic, Coptic and Cyrillic Extended-B. Real text in those four scripts, and in
 * Runic, shows statusline shapes in a terminal that is set up (R15.10).
 */
export const STATUSLINE_RANGES: readonly (readonly [number, number])[] = [
  [0x16_a0, 0x16_df],
  [0xe0_d6, 0xe0_d7],
  [0x10_00_00, 0x10_ff_ff],
  [0x14_00, 0x16_7f],
  [0x2c_00, 0x2c_5f],
  [0x2c_80, 0x2c_85],
  [0xa6_40, 0xa6_66],
];

/** A range as Ghostty and kitty write it: U+16A0-U+16DF. */
export function rangeText([first, last]: readonly [number, number]): string {
  return `${codeText(first)}-${codeText(last)}`;
}

/**
 * The name of an old statusline font, which the setup removes from a config (DEC-158): the family
 * names "Statusline Bar 4" to "Statusline Bar 18", and their PostScript names such as
 * "StatuslineBar18-Regular".
 */
export const OLD_FONT = String.raw`Statusline ?Bar ?\d+(?:-\S+)?`;
