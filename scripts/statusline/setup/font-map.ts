/**
 * The map from the codes of the statusline to the statusline font, which each terminal config of
 * the setup writes (SPEC-010 R11.7, DEC-158, DEC-159).
 */
import { codeText } from "../font/tables";

export { FAMILY } from "../font/build";

/** The first and the last code of each range that the terminal maps to Brain (R11.7, DEC-159). */
export const STATUSLINE_RANGES: readonly (readonly [number, number])[] = [
  [0x16_a0, 0x16_df],
  [0xe0_d6, 0xe0_d7],
  [0x10_00_00, 0x10_ff_ff],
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
