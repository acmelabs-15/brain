import { describe, expect, test } from "bun:test";

import { FontBuildError, readSourceFont, writeFont } from "../tables";
import type { FontMetrics, Glyph } from "../tables";

// A small font built inside the test, so the test needs no font file on the machine.
const METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1050,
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
const CURVE = [
  [
    { x: -200, y: 390, on: true },
    { x: 600, y: 970, on: false },
    { x: 1400, y: 390, on: true },
  ],
];

function smallFont(): Uint8Array {
  const glyphs: Glyph[] = [
    { cp: null, contours: [], advance: 1200 },
    { cp: 0x46, contours: SQUARE, advance: 1200 },
    { cp: 0x16_d8, contours: CURVE, advance: 1200 },
    { cp: 0xec_7d, contours: SQUARE, advance: 1200 },
    { cp: 0x10_ec_7d, contours: CURVE, advance: 1200 },
  ];
  const names = new Map([
    [1, "Brain"],
    [2, "Regular"],
    [6, "Brain-Regular"],
  ]);
  return writeFont(glyphs, METRICS, names);
}

type Entry = { tag: string; checksum: number; offset: number; length: number };

function directory(bytes: Uint8Array): Entry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const entries: Entry[] = [];
  for (let i = 0; i < view.getUint16(4); i += 1) {
    const at = 12 + i * 16;
    entries.push({
      tag: new TextDecoder().decode(bytes.subarray(at, at + 4)),
      checksum: view.getUint32(at + 4),
      offset: view.getUint32(at + 8),
      length: view.getUint32(at + 12),
    });
  }
  return entries;
}

function sum32(bytes: Uint8Array): number {
  const padded = new Uint8Array(Math.ceil(bytes.length / 4) * 4);
  padded.set(bytes);
  const view = new DataView(padded.buffer);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) {
    sum = (sum + view.getUint32(i)) % 2 ** 32;
  }
  return sum;
}

describe("writeFont", () => {
  test("writes the ten tables of R10.1, sorted by tag in the table directory", () => {
    const tags = directory(smallFont()).map((entry) => entry.tag);
    expect(tags).toEqual([
      "OS/2",
      "cmap",
      "glyf",
      "head",
      "hhea",
      "hmtx",
      "loca",
      "maxp",
      "name",
      "post",
    ]);
  });

  test("starts each table on a 4-byte boundary", () => {
    for (const entry of directory(smallFont())) {
      expect(entry.offset % 4).toBe(0);
    }
  });

  test("gives each table its checksum, and the file the checksum 0xB1B0AFBA", () => {
    const bytes = smallFont();
    for (const entry of directory(bytes)) {
      const data = bytes.slice(entry.offset, entry.offset + entry.length);
      if (entry.tag === "head") {
        // The checksum adjustment is 0 for the checksum of head.
        data.fill(0, 8, 12);
      }
      expect(sum32(data)).toBe(entry.checksum);
    }
    expect(sum32(bytes)).toBe(0xb1_b0_af_ba);
  });

  test("gives the same bytes for the same glyphs", () => {
    expect(smallFont()).toEqual(smallFont());
  });

  test("writes a font of many glyphs, each one read back", () => {
    const glyphs: Glyph[] = [{ cp: null, contours: [], advance: 1200 }];
    for (let i = 0; i < 300; i += 1) {
      glyphs.push({ cp: 0x10_00_00 + i, contours: i % 2 ? SQUARE : CURVE, advance: 1200 });
    }
    const font = readSourceFont(writeFont(glyphs, METRICS, new Map()), "many");
    expect(font.outline(0x10_00_00).contours).toEqual(CURVE);
    expect(font.outline(0x10_01_2b).contours).toEqual(SQUARE);
  });

  test("stops when glyph 0 is not the empty .notdef glyph", () => {
    expect(() =>
      writeFont([{ cp: 0x46, contours: SQUARE, advance: 1200 }], METRICS, new Map()),
    ).toThrow(FontBuildError);
  });

  test("stops when two glyphs have the same code", () => {
    const glyphs: Glyph[] = [
      { cp: null, contours: [], advance: 1200 },
      { cp: 0x46, contours: SQUARE, advance: 1200 },
      { cp: 0x46, contours: CURVE, advance: 1200 },
    ];
    expect(() => writeFont(glyphs, METRICS, new Map())).toThrow("U+0046");
  });
});

describe("readSourceFont", () => {
  test("reads back the metrics that the writer wrote", () => {
    expect(readSourceFont(smallFont(), "small").metrics()).toEqual(METRICS);
  });

  test("finds a code of the basic plane and a code of plane 16", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(font.outline(0x16_d8).contours).toEqual(CURVE);
    expect(font.outline(0x10_ec_7d).contours).toEqual(CURVE);
    expect(font.outline(0xec_7d).contours).toEqual(SQUARE);
  });

  test("reads the stored bounding box of a glyph", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(font.outline(0x16_d8).box).toEqual({ xMin: -200, yMin: 390, xMax: 1400, yMax: 970 });
  });

  test("reads the advance of a code and a name record", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(font.advanceOf(0x46)).toBe(1200);
    expect(font.nameRecord(1)).toBe("Brain");
    expect(font.nameRecord(6)).toBe("Brain-Regular");
    expect(font.nameRecord(5)).toBeNull();
  });

  test("tells if the font holds a code", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(font.has(0xec_7d)).toBe(true);
    expect(font.has(0xec_7e)).toBe(false);
  });

  test("stops with a message for a code with no glyph", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(() => font.outline(0xe7_25)).toThrow("small has no glyph at U+E725");
  });

  test("stops with a message for a composite glyph", () => {
    const bytes = smallFont();
    const glyf = directory(bytes).find((entry) => entry.tag === "glyf");
    const loca = directory(bytes).find((entry) => entry.tag === "loca");
    if (!(glyf && loca)) {
      throw new Error("the small font has no glyf or loca table");
    }
    // Glyph 3 holds U+EC7D. Set its contour count to -1, the mark of a composite glyph.
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    view.setInt16(glyf.offset + view.getUint32(loca.offset + 3 * 4), -1);
    const font = readSourceFont(bytes, "small");
    expect(() => font.outline(0xec_7d)).toThrow(
      "the glyph at U+EC7D of small is a composite glyph",
    );
  });

  test("stops with a message for a file that is not a TrueType font", () => {
    const bytes = new TextEncoder().encode("OTTO and other bytes");
    expect(() => readSourceFont(bytes, "other.otf")).toThrow(
      "other.otf is not a TrueType font file",
    );
  });

  test("stops with a message for a font file that is cut short", () => {
    const bytes = smallFont().slice(0, 300);
    const font = readSourceFont(bytes, "short.ttf");
    expect(() => font.outline(0xec_7d)).toThrow("short.ttf is damaged or cut short");
    expect(() => font.outline(0xec_7d)).toThrow(FontBuildError);
  });

  test("stops with a message for a table directory that is cut short", () => {
    const bytes = smallFont().slice(0, 40);
    expect(() => readSourceFont(bytes, "short.ttf")).toThrow("short.ttf is damaged or cut short");
  });
});
