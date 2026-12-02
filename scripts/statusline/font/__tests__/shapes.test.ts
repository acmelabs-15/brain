import { describe, expect, test } from "bun:test";
import path from "node:path";

import { dividerGlyphs, progressBarGlyphs, progressIconGlyphs, statuslineShapes } from "../shapes";
import type { Cell } from "../shapes";
import { boxOf, codeText } from "../tables";
import type { Glyph } from "../tables";

// The cell of Google Sans Code Nerd Font Mono, the source of the fixture.
const CELL: Cell = { width: 1200, top: 1932, bottom: -572, capHeight: 1432 };

// The outline of one glyph in the form of the fixture: what fontTools reads from a glyf table.
type Shape = { advance: number; lsb: number; bounds: number[]; ends: number[]; points: number[][] };

// The expected shapes come from a run of build-font.py, read back with fontTools: an independent
// source, not points computed the way shapes.ts computes them.
async function expectedShapes(): Promise<Map<string, Shape>> {
  const text = await Bun.file(
    path.join(import.meta.dir, "fixtures/build-font-py-shapes.txt"),
  ).text();
  const shapes = new Map<string, Shape>();
  for (const line of text.split("\n")) {
    if (line.startsWith("U+")) {
      const [key = "", ...words] = line.split(" ");
      const at = (word: string) => words.indexOf(word);
      const numbers = (from: number, to: number) => words.slice(from + 1, to).map(Number);
      shapes.set(key, {
        advance: Number(words[at("advance") + 1]),
        lsb: Number(words[at("lsb") + 1]),
        bounds: numbers(at("bounds"), at("ends")),
        ends: numbers(at("ends"), at("points")),
        points: words.slice(at("points") + 1).map((p) => p.split(",").map(Number)),
      });
    }
  }
  return shapes;
}

function shapeOf(glyph: Glyph): Shape {
  const box = boxOf(glyph.contours);
  const ends: number[] = [];
  let count = 0;
  for (const contour of glyph.contours) {
    count += contour.length;
    ends.push(count - 1);
  }
  return {
    advance: glyph.advance,
    lsb: box?.xMin ?? 0,
    bounds: box ? [box.xMin, box.yMin, box.xMax, box.yMax] : [],
    ends,
    points: glyph.contours.flat().map((p) => [p.x, p.y, p.on ? 1 : 0]),
  };
}

function code(glyph: Glyph): string {
  return glyph.cp === null ? ".notdef" : codeText(glyph.cp);
}

describe("the shapes of the statusline font", () => {
  test("the dividers equal build-font.py point for point", async () => {
    const expected = await expectedShapes();
    const glyphs = dividerGlyphs(CELL);
    expect(glyphs.map((g) => code(g))).toEqual(["U+E0D6", "U+E0D7"]);
    for (const glyph of glyphs) {
      expect(shapeOf(glyph)).toEqual(expected.get(code(glyph)) as Shape);
    }
  });

  test("a divider with a reach goes that far past its outer cell edge, and keeps its other points", async () => {
    const expected = await expectedShapes();
    const [close, open] = dividerGlyphs(CELL, 72);
    // U+E0D6 closes the segment on its left: its fill starts at x -72, not at x 0.
    expect(close && boxOf(close.contours)).toEqual({
      xMin: -72,
      yMin: -572,
      xMax: 1200,
      yMax: 1932,
    });
    // U+E0D7 opens the segment on its right: its fill ends at x 1272, as U+E0B6 does (RES-296).
    expect(open && boxOf(open.contours)).toEqual({ xMin: 0, yMin: -572, xMax: 1272, yMax: 1932 });
    const today = expected.get("U+E0D6") as Shape;
    const points = today.points.map(([x = 0, y = 0, on = 0]) => [x === 0 ? -72 : x, y, on]);
    expect(close && shapeOf(close).points).toEqual(points);
  });

  test("the progress icon steps equal build-font.py point for point", async () => {
    const expected = await expectedShapes();
    const glyphs = progressIconGlyphs(CELL);
    const fill = Array.from({ length: 20 }, (_, i) => codeText(0x16_a1 + i));
    const track = Array.from({ length: 20 }, (_, i) => codeText(0x16_c0 + i));
    expect(glyphs.map((g) => code(g)).toSorted()).toEqual([...fill, ...track].toSorted());
    for (const glyph of glyphs) {
      expect(shapeOf(glyph)).toEqual(expected.get(code(glyph)) as Shape);
    }
  });

  test("the progress bar pieces equal build-font.py, moved up 36 units to the center line 716", async () => {
    const expected = await expectedShapes();
    const glyphs = progressBarGlyphs(CELL);
    expect(glyphs.map((g) => code(g))).toEqual(["U+16D8", "U+16D9", "U+16DA", "U+16DB"]);
    for (const glyph of glyphs) {
      const today = expected.get(code(glyph)) as Shape;
      const [xMin = 0, yMin = 0, xMax = 0, yMax = 0] = today.bounds;
      expect(shapeOf(glyph)).toEqual({
        ...today,
        bounds: [xMin, yMin + 36, xMax, yMax + 36],
        points: today.points.map(([x = 0, y = 0, on = 0]) => [x, y + 36, on]),
      });
    }
  });

  test("the progress bar is centered on the middle of a capital letter (DEC-154)", () => {
    for (const glyph of progressBarGlyphs({ ...CELL, capHeight: 1400 })) {
      const box = boxOf(glyph.contours);
      expect(box && (box.yMin + box.yMax) / 2).toBe(700);
    }
  });

  test("the statusline font holds each shape of R10.3 one time", () => {
    const codes = statuslineShapes(CELL).map((g) => g.cp);
    expect(codes).toHaveLength(46);
    expect(new Set(codes).size).toBe(46);
  });
});
