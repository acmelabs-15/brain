import { describe, expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

import { FOCUS_DATA } from "../../../scripts/statusline/golden/focus-file";
import { base64, panelCornerPicture } from "../picture";

// SPEC-010 R15.8: the source of an `Image` is base64 text. The item pictures of the multi select
// are compared with those of the prototype in `select.test.ts`.

describe("the base64 text of the bytes of a picture", () => {
  test("pads the text when the bytes are not a multiple of three", () => {
    const bytes = new TextEncoder().encode("Many");
    expect(base64(bytes.subarray(0, 1))).toBe("TQ==");
    expect(base64(bytes.subarray(0, 2))).toBe("TWE=");
    expect(base64(bytes.subarray(0, 3))).toBe("TWFu");
    expect(base64(bytes)).toBe("TWFueQ==");
  });
});

// SPEC-010 R15.11: the four corner pictures of the frozen prototype are repo test data (task 42).
// `index.json` holds the SHA-256 of the pixels of each one: 4 bytes for each pixel, row by row.

type PictureList = {
  readonly pictures: readonly {
    readonly picture: "top-left" | "top-right" | "bottom-left" | "bottom-right";
    readonly width: number;
    readonly height: number;
    readonly columns: number;
    readonly rgbaSha256: string;
  }[];
};

describe("the corner pictures of the panel of a dialog (R15.8, R15.11)", () => {
  const root = path.resolve(import.meta.dir, "../../..");
  const list = JSON.parse(
    readFileSync(path.join(root, FOCUS_DATA, "pictures/index.json"), "utf-8"),
  ) as PictureList;

  test("each of the four corners has the pixels of the picture of the prototype, byte for byte", () => {
    const drawn = list.pictures.map((entry) => {
      const picture = panelCornerPicture(entry.picture);
      const pixels = Buffer.from(picture.rgba, "base64");
      return {
        picture: entry.picture,
        width: picture.width,
        height: picture.height,
        columns: picture.columns,
        bytes: pixels.length,
        rgbaSha256: createHash("sha256").update(pixels).digest("hex"),
      };
    });
    expect(drawn).toEqual(
      list.pictures.map(({ picture, width, height, columns, rgbaSha256 }) => ({
        picture,
        width,
        height,
        columns,
        bytes: 6080,
        rgbaSha256,
      })),
    );
    expect(new Set(drawn.map((entry) => entry.rgbaSha256)).size).toBe(4);
  });

  test("each corner has a key of its own, so one tree can hold the four", () => {
    const keys = list.pictures.map((entry) => panelCornerPicture(entry.picture).key);
    expect(new Set(keys).size).toBe(4);
  });
});
