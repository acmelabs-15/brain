import { describe, expect, test } from "bun:test";
import path from "node:path";

import { glyphHashSets } from "../../../scripts/statusline/golden/focus-glyphs";
import { GLYPH_SETS } from "../glyphs";

// SPEC-010 R15.9: the glyph code table of the mod is one file, and it holds the codes that the
// font build draws. The other side is the font golden: 656 codes in 19 sets. It has the codes of
// the frozen prototype, and for the four sets that DEC-202 moved the codes of the build.

const hashes = glyphHashSets(path.join(import.meta.dir, "../../.."));

/** The codes of each set, lowest first, with the sets in the order of their names. */
function inOrder(sets: Record<string, readonly number[]>): [string, number[]][] {
  return Object.entries(sets)
    .map(([name, codes]): [string, number[]] => [name, codes.toSorted((a, b) => a - b)])
    .toSorted(([a], [b]) => a.localeCompare(b));
}

describe("the glyph code table (R15.9)", () => {
  test("holds each code of the 19 glyph sets of the font golden, in its set, and no other code", () => {
    const golden = Object.fromEntries(
      Object.entries(hashes).map(([name, codes]) => [
        name,
        Object.keys(codes).map((code) => Number.parseInt(code.replace("U+", ""), 16)),
      ]),
    );
    expect(inOrder(GLYPH_SETS)).toEqual(inOrder(golden));
  });
});
