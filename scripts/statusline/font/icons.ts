// The icon copies of the statusline font (SPEC-010 R10.3, R10.4, DEC-159): a scaled copy of each
// icon of the Nerd Font, at its copy code of R5.3 (DEC-172).
// Base: copyOutline of the proof build-all.ts of RES-291 (part B2).

import { CopyCodeError, copyCodes } from "../../../mod/statusline/copy-code";
import { statuslineShapes } from "./shapes";
import type { Cell } from "./shapes";
import { FontBuildError } from "./tables";
import type { Box, Contour, Glyph, SourceFont } from "./tables";

/** The widest copy, in font units: the width rule of build-font.py (DEC-136, RES-274). */
const ICON_MAX_WIDTH = 1700;
/** The name ID of the version string, such as "Version 7.001;Nerd Fonts 3.5.1". */
const VERSION_NAME_ID = 5;
const NERD_FONTS_RELEASE = /Nerd Fonts (?<release>\d+\.\d+\.\d+)/u;
const NAME_LIST_LINE = /^nf-\S+ (?<code>[0-9a-f]{4,5})$/u;

/** fontTools' otRound(): a half goes up. TTGlyphPen rounds each stored point so. */
function otRound(x: number): number {
  return Math.floor(x + 0.5);
}

/**
 * The points of a copy: scaled by `min(cap height / icon height, 1700 / icon width)` and centered
 * on the middle of the cell and of a capital letter (R10.4). The scale uses the stored box of the
 * glyph. The points are the ones that the fontTools pens of build-font.py give (RES-291 B2): a
 * contour starts at its first on-curve point, a contour of one point goes, and a last point that
 * repeats the first point goes.
 */
function copyOutline(box: Box, contours: Contour[], cell: Cell): Contour[] {
  const scale = Math.min(
    cell.capHeight / (box.yMax - box.yMin),
    ICON_MAX_WIDTH / (box.xMax - box.xMin),
  );
  if (!Number.isFinite(scale)) {
    // A box of no width and no height: nothing to scale.
    return [];
  }
  const dx = cell.width / 2 - ((box.xMin + box.xMax) / 2) * scale;
  const dy = cell.capHeight / 2 - ((box.yMin + box.yMax) / 2) * scale;
  const copy: Contour[] = [];
  for (const contour of contours) {
    const firstOn = contour.findIndex((p) => p.on);
    const points =
      firstOn > 0 ? [...contour.slice(firstOn), ...contour.slice(0, firstOn)] : [...contour];
    if (points.length < 2) {
      continue;
    }
    const [first] = points;
    const last = points.at(-1);
    if (first && last && (last.on || firstOn === -1) && first.x === last.x && first.y === last.y) {
      points.pop();
    }
    copy.push(
      points.map((p) => ({ x: otRound(p.x * scale + dx), y: otRound(p.y * scale + dy), on: p.on })),
    );
  }
  return copy;
}

/** A code of the name list that gets no copy, and why. */
export type SkippedIcon = { code: number; reason: string };

export type IconCopies = {
  /** One glyph for each copy, at its copy code, with the advance of one cell. */
  copies: Glyph[];
  /** The source codes that got a copy, in order: the list of statusline-font.json (R10.6). */
  sourceCodes: number[];
  skipped: SkippedIcon[];
};

/** The copy codes of R5.3; a collision stops the build with the message of the rule. */
function copyCodesOrStop(sources: number[], shapeCodes: number[]): Map<number, number> {
  try {
    return copyCodes(sources, shapeCodes);
  } catch (error) {
    if (error instanceof CopyCodeError) {
      throw new FontBuildError(error.message);
    }
    throw error;
  }
}

/**
 * A copy of each icon of `icons` at the codes `sources`, scaled for the cell (R10.4). A code that
 * the font does not hold, or a glyph with no outline, gets no copy. The build stops when two copies
 * get one code, or a copy gets the code of a shape (R5.3), and on a composite glyph (R10.2).
 */
export function iconCopies(icons: SourceFont, sources: Iterable<number>, cell: Cell): IconCopies {
  const unique = [...new Set(sources)];
  const shapeCodes = statuslineShapes(cell).map((g) => g.cp ?? 0);
  const codes = copyCodesOrStop(
    unique.filter((code) => icons.has(code)),
    shapeCodes,
  );
  const copies: Glyph[] = [];
  const sourceCodes: number[] = [];
  const skipped: SkippedIcon[] = [];
  for (const code of unique) {
    const copyCode = codes.get(code);
    if (copyCode === undefined) {
      skipped.push({ code, reason: "the font has no glyph at this code" });
      continue;
    }
    const { box, contours } = icons.outline(code);
    const outline = box ? copyOutline(box, contours, cell) : [];
    if (outline.length === 0) {
      skipped.push({ code, reason: "the glyph has no outline" });
      continue;
    }
    copies.push({ cp: copyCode, contours: outline, advance: cell.width });
    sourceCodes.push(code);
  }
  sourceCodes.sort((a, b) => a - b);
  return { copies, sourceCodes, skipped };
}

/**
 * The Nerd Fonts release of a font that the font patcher of Nerd Fonts wrote: it ends the version
 * string (name ID 5), as in "Version 7.001;Nerd Fonts 3.5.1".
 */
export function nerdFontsRelease(font: SourceFont): string {
  const release = NERD_FONTS_RELEASE.exec(font.nameRecord(VERSION_NAME_ID) ?? "")?.groups?.release;
  if (release === undefined) {
    throw new FontBuildError(
      `${font.label} names no Nerd Fonts release in its version string: the build needs Google Sans Code Nerd Font`,
    );
  }
  return release;
}

/** Each code of the name list of Nerd Fonts (R5.5) one time, in the order of the list. */
export function nameListCodes(text: string): number[] {
  const codes = new Set<number>();
  for (const line of text.split("\n")) {
    const code = NAME_LIST_LINE.exec(line)?.groups?.code;
    if (code !== undefined) {
      codes.add(Number.parseInt(code, 16));
    }
  }
  return [...codes];
}
