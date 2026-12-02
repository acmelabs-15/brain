import { describe, expect, test } from "bun:test";

import { FontBuildError, readSourceFont, unicodeRangeBits, writeFont } from "../tables";
import type { FontMetrics, Glyph, Os2Fields } from "../tables";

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

/**
 * A font whose glyph 2 (U+00C5) is a composite glyph of two parts of glyph 1 (U+0041, the square):
 * one moved by (10, 20) with offsets as words, one at half size moved by (-5, 0) with offsets as
 * bytes. Glyph 2 is written as a large simple glyph first, then its record is replaced in place.
 */
function compositeFont(): Uint8Array {
  const room = [Array.from({ length: 20 }, (_, i) => ({ x: i, y: i, on: true }))];
  const bytes = writeFont(
    [
      { cp: null, contours: [], advance: 1200 },
      { cp: 0x41, contours: SQUARE, advance: 1200 },
      { cp: 0xc5, contours: room, advance: 1200 },
    ],
    METRICS,
    new Map(),
  );
  const glyf = directory(bytes).find((entry) => entry.tag === "glyf");
  const loca = directory(bytes).find((entry) => entry.tag === "loca");
  if (!(glyf && loca)) {
    throw new Error("the font has no glyf or loca table");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let at = glyf.offset + view.getUint32(loca.offset + 2 * 4);
  const record = [
    // The contour count -1 and a box.
    [-1, 0, 0, 0, 0],
    // Flags: offsets as words (1), offsets are x and y (2), more parts (32); glyph 1; dx 10, dy 20.
    [35, 1, 10, 20],
  ];
  for (const value of record.flat()) {
    view.setInt16(at, value);
    at += 2;
  }
  // Flags: offsets are x and y (2), one scale (8); glyph 1; dx -5 and dy 0 as bytes; scale 0.5.
  view.setUint16(at, 10);
  view.setUint16(at + 2, 1);
  view.setInt8(at + 4, -5);
  view.setInt8(at + 5, 0);
  view.setInt16(at + 6, 8192);
  return bytes;
}

describe("readSourceFont of a full font (R10.5)", () => {
  test("lists each code that has a glyph, in order", () => {
    const font = readSourceFont(smallFont(), "small");
    expect(font.codes()).toEqual([0x46, 0x16_d8, 0xec_7d, 0x10_ec_7d]);
  });

  test("turns each part of a composite glyph into simple contours", () => {
    const font = readSourceFont(compositeFont(), "composite");
    expect(font.flatOutline(0xc5)).toEqual({
      box: { xMin: 45, yMin: 0, xMax: 1110, yMax: 1452 },
      contours: [
        [
          { x: 110, y: 20, on: true },
          { x: 110, y: 1452, on: true },
          { x: 1110, y: 1452, on: true },
          { x: 1110, y: 20, on: true },
        ],
        [
          { x: 45, y: 0, on: true },
          { x: 45, y: 716, on: true },
          { x: 545, y: 716, on: true },
          { x: 545, y: 0, on: true },
        ],
      ],
    });
  });

  test("gives the outline of a simple glyph as it is", () => {
    const font = readSourceFont(compositeFont(), "composite");
    expect(font.flatOutline(0x41).contours).toEqual(SQUARE);
  });

  test("reads back the OS/2 fields that the writer wrote", () => {
    const os2: Os2Fields = {
      weightClass: 600,
      widthClass: 5,
      panose: [2, 11, 5, 9, 3, 5, 2, 4, 2, 4],
      unicodeRanges: [0, 1, 29, 31, 33, 60, 79, 127],
      fsSelection: 0x01_80,
      typoAscender: 1900,
      typoDescender: -600,
      typoLineGap: 10,
      winAscent: 2340,
      winDescent: 868,
      codePageRanges: [0x01_01, 0x80_00_00_00],
    };
    const bytes = writeFont([{ cp: null, contours: [], advance: 1200 }], METRICS, new Map(), os2);
    expect(readSourceFont(bytes, "os2").os2()).toEqual(os2);
  });
});

describe("the OS/2 fields of the statusline font", () => {
  test("set the Unicode ranges of private use, Runic and planes 15 and 16 (bits 60, 79, 90)", () => {
    expect(readSourceFont(smallFont(), "small").os2().unicodeRanges).toEqual([60, 79, 90]);
  });

  test("take the line from the metrics, with no flag for the typo metrics", () => {
    const os2 = readSourceFont(smallFont(), "small").os2();
    expect(os2).toMatchObject({
      weightClass: 400,
      fsSelection: 0x40,
      typoAscender: 1932,
      typoDescender: -572,
      typoLineGap: 0,
      winAscent: 1932,
      winDescent: 572,
    });
  });
});

describe("unicodeRangeBits", () => {
  test("gives the bit of each block that holds a code, and none for another block", () => {
    expect(unicodeRangeBits([0x41, 0x28_00, 0xe0_b4, 0x10_00_10, 0x16_a1])).toEqual([
      60, 79, 82, 90,
    ]);
    expect(unicodeRangeBits([0x41])).toEqual([]);
  });
});

/** A glyph that leaves room for a composite record of up to 70 bytes in its place. */
const ROOM = [Array.from({ length: 20 }, (_, i) => ({ x: i, y: i, on: true }))];

/**
 * A font with the square at glyph 1 (U+0041) and `count` glyphs with room after it, at U+00C5 and
 * up. `records` writes a composite record in place of a glyph with room, as 16-bit words.
 */
function fontWithRecords(count: number, records: Map<number, number[]>): Uint8Array {
  const glyphs: Glyph[] = [
    { cp: null, contours: [], advance: 1200 },
    { cp: 0x41, contours: SQUARE, advance: 1200 },
  ];
  for (let i = 0; i < count; i += 1) {
    glyphs.push({ cp: 0xc5 + i, contours: ROOM, advance: 1200 });
  }
  const bytes = writeFont(glyphs, METRICS, new Map());
  const glyf = directory(bytes).find((entry) => entry.tag === "glyf");
  const loca = directory(bytes).find((entry) => entry.tag === "loca");
  if (!(glyf && loca)) {
    throw new Error("the font has no glyf or loca table");
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (const [gid, words] of records) {
    const at = glyf.offset + view.getUint32(loca.offset + gid * 4);
    for (const [k, word] of words.entries()) {
      view.setInt16(at + k * 2, word);
    }
  }
  return bytes;
}

// Flags of a component: offsets as words (1) and offsets are x and y (2); more components (32).
const WORDS_XY = 3;
const MORE = 32;

describe("flatOutline of composite glyphs", () => {
  test("applies a 2×2 transform, and to the offset when the offset is scaled", () => {
    // Flags: a 2×2 transform (128) and a scaled offset (2048). A turn of 90 degrees: xx 0, xy 1,
    // yx -1, yy 0 (F2Dot14: 16384 is 1); the offset (100, 0) turns to (0, 100).
    const record = [-1, 0, 0, 0, 0, WORDS_XY + 128 + 2048, 1, 100, 0, 0, 16_384, -16_384, 0];
    const font = readSourceFont(fontWithRecords(1, new Map([[2, record]])), "turn");
    expect(font.flatOutline(0xc5).contours).toEqual([
      [
        { x: 0, y: 200, on: true },
        { x: -1432, y: 200, on: true },
        { x: -1432, y: 1200, on: true },
        { x: 0, y: 1200, on: true },
      ],
    ]);
  });

  test("stops with a message for a composite glyph that uses itself", () => {
    const record = [-1, 0, 0, 0, 0, WORDS_XY, 2, 0, 0];
    const font = readSourceFont(fontWithRecords(1, new Map([[2, record]])), "loop");
    expect(() => font.flatOutline(0xc5)).toThrow(
      "the glyph at U+00C5 of loop has components deeper than 16 levels",
    );
  });

  test("stops with a message for a chain that grows past 1024 components", () => {
    // Glyphs 2 to 6 each use the next glyph 4 times; glyph 7 uses the square 4 times.
    const records = new Map<number, number[]>();
    for (let gid = 2; gid <= 7; gid += 1) {
      const next = gid === 7 ? 1 : gid + 1;
      const component = (more: boolean) => [WORDS_XY + (more ? MORE : 0), next, 0, 0];
      records.set(gid, [
        // The contour count -1 and a box.
        -1,
        0,
        0,
        0,
        0,
        ...component(true),
        ...component(true),
        ...component(true),
        ...component(false),
      ]);
    }
    const font = readSourceFont(fontWithRecords(6, records), "chain");
    expect(() => font.flatOutline(0xc5)).toThrow(
      "the glyph at U+00C5 of chain has more than 1024 components",
    );
  });
});

/** The place of the cmap subtable of a format in the font, from its encoding records. */
function subtableOf(bytes: Uint8Array, format: number): number {
  const cmap = directory(bytes).find((entry) => entry.tag === "cmap")?.offset ?? 0;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let i = 0; i < view.getUint16(cmap + 2); i += 1) {
    const sub = cmap + view.getUint32(cmap + 4 + i * 8 + 4);
    if (view.getUint16(sub) === format) {
      return sub;
    }
  }
  throw new Error(`no cmap subtable of format ${format}`);
}

describe("codes", () => {
  test("lists the codes of a font with only a format 4 subtable", () => {
    const bytes = writeFont(
      [
        { cp: null, contours: [], advance: 1200 },
        { cp: 0x41, contours: SQUARE, advance: 1200 },
        { cp: 0x42, contours: SQUARE, advance: 1200 },
        { cp: 0xe0_b6, contours: CURVE, advance: 1200 },
      ],
      METRICS,
      new Map(),
    );
    // Format 99 is no format that the reader knows, so only format 4 stays.
    new DataView(bytes.buffer).setUint16(subtableOf(bytes, 12), 99);
    const font = readSourceFont(bytes, "basic");
    expect(font.codes()).toEqual([0x41, 0x42, 0xe0_b6]);
    expect(font.outline(0xe0_b6).contours).toEqual(CURVE);
  });

  test("stops with a message for a format 12 group of codes past U+10FFFF", () => {
    const bytes = smallFont();
    // The end code of the first group.
    new DataView(bytes.buffer).setUint32(subtableOf(bytes, 12) + 16 + 4, 0xff_ff_ff_ff);
    expect(() => readSourceFont(bytes, "hostile").codes()).toThrow(
      "hostile has a cmap group of codes past U+10FFFF",
    );
  });
});
