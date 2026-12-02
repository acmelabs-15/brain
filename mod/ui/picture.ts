// The pictures of the shared components (SPEC-010 R15.8, R15.13): a picture draws what a glyph
// cannot, because a cell of text has two colors and a round corner with a line has three.
// This file has the four corners of the panel of a dialog (RES-303, version 4.5), and the edge
// rows of a chosen item with the cursor (RES-303, version 4.12).
//
// The pixels fit a cell of 19 by 40 px: Peter's setup, a 2x display at 16 pt (R15.13). Claude
// Code refuses a tree with more than 2,097,152 bytes of `Image` source, and a picture takes 4
// bytes for each pixel.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { PANEL_FILL, PANEL_LINE } from "./cells";
import type { Color, UiPicture } from "./cells";

/** The pixels of one cell. */
export const CELL_PIXELS = { width: 19, height: 40 } as const;

/** The bytes of `Image` source that a row of `columns` cells takes as a picture. */
export function pictureRowBytes(columns: number): number {
  return 4 * columns * CELL_PIXELS.width * CELL_PIXELS.height;
}

/** The red, green and blue of a color, each from 0 to 255. */
export function rgbOf(color: Color): [number, number, number] {
  const value = Number.parseInt(color.slice(1), 16);
  return [Math.floor(value / 65_536) % 256, Math.floor(value / 256) % 256, value % 256];
}

const BASE64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

/** The two base64 characters of each value of 12 bits. */
const BASE64_PAIRS = Array.from(
  { length: 4096 },
  (_, value) => `${BASE64[Math.floor(value / 64)] ?? ""}${BASE64[value % 64] ?? ""}`,
);

/**
 * Bytes as base64 text. The mod has no `Buffer` and no `btoa` to rely on. Two characters at a
 * time: a picture row has more than 300,000 bytes, and a slow picture delays a key.
 */
export function base64(bytes: Uint8Array): string {
  const pairOf = (value: number): string => BASE64_PAIRS[value] ?? "";
  const whole = bytes.length - (bytes.length % 3);
  let text = "";
  for (let at = 0; at < whole; at += 3) {
    const value = (bytes[at] ?? 0) * 65_536 + (bytes[at + 1] ?? 0) * 256 + (bytes[at + 2] ?? 0);
    text += pairOf(Math.floor(value / 4096)) + pairOf(value % 4096);
  }
  const rest = bytes.length - whole;
  if (rest > 0) {
    const value = (bytes[whole] ?? 0) * 65_536 + (bytes[whole + 1] ?? 0) * 256;
    const last = rest === 2 ? `${pairOf(value % 4096).slice(0, 1)}=` : "==";
    text += pairOf(Math.floor(value / 4096)) + last;
  }
  return text;
}

/** The width of the line of the panel, and of an item. */
const LINE = 3;
/** The places in a pixel where its color is measured, in each direction. */
const SAMPLES = [0.125, 0.375, 0.625, 0.875];

/** A corner of the panel of a dialog. */
export type PanelCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/** The cells of a corner picture, in one row. */
const PANEL_CORNER_COLUMNS = 2;
/** The radius of the corners of the panel: 2087.5 font units of 62.5 units a pixel. */
const PANEL_RADIUS = 33.4;
/** The color outside a corner of the panel: the background of the terminal (RES-303). */
const OUTSIDE_PANEL: Color = "#21252b";

const panelCornerPictures = new Map<PanelCorner, UiPicture>();

/**
 * A corner of the panel of a dialog as a picture of its two cells, 38 by 40 px: the terminal
 * color outside, the line of 3 px, and the fill, with a round corner of 33.4 px. The line lies
 * on the pixels of the edge glyphs of the panel: the outer 3 pixel rows and columns of the cell.
 * The four pictures take 24,320 bytes of `Image` source (R15.13). A terminal with no kitty
 * graphics shows blank cells in their place.
 */
export function panelCornerPicture(corner: PanelCorner): UiPicture {
  const known = panelCornerPictures.get(corner);
  if (known !== undefined) {
    return known;
  }
  const width = PANEL_CORNER_COLUMNS * CELL_PIXELS.width;
  const { height } = CELL_PIXELS;
  const isRight = corner.endsWith("right");
  const isBottom = corner.startsWith("bottom");
  const colors = {
    outside: rgbOf(OUTSIDE_PANEL),
    line: rgbOf(PANEL_LINE),
    fill: rgbOf(PANEL_FILL),
  };
  /** The kind of a place in the top-left corner; each other corner is this one, turned round. */
  const kindAt = (x: number, y: number): keyof typeof colors => {
    if (x < PANEL_RADIUS && y < PANEL_RADIUS) {
      const distance = Math.hypot(x - PANEL_RADIUS, y - PANEL_RADIUS);
      if (distance > PANEL_RADIUS) {
        return "outside";
      }
      return distance >= PANEL_RADIUS - LINE ? "line" : "fill";
    }
    return (y < LINE && x >= PANEL_RADIUS) || (x < LINE && y >= PANEL_RADIUS) ? "line" : "fill";
  };
  const bytes = new Uint8Array(4 * width * height);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (const dy of SAMPLES) {
        for (const dx of SAMPLES) {
          const fromLeft = isRight ? width - (x + dx) : x + dx;
          const fromTop = isBottom ? height - (y + dy) : y + dy;
          const color = colors[kindAt(fromLeft, fromTop)];
          red += color[0];
          green += color[1];
          blue += color[2];
        }
      }
      const count = SAMPLES.length ** 2;
      const at = 4 * (y * width + x);
      bytes[at] = Math.round(red / count);
      bytes[at + 1] = Math.round(green / count);
      bytes[at + 2] = Math.round(blue / count);
      bytes[at + 3] = 255;
    }
  }
  const picture: UiPicture = {
    key: `panel-${corner}`,
    rgba: base64(bytes),
    width,
    height,
    columns: PANEL_CORNER_COLUMNS,
  };
  panelCornerPictures.set(corner, picture);
  return picture;
}

/** The edge of an item lies this many pixels into its top row, and its bottom row. */
const EDGE_INSET = 20;
/** The radius of the corners of an item: 1400 font units of 62.5 units a pixel. */
const CORNER_RADIUS = 22.4;
/** Far past the picture: the edge of the item that the other edge row draws. */
const FAR = 1000;

export type ItemEdgePicture = {
  /** The top row or the bottom row of the item. */
  readonly edge: "top" | "bottom";
  /** The cells of the item. */
  readonly columns: number;
  /** The first cell of this picture in the item, and the number of its cells. */
  readonly start: number;
  readonly count: number;
  /** The fill of the item, and the color of its line. The panel shows outside the item. */
  readonly fill: Color;
  readonly line: Color;
  readonly panel: Color;
};

const itemEdgePictures = new Map<string, string>();

/**
 * A part of the top row or the bottom row of an item as a picture: the panel, the round corners
 * of 22.4 px, the line of 3 px inside the edge, and the fill. The pixels are RGBA in base64.
 * The edges lie on whole pixels, so only the pixels near a corner are measured; each other
 * pixel of a pixel row has the color of the middle of that row. A slow picture delays a key.
 */
export function itemEdgePicture(picture: ItemEdgePicture): string {
  const id = Object.values(picture).join("|");
  const known = itemEdgePictures.get(id);
  if (known !== undefined) {
    return known;
  }
  const itemWidth = picture.columns * CELL_PIXELS.width;
  const width = picture.count * CELL_PIXELS.width;
  const { height } = CELL_PIXELS;
  const top = picture.edge === "top" ? EDGE_INSET : -FAR;
  const bottom = picture.edge === "top" ? FAR : EDGE_INSET;
  const colors = {
    outside: rgbOf(picture.panel),
    line: rgbOf(picture.line),
    fill: rgbOf(picture.fill),
  };
  const kindAt = (x: number, y: number): keyof typeof colors => {
    const centerX = Math.min(Math.max(x, CORNER_RADIUS), itemWidth - CORNER_RADIUS);
    const centerY = Math.min(Math.max(y, top + CORNER_RADIUS), bottom - CORNER_RADIUS);
    if (centerX !== x && centerY !== y) {
      const distance = Math.hypot(x - centerX, y - centerY);
      if (distance > CORNER_RADIUS) {
        return "outside";
      }
      return distance >= CORNER_RADIUS - LINE ? "line" : "fill";
    }
    if (x < 0 || x > itemWidth || y < top || y > bottom) {
      return "outside";
    }
    return x < LINE || x > itemWidth - LINE || y < top + LINE || y > bottom - LINE
      ? "line"
      : "fill";
  };
  /** The color of a pixel as one number: red, green and blue, 256 values each. */
  const colorAt = (x: number, y: number): number => {
    let red = 0;
    let green = 0;
    let blue = 0;
    for (const dy of SAMPLES) {
      for (const dx of SAMPLES) {
        const color = colors[kindAt(x + dx, y + dy)];
        red += color[0];
        green += color[1];
        blue += color[2];
      }
    }
    const count = SAMPLES.length ** 2;
    return (
      Math.round(red / count) * 65_536 + Math.round(green / count) * 256 + Math.round(blue / count)
    );
  };
  const bytes = new Uint8Array(4 * width * height);
  const firstX = picture.start * CELL_PIXELS.width;
  for (let y = 0; y < height; y += 1) {
    const middle = colorAt(Math.floor(itemWidth / 2), y);
    for (let x = 0; x < width; x += 1) {
      const itemX = firstX + x;
      const isNearCorner = itemX < CORNER_RADIUS + 2 || itemX > itemWidth - CORNER_RADIUS - 3;
      const color = isNearCorner ? colorAt(itemX, y) : middle;
      const at = 4 * (y * width + x);
      bytes[at] = Math.floor(color / 65_536);
      bytes[at + 1] = Math.floor(color / 256) % 256;
      bytes[at + 2] = color % 256;
      bytes[at + 3] = 255;
    }
  }
  const text = base64(bytes);
  itemEdgePictures.set(id, text);
  return text;
}
