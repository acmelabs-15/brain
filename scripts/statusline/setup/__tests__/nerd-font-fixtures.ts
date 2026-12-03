// Small stand-ins for the files of Google Sans Code Nerd Font, built inside the tests, so that no
// test needs a font of the machine or a download. They have the name records of the real files of
// Nerd Fonts 3.5.1: the family in name ID 16, the style in name ID 17 or 2, the release in ID 5,
// the PostScript name in ID 6.
import { writeFont } from "../../font/tables";
import type { FontMetrics, Glyph } from "../../font/tables";

const METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1047,
  underlinePosition: -200,
  underlineThickness: 100,
};
const SQUARE = [
  [
    { x: 100, y: 0, on: true },
    { x: 100, y: 1432, on: true },
    { x: 1100, y: 1432, on: true },
    { x: 1100, y: 0, on: true },
  ],
];
const NOTDEF: Glyph = { cp: null, contours: [], advance: 1200 };
/**
 * The characters "!" to "~", the mid dot and the four arrows that the glyph sets of the keyboard
 * focus read (R15.9), and the worktree icon of Nerd Fonts 3.5.0 (DEC-122). The advance of the
 * capital F is the cell.
 */
const CODES = [
  ...Array.from({ length: 94 }, (_, index) => 0x21 + index),
  0xb7,
  ...Array.from({ length: 4 }, (_, index) => 0x21_90 + index),
  0xec_7d,
];

export type Variant = "normal" | "mono" | "propo";

const FAMILIES: Record<Variant, string> = {
  normal: "GoogleSansCode Nerd Font",
  mono: "GoogleSansCode Nerd Font Mono",
  propo: "GoogleSansCode Nerd Font Propo",
};
const FILE_PARTS: Record<Variant, string> = { normal: "", mono: "Mono", propo: "Propo" };
const BASIC_STYLES = new Set(["Regular", "Bold", "Italic", "Bold Italic"]);

/** The file name of a style, as the archive of Nerd Fonts names it: GoogleSansCodeNerdFontMono-SemiBold.ttf. */
export function nerdFontFileName(variant: Variant, style: string): string {
  return `GoogleSansCodeNerdFont${FILE_PARTS[variant]}-${style.replaceAll(" ", "")}.ttf`;
}

/** The bytes of one file of Google Sans Code Nerd Font of `release`. */
export function nerdFontBytes(variant: Variant, style: string, release = "3.5.1"): Uint8Array {
  const glyphs = [NOTDEF, ...CODES.map((cp) => ({ cp, contours: SQUARE, advance: 1200 }))];
  const short = `GoogleSansCode NF${variant === "normal" ? "" : variant[0]?.toUpperCase()}`;
  const names = new Map<number, string>([
    [1, short],
    [2, BASIC_STYLES.has(style) ? style : "Regular"],
    [5, `Version 7.001;Nerd Fonts ${release}`],
    // The PostScript name: GoogleSansCodeNFM for Regular, GoogleSansCodeNFM-SemiBold for a style.
    [6, short.replace(" ", "") + (style === "Regular" ? "" : `-${style.replaceAll(" ", "")}`)],
    [16, FAMILIES[variant]],
  ]);
  if (!BASIC_STYLES.has(style)) {
    names.set(17, style);
  }
  return writeFont(glyphs, METRICS, names);
}
