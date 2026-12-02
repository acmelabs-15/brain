// The corner pictures of the focus reference (SPEC-010 R15.11). The panel of a dialog has a
// picture at each corner: 38 by 40 pixels, 2 cells wide and 1 row high (RES-303, "Dialog"). The
// frozen prototype saved the four pictures as PNG files. The import copies them and reads their
// pixels, to name the corner of each one and to hash its pixels.
import { inflateSync } from "node:zlib";

import { FOCUS_DATA } from "./focus-file";
import type { FocusCorner } from "./focus-file";

/** The folder of the pictures, from the repo root, and its list. */
export const FOCUS_PICTURES = `${FOCUS_DATA}/pictures`;
export const FOCUS_PICTURE_INDEX = `${FOCUS_PICTURES}/index.json`;

/** One picture of the list: its file and what a test compares with a picture of the mod. */
export type FocusPicture = {
  readonly picture: FocusCorner;
  readonly file: string;
  /** The size in pixels. */
  readonly width: number;
  readonly height: number;
  /** The size in cells. */
  readonly columns: number;
  readonly rows: number;
  /** The SHA-256 of the pixels: 4 bytes (red, green, blue, alpha) for each one, row by row. */
  readonly rgbaSha256: string;
};

/** The pixels of a picture: 4 bytes (red, green, blue, alpha) for each one, row by row. */
export type Pixels = { readonly width: number; readonly height: number; readonly rgba: Uint8Array };

const PNG_START = 8;
const RGBA = 6;

/**
 * The pixels of a PNG in the form that the prototype wrote (`final/pictures-golden.ts`): 8 bits
 * for each channel, RGBA, not interlaced, each row with no filter. It stops at each other form.
 */
export function pngRgba(bytes: Uint8Array, label: string): Pixels {
  const file = Buffer.from(bytes);
  let width = 0;
  let height = 0;
  let form = "";
  const data: Buffer[] = [];
  let at = PNG_START;
  while (at + 8 <= file.length) {
    const length = file.readUInt32BE(at);
    const type = file.toString("latin1", at + 4, at + 8);
    const body = file.subarray(at + 8, at + 8 + length);
    if (type === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      form = [...body.subarray(8, 13)].join(",");
    } else if (type === "IDAT") {
      data.push(body);
    }
    at += length + 12;
  }
  const stride = width * 4 + 1;
  const rows = form === `8,${RGBA},0,0,0` ? inflateSync(Buffer.concat(data)) : Buffer.alloc(0);
  const hasNoFilter = Array.from({ length: height }, (_unused, y) => rows[y * stride]).every(
    (filter) => filter === 0,
  );
  if (width === 0 || rows.length !== height * stride || !hasNoFilter) {
    throw new Error(`${label}: not a PNG of 8-bit RGBA with no filter`);
  }
  const rgba = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    rgba.set(rows.subarray(y * stride + 1, (y + 1) * stride), y * width * 4);
  }
  return { width, height, rgba };
}

/** The color outside the panel in a corner picture: the terminal (RES-303, "The colors"). */
const OUTSIDE = "21252bff";

/**
 * The corner of the panel that a picture is for: only at that corner of the picture is the pixel
 * outside the round edge of the panel.
 */
export function cornerOf(picture: Pixels, label: string): FocusCorner {
  const { width, height, rgba } = picture;
  const pixel = (x: number, y: number): string => {
    const start = (y * width + x) * 4;
    return Buffer.from(rgba.subarray(start, start + 4)).toString("hex");
  };
  const corners: [FocusCorner, string][] = [
    ["top-left", pixel(0, 0)],
    ["top-right", pixel(width - 1, 0)],
    ["bottom-left", pixel(0, height - 1)],
    ["bottom-right", pixel(width - 1, height - 1)],
  ];
  const outside = corners.filter(([, color]) => color === OUTSIDE);
  const [first] = outside;
  if (outside.length !== 1 || first === undefined) {
    throw new Error(`${label}: not a corner picture of a panel`);
  }
  return first[0];
}
