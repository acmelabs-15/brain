// The hash of a glyph of the focus reference (SPEC-010 R15.9, R15.11). The font golden of the
// frozen prototype holds the outline points of each glyph. The plugin ships no glyph (DEC-124),
// so the repo holds one SHA-256 for each code. The hash covers the outline points with their
// on-curve flags, the direction of each contour, the advance and the bounds: the UTF-8 bytes of
// `glyphHashText`. A font test builds the same hash from a built font with `glyphFactsOf`.
//
// The shapes that DEC-202 moved out of plane 16 are not glyphs of the frozen font any more: the
// build draws them at other codes, with an overlap. Their hashes are in a file of their own,
// which the import does not write.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import type { SourceFont } from "../font/tables";

/** The file with the hashes, from the repo root, beside the tests of the font build. */
export const FOCUS_GLYPH_HASHES = "scripts/statusline/font/__tests__/fixtures/ui-glyph-hashes.json";

/** The file with the hashes of the 46 moved glyphs (DEC-202), from the repo root. */
export const MOVED_GLYPH_HASHES =
  "scripts/statusline/font/__tests__/fixtures/ui-glyph-hashes-moved.json";

type GlyphHashFile = { readonly sets: Record<string, Record<string, string>> };

/** The hashes of the two files of the repo at `root`, by glyph set and code: 19 sets, 656 codes. */
export function glyphHashSets(root: string): Record<string, Record<string, string>> {
  const setsOf = (file: string): Record<string, Record<string, string>> =>
    (JSON.parse(readFileSync(path.join(root, file), "utf-8")) as GlyphHashFile).sets;
  return { ...setsOf(FOCUS_GLYPH_HASHES), ...setsOf(MOVED_GLYPH_HASHES) };
}

export type ContourDirection = "clockwise" | "counterclockwise";

/** One point of a contour: x, y, and 1 for a point on the curve or 0 for a control point. */
export type GlyphPoint = readonly [x: number, y: number, on: number];

/** The facts of a glyph that its hash covers, in the form of the font golden. */
export type GlyphFacts = {
  /** The advance width in font units. */
  readonly advance: number;
  /** The bounding box that the font file stores; null for a glyph with no contour. */
  readonly bounds: {
    readonly xMin: number;
    readonly yMin: number;
    readonly xMax: number;
    readonly yMax: number;
  } | null;
  readonly contours: readonly {
    readonly direction: ContourDirection;
    readonly points: readonly GlyphPoint[];
  }[];
};

/**
 * The text that the hash of a glyph covers: JSON with no space, the keys in this order, the
 * bounds as `[xMin, yMin, xMax, yMax]`, and each point as `[x, y, on]`.
 */
export function glyphHashText(glyph: GlyphFacts): string {
  const { bounds } = glyph;
  return JSON.stringify({
    advance: glyph.advance,
    bounds: bounds === null ? null : [bounds.xMin, bounds.yMin, bounds.xMax, bounds.yMax],
    contours: glyph.contours.map((contour) => ({
      direction: contour.direction,
      points: contour.points.map(([x, y, on]) => [x, y, on]),
    })),
  });
}

/** The SHA-256 of a glyph, as hex. */
export function glyphSha256(glyph: GlyphFacts): string {
  return createHash("sha256").update(glyphHashText(glyph), "utf-8").digest("hex");
}

/**
 * The direction of a contour, with y up as in a font: `clockwise` when the area of the polygon
 * of all its points, control points too, is negative. This rule gives the direction that the
 * font golden holds for each of its 1746 contours.
 */
export function contourDirection(points: readonly GlyphPoint[]): ContourDirection {
  let doubleArea = 0;
  for (const [index, [x, y]] of points.entries()) {
    const [nextX = 0, nextY = 0] = points[(index + 1) % points.length] ?? [];
    doubleArea += x * nextY - nextX * y;
  }
  return doubleArea < 0 ? "clockwise" : "counterclockwise";
}

/** The facts of the glyph of a code in a font file. */
export function glyphFactsOf(font: SourceFont, code: number): GlyphFacts {
  const { box, contours } = font.outline(code);
  return {
    advance: font.advanceOf(code),
    bounds: box,
    contours: contours.map((contour) => {
      const points = contour.map((point): GlyphPoint => [point.x, point.y, point.on ? 1 : 0]);
      return { direction: contourDirection(points), points };
    }),
  };
}
