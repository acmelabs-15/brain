import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

import { readSourceFont } from "../../font/tables";
import type { SourceFont } from "../../font/tables";
import {
  FOCUS_GLYPH_HASHES,
  contourDirection,
  glyphFactsOf,
  glyphHashSets,
  glyphHashText,
  glyphSha256,
} from "../focus-glyphs";
import type { GlyphFacts } from "../focus-glyphs";
import { FROZEN_GOLDEN } from "../import-focus";

// The hash of a glyph of the focus reference (SPEC-010 R15.9, R15.11): the repo holds one SHA-256
// for each code and no outline point (DEC-124). The font test of a later task builds the same
// hash from a built font.

/** A square of 10 units, clockwise in font coordinates (y goes up), with one point off the curve. */
const SQUARE: GlyphFacts = {
  advance: 1200,
  bounds: { xMin: 0, yMin: 0, xMax: 10, yMax: 10 },
  contours: [
    {
      direction: "clockwise",
      points: [
        [0, 0, 1],
        [0, 10, 1],
        [10, 10, 0],
        [10, 0, 1],
      ],
    },
  ],
};

describe("glyphHashText", () => {
  test("is the advance, the bounds and each contour with its direction and points, as JSON", () => {
    expect(glyphHashText(SQUARE)).toBe(
      '{"advance":1200,"bounds":[0,0,10,10],"contours":[{"direction":"clockwise","points":[[0,0,1],[0,10,1],[10,10,0],[10,0,1]]}]}',
    );
  });

  test("has null bounds and no contour for a glyph with no outline", () => {
    expect(glyphHashText({ advance: 1200, bounds: null, contours: [] })).toBe(
      '{"advance":1200,"bounds":null,"contours":[]}',
    );
  });
});

describe("glyphSha256", () => {
  test("is the SHA-256 of the UTF-8 bytes of that text", () => {
    // `printf '%s' '<the text of the first test>' | shasum -a 256`
    expect(glyphSha256(SQUARE)).toBe(
      "e1782f2a1b41b735195605776b65722884df6cfdfbf43f30bdea3e306a4cb23d",
    );
  });
});

describe("contourDirection", () => {
  test("is clockwise when the points go round to the right, with y up", () => {
    expect(contourDirection(SQUARE.contours[0]?.points ?? [])).toBe("clockwise");
  });

  test("is counterclockwise for the same points in the other order", () => {
    const points = (SQUARE.contours[0]?.points ?? []).toReversed();

    expect(contourDirection(points)).toBe("counterclockwise");
  });
});

describe("glyphFactsOf", () => {
  test("reads the advance, the stored bounds and the contours of a code from a font", () => {
    const font = {
      advanceOf: (code: number) => (code === 0x14_00 ? 1200 : 0),
      outline: (code: number) =>
        code === 0x14_00
          ? {
              box: { xMin: 0, yMin: 0, xMax: 10, yMax: 10 },
              contours: [
                [
                  { x: 0, y: 0, on: true },
                  { x: 0, y: 10, on: true },
                  { x: 10, y: 10, on: false },
                  { x: 10, y: 0, on: true },
                ],
              ],
            }
          : { box: null, contours: [] },
    } as unknown as SourceFont;

    expect(glyphFactsOf(font, 0x14_00)).toEqual(SQUARE);
    expect(glyphFactsOf(font, 0x14_01)).toEqual({ advance: 0, bounds: null, contours: [] });
  });
});

type HashFile = {
  readonly fonts: Record<string, string>;
  readonly sets: Record<string, Record<string, string>>;
};

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const hashFile = (await Bun.file(path.join(REPO_ROOT, FOCUS_GLYPH_HASHES)).json()) as HashFile;

/** The hashes of the two files: those of the frozen font, and those of the moved shapes. */
const hashSets = glyphHashSets(REPO_ROOT);

describe("the glyph hashes of the repo", () => {
  test("hold the 19 glyph sets that version 5.0 draws, with 656 codes (RES-303, DEC-202)", () => {
    const counts = Object.fromEntries(
      Object.entries(hashSets).map(([set, codes]) => [set, Object.keys(codes).length]),
    );

    expect(counts).toEqual({
      "canadian-chip": 10,
      "canadian-low-arrow-key-letters": 4,
      "canadian-low-key-ends": 2,
      "canadian-low-key-letters": 94,
      "canadian-low-labels": 39,
      "canadian-low-mid-dot": 1,
      "canadian-low-small-hint-text": 94,
      "canadian-option-box-outline": 10,
      "canadian-option-box-selected": 10,
      "canadian-raised-description": 94,
      "canadian-segment-outline": 16,
      "canadian-titles-1.5x": 44,
      "coptic-arrow-key-letters": 4,
      "cyrillic-labels": 39,
      "glagolitic-key-letters": 94,
      "p16-mid-dot": 1,
      "p16-small-hint-text": 94,
      "runic-key-ends": 2,
      "runic-panel-edges": 4,
    });
    expect(Object.values(counts).reduce((sum, count) => sum + count, 0)).toBe(656);
  });

  test("hold one SHA-256 for each code, and no outline point", () => {
    const entries = Object.values(hashSets).flatMap((codes) => Object.entries(codes));

    expect(new Set(entries.map(([code]) => code)).size).toBe(656);
    for (const [code, hash] of entries) {
      expect(code).toMatch(/^U\+[\dA-F]{4,6}$/u);
      expect(hash).toMatch(/^[\da-f]{64}$/u);
    }
  });
});

const FROZEN_FONT = path.join(FROZEN_GOLDEN, "../font/BrainR89.ttf");

describe.skipIf(!existsSync(FROZEN_FONT))(
  "the font of the frozen prototype (skipped without the frozen folder)",
  () => {
    test("gives the hash of the repo for each code of the 15 sets that the build did not move, read as a font test reads a built font", () => {
      const bytes = readFileSync(FROZEN_FONT);
      const font = readSourceFont(new Uint8Array(bytes), "BrainR89.ttf");
      const fromFont = Object.fromEntries(
        Object.entries(hashFile.sets).map(([set, codes]) => [
          set,
          Object.fromEntries(
            Object.keys(codes).map((code) => [
              code,
              glyphSha256(glyphFactsOf(font, Number.parseInt(code.slice(2), 16))),
            ]),
          ),
        ]),
      );

      expect(createHash("sha256").update(bytes).digest("hex")).toBe(
        hashFile.fonts["BrainR89.ttf"] ?? "",
      );
      expect(fromFont).toEqual(hashFile.sets);
    });
  },
);
