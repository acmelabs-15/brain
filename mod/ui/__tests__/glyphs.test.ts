import { describe, expect, test } from "bun:test";
import path from "node:path";

import { FOCUS_GLYPH_HASHES } from "../../../scripts/statusline/golden/focus-glyphs";
import { GLYPH_SETS } from "../glyphs";

// SPEC-010 R15.9: the glyph code table of the mod is one file, and it holds the codes that the
// font build draws. The font build gets its glyph sets in task 46. Until then the codes of the
// font golden of the frozen prototype are the other side (task 42): 656 codes in 19 sets.

const hashes = (await Bun.file(
  path.join(import.meta.dir, "../../..", FOCUS_GLYPH_HASHES),
).json()) as { readonly sets: Record<string, Record<string, string>> };

/** The codes of each set, lowest first, with the sets in the order of their names. */
function inOrder(sets: Record<string, readonly number[]>): [string, number[]][] {
  return Object.entries(sets)
    .map(([name, codes]): [string, number[]] => [name, codes.toSorted((a, b) => a - b)])
    .toSorted(([a], [b]) => a.localeCompare(b));
}

describe("the glyph code table (R15.9)", () => {
  test("holds each code of the 19 glyph sets of the font golden, in its set, and no other code", () => {
    const golden = Object.fromEntries(
      Object.entries(hashes.sets).map(([name, codes]) => [
        name,
        Object.keys(codes).map((code) => Number.parseInt(code.replace("U+", ""), 16)),
      ]),
    );
    expect(inOrder(GLYPH_SETS)).toEqual(inOrder(golden));
  });
});
