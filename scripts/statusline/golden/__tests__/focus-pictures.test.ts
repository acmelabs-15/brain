import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { deflateSync } from "node:zlib";

import { FOCUS_PICTURES, FOCUS_PICTURE_INDEX, cornerOf, pngRgba } from "../focus-pictures";
import type { FocusPicture } from "../focus-pictures";

// The corner pictures of the focus reference (SPEC-010 R15.11): the import reads the pixels of
// each PNG of the frozen prototype, to name its corner and to hash its pixels.

const OUTSIDE = [0x21, 0x25, 0x2b, 0xff];
const LINE = [0x41, 0x45, 0x4e, 0xff];
const FILL = [0x2f, 0x32, 0x39, 0xff];

function chunk(type: string, data: Uint8Array): Uint8Array {
  const body = Buffer.concat([Buffer.from(type, "latin1"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(Bun.hash.crc32(body), body.length + 4);
  return out;
}

/** A PNG of 2 by 2 pixels with 8 bits for each channel and the given color type. */
function png(pixels: number[][], colorType = 6): Uint8Array {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(2, 0);
  header.writeUInt32BE(2, 4);
  header.set([8, colorType, 0, 0, 0], 8);
  const [topLeft = [], topRight = [], bottomLeft = [], bottomRight = []] = pixels;
  const rows = Buffer.from([0, ...topLeft, ...topRight, 0, ...bottomLeft, ...bottomRight]);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", new Uint8Array()),
  ]);
}

describe("pngRgba", () => {
  test("gives the size and the pixels of an RGBA picture, row by row", () => {
    const picture = pngRgba(png([OUTSIDE, LINE, LINE, FILL]), "a.png");

    expect(picture.width).toBe(2);
    expect(picture.height).toBe(2);
    expect([...picture.rgba]).toEqual([...OUTSIDE, ...LINE, ...LINE, ...FILL]);
  });

  test("stops at a picture that is not 8-bit RGBA", () => {
    const rgb = png([OUTSIDE.slice(0, 3), LINE.slice(0, 3), LINE.slice(0, 3), FILL.slice(0, 3)], 2);

    expect(() => pngRgba(rgb, "b.png")).toThrow("b.png: not a PNG of 8-bit RGBA with no filter");
  });
});

describe("cornerOf", () => {
  test.each([
    ["top-left", [OUTSIDE, LINE, LINE, FILL]],
    ["top-right", [LINE, OUTSIDE, FILL, LINE]],
    ["bottom-left", [LINE, FILL, OUTSIDE, LINE]],
    ["bottom-right", [FILL, LINE, LINE, OUTSIDE]],
  ])("names the %s corner by the one corner pixel outside the panel", (corner, pixels) => {
    expect<string>(cornerOf(pngRgba(png(pixels), "c.png"), "c.png")).toBe(corner);
  });

  test("stops when not exactly one corner pixel is outside the panel", () => {
    const none = pngRgba(png([FILL, LINE, LINE, FILL]), "d.png");
    const two = pngRgba(png([OUTSIDE, LINE, LINE, OUTSIDE]), "d.png");

    expect(() => cornerOf(none, "d.png")).toThrow("d.png: not a corner picture of a panel");
    expect(() => cornerOf(two, "d.png")).toThrow("d.png: not a corner picture of a panel");
  });
});

const REPO_ROOT = path.resolve(import.meta.dir, "../../../..");
const list = (await Bun.file(path.join(REPO_ROOT, FOCUS_PICTURE_INDEX)).json()) as {
  readonly pictures: readonly FocusPicture[];
};

describe("the corner pictures of the repo", () => {
  test("are 4 pictures, one for each corner of the panel", () => {
    expect(list.pictures.map((entry) => entry.picture)).toEqual([
      "top-left",
      "top-right",
      "bottom-left",
      "bottom-right",
    ]);
    expect(readdirSync(path.join(REPO_ROOT, FOCUS_PICTURES)).toSorted()).toEqual(
      ["index.json", ...list.pictures.map((entry) => entry.file)].toSorted(),
    );
  });

  test("are 38 by 40 pixels in 2 cells of 1 row, with the corner and the hash of the list", () => {
    for (const entry of list.pictures) {
      const bytes = readFileSync(path.join(REPO_ROOT, FOCUS_PICTURES, entry.file));
      const pixels = pngRgba(bytes, entry.file);

      expect({ ...entry, file: "", rgbaSha256: "" }).toEqual({
        picture: cornerOf(pixels, entry.file),
        file: "",
        width: 38,
        height: 40,
        columns: 2,
        rows: 1,
        rgbaSha256: "",
      });
      expect([pixels.width, pixels.height]).toEqual([38, 40]);
      expect(createHash("sha256").update(pixels.rgba).digest("hex")).toBe(entry.rgbaSha256);
    }
  });
});
