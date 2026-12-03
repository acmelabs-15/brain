// The glyph sets of the keyboard focus and the dialogs (SPEC-010 R15.9; RES-303, "Every value the
// font defines" and "The codes and why they were chosen"). This file holds the shape sets, which
// the build draws from its own geometry, and the letter sets, which it cuts from the letters of
// the terminal style. Each glyph equals the glyph at the same code of the frozen font of the focus
// prototype (DEC-185); a test compares their hashes (R15.11). The four sets whose shapes meet a
// neighbor cell are the exception (DEC-202): they have other codes, and each glyph is the glyph
// of the frozen font with an overlap added (see "the overlap").
// The measures are those of the reference, and so is the order of each step: a point is rounded
// to a whole unit, a contour of a shape is turned clockwise, and a mirror image starts from
// rounded points. A letter keeps the direction of its contours.
// The repo holds no outline point (DEC-124).

import { cellOf } from "./shapes";
import { codeText, FontBuildError } from "./tables";
import type { Box, Contour, Glyph, Point, SourceFont } from "./tables";

/** `count` codes in a row from `first`. */
function run(first: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => first + index);
}

/**
 * The codes of the shape sets, by the name of the glyph set in the font golden of RES-303. The
 * codes equal those of `mod/ui/glyphs.ts`; a test compares the two tables (R15.8).
 */
export const UI_SHAPE_SETS = {
  // The two ends of a key outline: open, close.
  "runic-key-ends": run(0x16_d4, 2),
  // The line of the dialog panel: top, bottom, then left, right.
  "runic-panel-edges": [...run(0x16_d6, 2), ...run(0x16_dc, 2)],
  // The four sets whose shapes meet a neighbor cell (DEC-202): Canadian Syllabics codes, which
  // Ghostty does not constrain. Each code is the old plane-16 code less 0xFFC00, so U+1010AC is
  // now U+14AC.
  // The outline of a segment control: the corner cells, the four lines, the side cells of the
  // corners, the next cells of the corners.
  "canadian-segment-outline": run(0x14_90, 16),
  // The chip of a chosen value: the next cells of its corners, then its top and bottom rows.
  "canadian-chip": [...run(0x14_a4, 4), ...run(0x14_ac, 6)],
  // The filled box of a chosen item: its top row, then its bottom row.
  "canadian-option-box-selected": run(0x14_ba, 10),
  // The outline of an item that is not chosen: its top row, then its bottom row.
  "canadian-option-box-outline": run(0x14_c4, 10),
  // The dot between two hints.
  "p16-mid-dot": [0x10_12_b7],
  // The key ends and the mid dot of a hint row that sits 9 px lower.
  "canadian-low-key-ends": run(0x15_60, 2),
  "canadian-low-mid-dot": [0x16_20],
} as const satisfies Record<string, readonly number[]>;

/** Each ASCII character that shows, from "!" to "~": 94 codes. */
const ASCII = run(0x21, 94);
/** The four arrows of the terminal style: left, up, right, down. */
const ARROWS = run(0x21_90, 4);
/** The characters that a label can show, as small capitals. */
const LABEL_CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&-/";
/** The dialog titles that have 1.5x cells, in the order of their codes. */
const TITLES = ["Model", "Directory"];
/** A title is 1.5 times the text size, so a letter takes 1.5 cells. */
const TITLE_SCALE = 1.5;

/** The cells that a title takes in each of its two rows. */
function titleColumns(title: string): number {
  return Math.ceil(title.length * TITLE_SCALE);
}

/**
 * The codes of the letter sets: the sets that the build cuts from the letters of the terminal
 * style. In a set of letters the glyph of the character at `index` has the code `first + index`.
 * The codes equal those of `mod/ui/glyphs.ts`, as those of the shape sets do.
 */
export const UI_LETTER_SETS = {
  // The 1.5x titles: for each title the cells of its top row, then those of its bottom row.
  "canadian-titles-1.5x": run(
    0x14_00,
    TITLES.reduce((cells, title) => cells + 2 * titleColumns(title), 0),
  ),
  // The letters of a description that sits 9 px higher.
  "canadian-raised-description": run(0x15_00, ASCII.length),
  // The key letters, the hint words, the labels and the arrow keys of a row that sits 9 px lower.
  "canadian-low-key-letters": run(0x15_62, ASCII.length),
  "canadian-low-small-hint-text": run(0x15_c2, ASCII.length),
  "canadian-low-labels": run(0x16_21, LABEL_CHARACTERS.length),
  "canadian-low-arrow-key-letters": run(0x16_48, ARROWS.length),
  // The small capitals of a label.
  "cyrillic-labels": run(0xa6_40, LABEL_CHARACTERS.length),
  // The letters and the arrows in a key outline.
  "glagolitic-key-letters": run(0x2c_01, ASCII.length),
  "coptic-arrow-key-letters": run(0x2c_82, ARROWS.length),
  // The small letters of a hint word.
  "p16-small-hint-text": run(0x10_12_21, ASCII.length),
} as const satisfies Record<string, readonly number[]>;

/** Each code of the glyph sets that the build adds: no icon copy gets one of them (R5.3). */
export function uiGlyphCodes(): number[] {
  return [...Object.values(UI_SHAPE_SETS), ...Object.values(UI_LETTER_SETS)].flat();
}

// ------------------------------------------------------------ the frame --

/**
 * One pixel of the reference setup in font units: a 2x display at 16 pt, with 2000 units to the
 * em. Each edge of a shape lies on a whole pixel of that setup (R15.13).
 */
const PIXEL = 62.5;
/**
 * The frame of the shapes: 19 by 40 pixels, x 6 to 1193.5 and y -436 to 2064 (RES-303, measured
 * in version 4.2). Each measure of a shape counts from this frame. It is not the cell of Ghostty:
 * in the reference setup, with `adjust-font-baseline = -1`, the cell is x 6.25 to 1193.75 and
 * y -500 to 2000 (RES-309; `CELL_PIXELS`). So the frame lies 64 units higher than the cell, which
 * is 1 px and 1.5 units, and a measure "from the top of the row" is 1 px less on the screen. The
 * reference has this look, so the frame stays (DEC-185).
 */
const CELL_LEFT = 6;
const CELL_RIGHT = CELL_LEFT + 19 * PIXEL;
const CELL_TOP = 2064;
const CELL_BOTTOM = CELL_TOP - 40 * PIXEL;
/** The middle of the cell, y 814: the center line of a key, its text and the mid dot. */
const CELL_CENTER = (CELL_TOP + CELL_BOTTOM) / 2;
/** From a cell to the next cell, and from a row to the next row. */
const PITCH_X = 19 * PIXEL;
const PITCH_Y = 40 * PIXEL;
/** The mirror of a left piece in x is a right piece, and of a top piece in y a bottom piece. */
const MIRROR_X = CELL_LEFT + CELL_RIGHT;
const MIRROR_Y = CELL_TOP + CELL_BOTTOM;
/** Each line is 3 px: the panel edge, the segment outline, the item outline, the key outline. */
const LINE = 3 * PIXEL;
/**
 * A glyph of a block with no constraint in Ghostty (Runic, Canadian Syllabics) runs 1 px past its
 * cell along its line, so no seam opens between two cells.
 */
const OVERLAP = PIXEL;
/**
 * A plane-16 glyph is a symbol to Ghostty, which places it as designed only inside y -506 to 1994
 * and x 0 to the cell width (R15.9). So it never reaches the top 70 units of the frame: a side
 * piece runs 70 units past the bottom of the frame in their place. In the cell of Ghostty these
 * are the top 6 units and 6 units past the bottom. The shapes that meet a neighbor cell are no
 * plane-16 glyphs any more (DEC-202), but the body of each one keeps these limits: it is the
 * glyph of the frozen font, so the reference setup draws each pixel as before.
 */
const SYMBOL_TOP = 1994;
const SYMBOL_BOTTOM = CELL_BOTTOM - 70;
/**
 * The pixels of the cell of Ghostty in the reference setup (RES-309): the pixel lines are at
 * x 6.25 and y -500, and each 62.5 units from there, 19 across and 40 down.
 */
const CELL_PIXELS = {
  left: CELL_LEFT + 0.25,
  right: CELL_LEFT + 0.25 + PITCH_X,
  bottom: -500,
  top: -500 + PITCH_Y,
  rows: PITCH_Y / PIXEL,
} as const;
/** Far outside each cell: where an area that goes on past its cells ends before the cut. */
const FAR = 4000;

// --------------------------------------------------------- the measures --

/** The corner radius of the segment outline: 33.4 px. */
const SEGMENT_RADIUS = 2087.5;
/** The top line of a segment control has its lower edge 32 px below the top of its row. */
const SEGMENT_TOP_LINE = CELL_BOTTOM + 8 * PIXEL;
/** The bottom line has its upper edge 8 px below the top of its row. */
const SEGMENT_BOTTOM_LINE = CELL_TOP - 8 * PIXEL;
/** The corner radius of the chip and of an item box: 22.4 px. */
const CHIP_RADIUS = 1400;
/** The chip starts 9 px below the top of its top row and ends 32 px below the top of its bottom row. */
const CHIP_TOP = CELL_TOP - 9 * PIXEL;
const CHIP_BOTTOM = CELL_TOP - 32 * PIXEL;
/** The edge of an item box sits 20 px into its top row and into its bottom row. */
const ITEM_BOX_EDGE = CELL_TOP - 20 * PIXEL;
/** The corner radius of a key outline: 10.1 px. */
const KEY_RADIUS = 630;
/**
 * A row beside an item box moves 9 px: the description above the box sits higher, and the hint
 * row and the label under the box sit lower.
 */
const SHIFT = 9 * PIXEL;
/** The top of a capital of a label: 29 px below the top of its row. */
const LABEL_TOP = CELL_TOP - 29 * PIXEL;
/** The glyphs of the terminal style that the shapes read: the letter "e" and the mid dot. */
const LETTER_E = 0x65;
const SOURCE_MID_DOT = 0xb7;

// ------------------------------------------------------------- contours --

/** A point of an area before the cut into cells: not rounded, and always on the curve. */
type Spot = { x: number; y: number };

function on(x: number, y: number): Point {
  return { x, y, on: true };
}

/** Twice the area of a polygon: above 0 when its points turn counterclockwise (y up). */
function doubleArea(points: readonly Spot[]): number {
  let sum = 0;
  for (const [index, a] of points.entries()) {
    const b = points[(index + 1) % points.length] ?? a;
    sum += a.x * b.y - b.x * a.y;
  }
  return sum;
}

/**
 * A contour as the reference stores it: each point rounded to a whole unit, no last point that
 * repeats the first point, and turned clockwise (y up) with the first point kept first.
 */
function contourOf(points: Point[]): Contour {
  let rounded = points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y), on: p.on }));
  const [first] = rounded;
  const last = rounded.at(-1);
  if (first && last && rounded.length > 1 && first.x === last.x && first.y === last.y) {
    rounded = rounded.slice(0, -1);
  }
  if (doubleArea(rounded) <= 0) {
    return rounded;
  }
  const [head, ...rest] = rounded;
  return head ? [head, ...rest.toReversed()] : [];
}

/** A rectangle; its first point is (x0, y0). */
function rectangle(x0: number, y0: number, x1: number, y1: number): Contour {
  return contourOf([on(x0, y0), on(x0, y1), on(x1, y1), on(x1, y0)]);
}

// A mirror image starts from the rounded points, as the reference makes it, and is rounded again.
function mirrorX(contour: Contour): Contour {
  return contourOf(contour.map((p) => ({ ...p, x: MIRROR_X - p.x })));
}

function mirrorY(contour: Contour): Contour {
  return contourOf(contour.map((p) => ({ ...p, y: MIRROR_Y - p.y })));
}

/** A shape on the left and its mirror image on the right: two glyphs. */
function leftAndRight(left: Contour[]): [Contour[], Contour[]] {
  return [left, left.map((contour) => mirrorX(contour))];
}

/** The contours `shift` units lower, on whole units. */
function lowered(contours: Contour[], shift: number): Contour[] {
  return contours.map((contour) => contour.map((p) => ({ ...p, y: Math.round(p.y - shift) })));
}

/** A circle arc from angle a0 to a1 (degrees) as three quadratic curves, after its first point. */
function curve(cx: number, cy: number, r: number, a0: number, a1: number): Point[] {
  const steps = 3;
  const points: Point[] = [];
  for (let step = 0; step < steps; step += 1) {
    const t0 = ((a0 + ((a1 - a0) * step) / steps) * Math.PI) / 180;
    const t1 = ((a0 + ((a1 - a0) * (step + 1)) / steps) * Math.PI) / 180;
    const mid = (t0 + t1) / 2;
    const k = r / Math.cos((t1 - t0) / 2);
    points.push(
      { x: cx + k * Math.cos(mid), y: cy + k * Math.sin(mid), on: false },
      on(cx + r * Math.cos(t1), cy + r * Math.sin(t1)),
    );
  }
  return points;
}

/** A circle arc from angle a0 to a1 (degrees) as 48 straight pieces, after its first point. */
function arc(cx: number, cy: number, r: number, a0: number, a1: number): Spot[] {
  const steps = 48;
  const spots: Spot[] = [];
  for (let step = 1; step <= steps; step += 1) {
    const t = ((a0 + ((a1 - a0) * step) / steps) * Math.PI) / 180;
    spots.push({ x: cx + r * Math.cos(t), y: cy + r * Math.sin(t) });
  }
  return spots;
}

// ----------------------------------------------- an area cut into cells --

type Side = { inside: (p: Spot) => boolean; cut: (a: Spot, b: Spot) => Spot };

/** The part of a polygon inside a box (the Sutherland-Hodgman cut), side by side. */
function clip(polygon: Spot[], box: Box): Spot[] {
  const atX = (x: number) => (a: Spot, b: Spot) => ({
    x,
    y: a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x),
  });
  const atY = (y: number) => (a: Spot, b: Spot) => ({
    x: a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y),
    y,
  });
  const sides: Side[] = [
    { inside: (p) => p.x >= box.xMin, cut: atX(box.xMin) },
    { inside: (p) => p.x <= box.xMax, cut: atX(box.xMax) },
    { inside: (p) => p.y >= box.yMin, cut: atY(box.yMin) },
    { inside: (p) => p.y <= box.yMax, cut: atY(box.yMax) },
  ];
  let part = polygon;
  for (const { inside, cut } of sides) {
    const input = part;
    part = [];
    for (const [index, current] of input.entries()) {
      const previous = input.at(index - 1) ?? current;
      if (inside(current)) {
        if (!inside(previous)) {
          part.push(cut(previous, current));
        }
        part.push(current);
      } else if (inside(previous)) {
        part.push(cut(previous, current));
      }
    }
  }
  return part;
}

/**
 * A corner with a radius larger than a cell does not fit one glyph. Its area is drawn one time, in
 * the frame of the corner cell, and cut along the cell edges into one glyph for each cell that it
 * crosses. The cuts lie on pixel edges. This gives the part of `area` in the cell `column` cells to
 * the right and `row` rows up, in the frame of that cell; each part stays inside the limits of a
 * plane-16 glyph (`SYMBOL_TOP`).
 */
function cellPart(area: Spot[], width: number, column: 0 | 1, row: -1 | 0 | 1): Contour[] {
  const part = clip(area, {
    xMin: column === 0 ? 0 : CELL_RIGHT,
    yMin: SYMBOL_BOTTOM + row * PITCH_Y,
    xMax: column === 0 ? CELL_RIGHT : width + PITCH_X,
    yMax: SYMBOL_TOP + row * PITCH_Y,
  });
  if (part.length < 3) {
    return [];
  }
  const dx = column === 0 ? 0 : -PITCH_X;
  return [contourOf(part.map((p) => on(p.x + dx, p.y - row * PITCH_Y)))];
}

// ---------------------------------------------------------- the overlap --
//
// A shape that meets a neighbor cell runs past its cell (DEC-202, RES-309). On a screen that
// draws at 1x the cell is 10 pixels for a face of 9.6, and Ghostty puts the glyph in the middle:
// the cell goes from x -25 to x 1225, so a piece that ends at its cell edges leaves a part of a
// pixel open at each side. The body of each piece stays the glyph of the frozen font. The overlap
// is added rectangles, and each one lies where the reference setup has the color of the piece
// already, so that setup draws each pixel as before:
//
// - beside the cell, on the pixels that the piece of the neighbor cell covers in full with its
//   own outline. A pixel that the neighbor covers in part stays out: a second layer of ink
//   changes its color. So a rectangle stops 1.5 units inside an edge of a shape, and a line of
//   3 px gets the 2 px that are whole pixels;
// - below the cell and beside the part outside a corner, on the background of the next cell,
//   which has the color of the piece.

/** True when a contour covers the whole pixel of the reference setup with the low corner (x, y). */
function coversPixel(contour: readonly Spot[], x: number, y: number): boolean {
  const part = clip([...contour], { xMin: x, yMin: y, xMax: x + PIXEL, yMax: y + PIXEL });
  return Math.abs(doubleArea(part)) / 2 > PIXEL * PIXEL - 0.001;
}

/** The runs of `true` in a list: for each run its first index and the index after its last. */
function runsOf(flags: readonly boolean[]): [first: number, end: number][] {
  const runs: [number, number][] = [];
  for (const [index, flag] of flags.entries()) {
    const last = runs.at(-1);
    if (flag && last?.[1] === index) {
      last[1] = index + 1;
    } else if (flag) {
      runs.push([index, index + 1]);
    }
  }
  return runs;
}

/**
 * The rectangles that let a piece run 1 px into the cell at its `side`: the pixels of the first
 * pixel column of that cell which each piece of `neighbors` covers in full. `neighbors` are the
 * pieces that can stand at that side, each in the frame of its own cell. A rectangle has its
 * edges on whole units inside its pixels.
 */
function sideOverlap(side: "left" | "right", neighbors: readonly Contour[][]): Contour[] {
  const x = side === "left" ? CELL_PIXELS.left - PIXEL : CELL_PIXELS.right;
  const shift = side === "left" ? -PITCH_X : PITCH_X;
  const pieces = neighbors.map((contours) =>
    contours.map((contour) => contour.map((p) => ({ x: p.x + shift, y: p.y }))),
  );
  const yOf = (row: number): number => CELL_PIXELS.bottom + row * PIXEL;
  // For each pixel row of the cell, from the bottom: do all neighbors cover its pixel in full?
  const full = Array.from({ length: CELL_PIXELS.rows }, (_, row) =>
    pieces.every((contours) => contours.some((contour) => coversPixel(contour, x, yOf(row)))),
  );
  return runsOf(full).map(([first, end]) =>
    rectangle(Math.ceil(x), Math.ceil(yOf(first)), Math.floor(x + PIXEL), Math.floor(yOf(end))),
  );
}

/**
 * A fill runs 2 px past the bottom of its cell, to y -625: lower than the descent of the terminal
 * style (-572). The cell below a fill has the color of the fill as its background.
 */
const BELOW_OVERLAP = rectangle(
  Math.ceil(CELL_PIXELS.left),
  CELL_PIXELS.bottom - 2 * PIXEL,
  Math.floor(CELL_PIXELS.right),
  CELL_PIXELS.bottom,
);
/**
 * The part outside a left corner runs 1 px past the left of its cell, as high as the cell. The
 * cell there has the color under the box as its background, which is the color of this part.
 */
const OUTSIDE_OVERLAP = rectangle(
  Math.ceil(CELL_PIXELS.left - PIXEL),
  CELL_PIXELS.bottom,
  Math.floor(CELL_PIXELS.left),
  CELL_PIXELS.top,
);

/** The overlap that a kind of row has in addition to its side overlap. */
type RowOverlap = { readonly each: Contour[]; readonly corner: Contour[] };
/** A line meets a neighbor at its sides only. */
const LINE_ROW: RowOverlap = { each: [], corner: [] };
/** The top row of a fill draws the fill: it goes on below its cell. */
const FILL_ROW: RowOverlap = { each: [BELOW_OVERLAP], corner: [] };
/** The bottom row of a fill draws the color outside the fill, also at the left of its corner. */
const OUTSIDE_ROW: RowOverlap = { each: [BELOW_OVERLAP], corner: [OUTSIDE_OVERLAP] };

/**
 * The line round a left corner: the side line at the left of the cell turns into the top line
 * (`top`) or the bottom line. `outer` is the edge of that line on the outside of the corner, and
 * `inner` its other edge.
 */
function cornerLine(radius: number, outer: number, inner: number, top: boolean): Spot[] {
  const cx = CELL_LEFT + radius;
  const cy = top ? outer - radius : outer + radius;
  const far = top ? cy - FAR : cy + FAR;
  const [a0, a1] = top ? [180, 90] : [180, 270];
  return [
    { x: CELL_LEFT, y: far },
    { x: CELL_LEFT, y: cy },
    ...arc(cx, cy, radius, a0, a1),
    { x: cx + FAR, y: outer },
    { x: cx + FAR, y: inner },
    { x: cx, y: inner },
    ...arc(cx, cy, radius - LINE, a1, a0),
    { x: CELL_LEFT + LINE, y: far },
  ];
}

/** The fill inside a round top-left corner: all that is right of the cell's left and below `edge`. */
function cornerFill(radius: number, edge: number): Spot[] {
  const cx = CELL_LEFT + radius;
  const cy = edge - radius;
  return [
    { x: CELL_LEFT, y: -FAR },
    { x: CELL_LEFT, y: cy },
    ...arc(cx, cy, radius, 180, 90),
    { x: FAR, y: edge },
    { x: FAR, y: -FAR },
  ];
}

/**
 * The area outside a round bottom-left corner: all that is below `edge` or left of the corner. The
 * cell of a bottom row has the fill as its background, and the glyph draws the color under it.
 */
function cornerOutside(radius: number, edge: number): Spot[] {
  const cx = CELL_LEFT + radius;
  const cy = edge + radius;
  return [
    { x: -FAR, y: -FAR },
    { x: FAR, y: -FAR },
    { x: FAR, y: edge },
    { x: cx, y: edge },
    ...arc(cx, cy, radius, 270, 180),
    { x: CELL_LEFT, y: FAR },
    { x: -FAR, y: FAR },
  ];
}

/**
 * A row of a box as its pieces: the corner cell and the next cell of each end, cut from `area`,
 * and the cell between the ends, `middle`. Each piece has its overlap onto the pieces beside it.
 * A row is the corner, the next cell, one or more middle cells, and the two mirror images.
 */
function rowPieces(area: Spot[], width: number, middle: Contour, more: RowOverlap) {
  const corner = cellPart(area, width, 0, 0);
  const next = cellPart(area, width, 1, 0);
  const mirrorOfNext = next.map((contour) => mirrorX(contour));
  return {
    corner: leftAndRight([
      ...corner,
      ...sideOverlap("right", [next]),
      ...more.each,
      ...more.corner,
    ]),
    next: leftAndRight([
      ...next,
      ...sideOverlap("left", [corner]),
      ...sideOverlap("right", [[middle]]),
      ...more.each,
    ]),
    middle: [
      middle,
      ...sideOverlap("left", [[middle], next]),
      ...sideOverlap("right", [[middle], mirrorOfNext]),
      ...more.each,
    ],
  };
}

// ----------------------------------------------------------- the shapes --

/** The 3 px line of the dialog panel at the edges of its cells: top, bottom, left, right. */
function panelEdges(): Contour[][] {
  const top = rectangle(CELL_LEFT - OVERLAP, CELL_TOP - LINE, CELL_RIGHT + OVERLAP, CELL_TOP);
  const left = rectangle(CELL_LEFT, CELL_BOTTOM - OVERLAP, CELL_LEFT + LINE, CELL_TOP + OVERLAP);
  return [[top], [mirrorY(top)], [left], [mirrorX(left)]];
}

/**
 * The outline of a segment control, in the order of its codes. A corner takes three cells: the
 * corner cell of the outline row, the side cell in the row of the chip, and the next cell of the
 * outline row. The side lines run 70 units into the row below.
 */
function segmentOutline(width: number): Contour[][] {
  const top = cornerLine(SEGMENT_RADIUS, SEGMENT_TOP_LINE + LINE, SEGMENT_TOP_LINE, true);
  const bottom = cornerLine(SEGMENT_RADIUS, SEGMENT_BOTTOM_LINE - LINE, SEGMENT_BOTTOM_LINE, false);
  const topRow = rowPieces(
    top,
    width,
    rectangle(0, SEGMENT_TOP_LINE, width, SEGMENT_TOP_LINE + LINE),
    LINE_ROW,
  );
  const bottomRow = rowPieces(
    bottom,
    width,
    rectangle(0, SEGMENT_BOTTOM_LINE - LINE, width, SEGMENT_BOTTOM_LINE),
    LINE_ROW,
  );
  // A piece that goes on in the row below has no overlap there: the side line is also the white
  // line beside a pink fill, which ends at its cell.
  return [
    ...topRow.corner,
    ...bottomRow.corner,
    topRow.middle,
    bottomRow.middle,
    ...leftAndRight([rectangle(CELL_LEFT, SYMBOL_BOTTOM, CELL_LEFT + LINE, SYMBOL_TOP)]),
    ...leftAndRight(cellPart(top, width, 0, -1)),
    ...leftAndRight(cellPart(bottom, width, 0, 1)),
    ...topRow.next,
    ...bottomRow.next,
  ];
}

/**
 * The top row and the bottom row of the chip of a chosen value, in the order of its codes. The
 * top row draws the chip on the color under it; the bottom row draws the color under the chip on
 * the chip.
 */
function chip(width: number): Contour[][] {
  const top = rowPieces(
    cornerFill(CHIP_RADIUS, CHIP_TOP),
    width,
    rectangle(0, SYMBOL_BOTTOM, width, CHIP_TOP),
    FILL_ROW,
  );
  const bottom = rowPieces(
    cornerOutside(CHIP_RADIUS, CHIP_BOTTOM),
    width,
    rectangle(0, SYMBOL_BOTTOM, width, CHIP_BOTTOM),
    OUTSIDE_ROW,
  );
  return [...top.next, ...bottom.next, top.middle, bottom.middle, ...top.corner, ...bottom.corner];
}

/** The top row, then the bottom row of an item box: corner cells, next cells, the middle. */
function itemBoxRows(
  width: number,
  rows: {
    top: Spot[];
    bottom: Spot[];
    topMiddle: Contour;
    bottomMiddle: Contour;
    topOverlap: RowOverlap;
    bottomOverlap: RowOverlap;
  },
): Contour[][] {
  const top = rowPieces(rows.top, width, rows.topMiddle, rows.topOverlap);
  const bottom = rowPieces(rows.bottom, width, rows.bottomMiddle, rows.bottomOverlap);
  return [...top.corner, ...top.next, top.middle, ...bottom.corner, ...bottom.next, bottom.middle];
}

/** The filled box of a chosen item, drawn as the chip is. */
function itemBoxFill(width: number): Contour[][] {
  return itemBoxRows(width, {
    top: cornerFill(CHIP_RADIUS, ITEM_BOX_EDGE),
    bottom: cornerOutside(CHIP_RADIUS, ITEM_BOX_EDGE),
    topMiddle: rectangle(0, SYMBOL_BOTTOM, width, ITEM_BOX_EDGE),
    bottomMiddle: rectangle(0, SYMBOL_BOTTOM, width, ITEM_BOX_EDGE),
    topOverlap: FILL_ROW,
    bottomOverlap: OUTSIDE_ROW,
  });
}

/**
 * The outline of an item that is not chosen: the line only, inside the edge of the box. Its side
 * lines in the rows between are the side lines of the segment outline.
 */
function itemBoxOutline(width: number): Contour[][] {
  return itemBoxRows(width, {
    top: cornerLine(CHIP_RADIUS, ITEM_BOX_EDGE, ITEM_BOX_EDGE - LINE, true),
    bottom: cornerLine(CHIP_RADIUS, ITEM_BOX_EDGE, ITEM_BOX_EDGE + LINE, false),
    topMiddle: rectangle(0, ITEM_BOX_EDGE - LINE, width, ITEM_BOX_EDGE),
    bottomMiddle: rectangle(0, ITEM_BOX_EDGE, width, ITEM_BOX_EDGE + LINE),
    topOverlap: LINE_ROW,
    bottomOverlap: LINE_ROW,
  });
}

/** The glyph of the terminal style at a code; the build stops when it has no outline there. */
function sourceOutline(terminal: SourceFont, cp: number): { box: Box; contours: Contour[] } {
  const { box, contours } = terminal.has(cp)
    ? terminal.flatOutline(cp)
    : { box: null, contours: [] };
  if (box === null) {
    throw new FontBuildError(
      `${terminal.label} has no outline at ${codeText(cp)}: the glyph sets of the keyboard focus need the characters "!" to "~", the mid dot U+00B7 and the arrows U+2190 to U+2193 of Google Sans Code Nerd Font Mono`,
    );
  }
  return { box, contours };
}

/** The baseline of a text of the size `scale` whose x-height is centered on the middle of the cell. */
function centeredBaseline(xHeight: number, scale: number): number {
  return Math.round(CELL_CENTER - (xHeight * scale) / 2);
}

/**
 * The outer edge of the side line of a key end in its cell. The key text has the size `scale` and
 * its x-height is centered on the middle of the cell. The side line sits where the space from it
 * to the ink of an "e" in the next cell is the space above the x-height, on a whole pixel.
 */
function keySide(terminal: SourceFont, width: number, scale: number): number {
  const { xHeight } = terminal.metrics();
  const baseline = centeredBaseline(xHeight, scale);
  const space = CELL_TOP - LINE - (baseline + xHeight * scale);
  const ink = width / 2 + (sourceOutline(terminal, LETTER_E).box.xMin - width / 2) * scale;
  return CELL_LEFT + Math.round((PITCH_X + ink - space - LINE - CELL_LEFT) / PIXEL) * PIXEL;
}

/**
 * The left end of a key outline, as high as the cell: the side line at x `side` with round
 * corners, open to the right, where it runs 1 px past its cell.
 */
function keyEndOpen(width: number, side: number): Contour {
  const r = KEY_RADIUS;
  const right = width + OVERLAP;
  return contourOf([
    on(right, CELL_TOP),
    on(side + r, CELL_TOP),
    ...curve(side + r, CELL_TOP - r, r, 90, 180),
    on(side, CELL_BOTTOM + r),
    ...curve(side + r, CELL_BOTTOM + r, r, 180, 270),
    on(right, CELL_BOTTOM),
    on(right, CELL_BOTTOM + LINE),
    on(side + r, CELL_BOTTOM + LINE),
    ...curve(side + r, CELL_BOTTOM + r, r - LINE, 270, 180),
    on(side + LINE, CELL_TOP - r),
    ...curve(side + r, CELL_TOP - r, r - LINE, 180, 90),
    on(right, CELL_TOP - LINE),
  ]);
}

/** The mid dot of the terminal style at the size `scale`, its middle on the middle of the cell. */
function midDot(terminal: SourceFont, width: number, scale: number): Contour[] {
  const { box, contours } = sourceOutline(terminal, SOURCE_MID_DOT);
  const cy = (box.yMin + box.yMax) / 2;
  return contours.map((contour) =>
    contour.map((p) => ({
      x: Math.round(width / 2 + (p.x - width / 2) * scale),
      y: Math.round(CELL_CENTER + (p.y - cy) * scale),
      on: p.on,
    })),
  );
}

/** One glyph for each code of each set: the code at `index` gets the contours at `index`. */
function glyphsOf(sets: [readonly number[], Contour[][]][], width: number): Glyph[] {
  return sets.flatMap(([codes, shapes]) =>
    codes.map((cp, index) => ({ cp, contours: shapes[index] ?? [], advance: width })),
  );
}

/**
 * The glyphs of the shape sets, at the codes of `UI_SHAPE_SETS`. The key ends and the mid dot
 * follow the terminal style: the key text and the hint text have the size x-height / cap height
 * (0.733), so the build reads the letter "e" and the mid dot of the Mono file and stops with a
 * message when one is absent. Each other shape depends on the width of the cell only.
 */
export function uiShapeGlyphs(terminal: SourceFont): Glyph[] {
  const { width } = cellOf(terminal);
  const { capHeight, xHeight } = terminal.metrics();
  const textScale = xHeight / capHeight;
  const keyEnds = leftAndRight([keyEndOpen(width, keySide(terminal, width, textScale))]);
  const dot = midDot(terminal, width, textScale);
  return glyphsOf(
    [
      [UI_SHAPE_SETS["runic-key-ends"], keyEnds],
      [UI_SHAPE_SETS["runic-panel-edges"], panelEdges()],
      [UI_SHAPE_SETS["canadian-segment-outline"], segmentOutline(width)],
      [UI_SHAPE_SETS["canadian-chip"], chip(width)],
      [UI_SHAPE_SETS["canadian-option-box-selected"], itemBoxFill(width)],
      [UI_SHAPE_SETS["canadian-option-box-outline"], itemBoxOutline(width)],
      [UI_SHAPE_SETS["p16-mid-dot"], [dot]],
      [UI_SHAPE_SETS["canadian-low-key-ends"], keyEnds.map((end) => lowered(end, SHIFT))],
      [UI_SHAPE_SETS["canadian-low-mid-dot"], [lowered(dot, SHIFT)]],
    ],
    width,
  );
}

// ---------------------------------------------------------- the letters --

/** The terminal style and its measures that the letter sets read. */
type LetterFrame = { terminal: SourceFont; width: number; capHeight: number };

/**
 * A character of the terminal style at the size `scale`, round the middle of the cell across,
 * with its baseline on y `baseline`.
 */
function letter(frame: LetterFrame, cp: number, scale: number, baseline: number): Contour[] {
  const { terminal, width } = frame;
  return sourceOutline(terminal, cp).contours.map((contour) =>
    contour.map((p) => ({
      x: Math.round(width / 2 + (p.x - width / 2) * scale),
      y: Math.round(baseline + p.y * scale),
      on: p.on,
    })),
  );
}

/**
 * The top line and the bottom line of a key outline in the cell of a key letter: 3 px at the
 * edges of the cell, 1 px past it on each side.
 */
function keyLines(width: number): Contour[] {
  return [
    rectangle(-OVERLAP, CELL_TOP - LINE, width + OVERLAP, CELL_TOP),
    rectangle(-OVERLAP, CELL_BOTTOM, width + OVERLAP, CELL_BOTTOM + LINE),
  ];
}

/** The small capitals of a label at the size `scale`, the top of a capital on y `top`. */
function labels(frame: LetterFrame, scale: number, top: number): Contour[][] {
  const baseline = top - frame.capHeight * scale;
  return [...LABEL_CHARACTERS].map((character) =>
    letter(frame, character.codePointAt(0) ?? 0, scale, baseline),
  );
}

/** The point between two points. */
function between(a: Spot, b: Spot): Spot {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

/**
 * A contour of the terminal style as straight pieces, in its own direction: each curve becomes
 * 12 pieces. It starts at the first point on the curve, and its last point repeats the first.
 */
function straightened(contour: Contour): Spot[] {
  const count = contour.length;
  if (count === 0) {
    return [];
  }
  const at = (index: number): Point => contour[index % count] ?? on(0, 0);
  const firstOn = contour.findIndex((p) => p.on);
  const start = Math.max(firstOn, 0);
  // With no point on the curve, the contour starts between its first two control points.
  let current: Spot = firstOn === -1 ? between(at(0), at(1)) : { x: at(start).x, y: at(start).y };
  const spots = [current];
  let step = 1;
  while (step <= count) {
    const p = at(start + step);
    if (p.on) {
      current = { x: p.x, y: p.y };
      spots.push(current);
      step += 1;
    } else {
      const next = at(start + step + 1);
      const end: Spot = next.on ? { x: next.x, y: next.y } : between(p, next);
      for (let piece = 1; piece <= 12; piece += 1) {
        const u = piece / 12;
        spots.push({
          x: (1 - u) * (1 - u) * current.x + 2 * (1 - u) * u * p.x + u * u * end.x,
          y: (1 - u) * (1 - u) * current.y + 2 * (1 - u) * u * p.y + u * u * end.y,
        });
      }
      current = end;
      step += next.on ? 2 : 1;
    }
  }
  return spots;
}

/**
 * The cells of one 1.5x title: those of its top row, then those of its bottom row. At 1.5 times
 * the text size a cell holds parts of two letters, so the whole title is drawn one time, with
 * its capitals centered on the seam of the two rows, and cut into cells. Each cell runs 1 px past
 * its edges, so no seam opens. The cut keeps the direction of each contour: a counter of a letter
 * (the hole of "o") stays open.
 */
function titleCells(frame: LetterFrame, title: string): Contour[][] {
  const { terminal, width, capHeight } = frame;
  // In the frame of the bottom row.
  const baseline = CELL_TOP - (capHeight * TITLE_SCALE) / 2;
  const outlines = [...title].flatMap((character, index) => {
    const left = CELL_LEFT + index * TITLE_SCALE * PITCH_X;
    return sourceOutline(terminal, character.codePointAt(0) ?? 0).contours.map((contour) =>
      straightened(contour).map((p) => ({
        x: left + p.x * TITLE_SCALE * (PITCH_X / width),
        y: baseline + p.y * TITLE_SCALE,
      })),
    );
  });
  const rows = [
    { up: PITCH_Y, yMin: CELL_TOP, yMax: CELL_TOP + PITCH_Y },
    { up: 0, yMin: CELL_BOTTOM, yMax: CELL_TOP },
  ];
  return rows.flatMap((row) =>
    run(0, titleColumns(title)).map((column) => {
      const box = {
        xMin: CELL_LEFT + column * PITCH_X - OVERLAP,
        yMin: row.yMin - OVERLAP,
        xMax: CELL_RIGHT + column * PITCH_X + OVERLAP,
        yMax: row.yMax + OVERLAP,
      };
      return outlines
        .map((outline) => clip(outline, box))
        .filter((part) => part.length >= 3)
        .map((part) =>
          part.map((p) => on(Math.round(p.x - column * PITCH_X), Math.round(p.y - row.up))),
        );
    }),
  );
}

/**
 * The glyphs of the letter sets, at the codes of `UI_LETTER_SETS`. Each is cut from the letters of
 * the terminal style, so it follows the weight that the person chose. The key letters, the hint
 * words and the labels have the size x-height / cap height (0.733). The build stops with a
 * message when the Mono file has no outline at a character that a set reads.
 */
export function uiLetterGlyphs(terminal: SourceFont): Glyph[] {
  const { width } = cellOf(terminal);
  const { capHeight, xHeight } = terminal.metrics();
  const frame = { terminal, width, capHeight };
  const scale = xHeight / capHeight;
  const baseline = centeredBaseline(xHeight, scale);
  const lines = keyLines(width);
  const hint = (cp: number): Contour[] => letter(frame, cp, scale, baseline);
  const key = (cp: number): Contour[] => [...hint(cp), ...lines];
  const low = (contours: Contour[]): Contour[] => lowered(contours, SHIFT);
  return glyphsOf(
    [
      [UI_LETTER_SETS["canadian-titles-1.5x"], TITLES.flatMap((title) => titleCells(frame, title))],
      [
        UI_LETTER_SETS["canadian-raised-description"],
        ASCII.map((cp) => letter(frame, cp, 1, SHIFT)),
      ],
      [UI_LETTER_SETS["canadian-low-key-letters"], ASCII.map((cp) => low(key(cp)))],
      [UI_LETTER_SETS["canadian-low-small-hint-text"], ASCII.map((cp) => low(hint(cp)))],
      [UI_LETTER_SETS["canadian-low-labels"], labels(frame, scale, LABEL_TOP - SHIFT)],
      [UI_LETTER_SETS["canadian-low-arrow-key-letters"], ARROWS.map((cp) => low(key(cp)))],
      [UI_LETTER_SETS["cyrillic-labels"], labels(frame, scale, LABEL_TOP)],
      [UI_LETTER_SETS["glagolitic-key-letters"], ASCII.map((cp) => key(cp))],
      [UI_LETTER_SETS["coptic-arrow-key-letters"], ARROWS.map((cp) => key(cp))],
      [UI_LETTER_SETS["p16-small-hint-text"], ASCII.map((cp) => hint(cp))],
    ],
    width,
  );
}
