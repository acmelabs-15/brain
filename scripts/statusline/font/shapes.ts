// The shapes that the statusline font draws itself (SPEC-010 R10.3): the dividers, the progress bar
// pieces and the steps of the progress icon. The geometry is the geometry of build-font.py of
// today (~/.claude/statusline-font/build-font.py), point for point, with one change: the progress
// bar sits on the middle of a capital letter, the center line of the text and the icons (DEC-154).
// The rounding follows the Python build: Python's round() for the points it rounds, and the
// rounding and the contour rules of the fontTools pen TTGlyphPen for each stored point.

import type { Contour, Glyph, Point, SourceFont } from "./tables";

/** The cell of the terminal font in font units: its width, top (ascent), bottom (descent), and the cap height. */
export type Cell = { width: number; top: number; bottom: number; capHeight: number };

/** The capital F: its advance is the width of one cell. */
const CAPITAL_F = 0x46;

/** The cell of the terminal style: the advance of the capital F, the line and the cap height. */
export function cellOf(terminal: SourceFont): Cell {
  const metrics = terminal.metrics();
  return {
    width: terminal.advanceOf(CAPITAL_F),
    top: metrics.ascent,
    bottom: metrics.descent,
    capHeight: metrics.capHeight,
  };
}

/** The codes of the dividers: U+E0D6 closes the segment on the left, U+E0D7 opens the next one. */
export const DIVIDER_CODE = 0xe0_d6;
/** The four progress bar pieces: a left end, a middle, a right end, and a piece with both ends. */
export const PROGRESS_BAR_CODE = 0x16_d8;
/** The progress icon steps: fill steps 1 to 20 after U+16A0, track steps 0 to 19 from U+16C0. */
export const PROGRESS_ICON_FILL_CODE = 0x16_a0;
export const PROGRESS_ICON_TRACK_CODE = 0x16_c0;
export const PROGRESS_ICON_STEPS = 20;

// The arguments of the installed font: the divider fill ends at x 900 with a corner radius of 600.
const DIVIDER_END = 900;
const DIVIDER_RADIUS = 600;
// The progress bar: as thick as the heavy box line; a round end stops 260 units from its cell
// edge; an open side runs 200 units past its cell edge, so the pieces of one bar overlap.
const BAR_HALF_THICKNESS = 290;
const BAR_INSET = 260;
const BAR_OVERLAP = 200;
// The progress icon: the line thickness, the gap between the two parts, and how far it runs past
// the baseline and past the top of a capital letter (overshoot).
const ICON_STROKE = 290;
const ICON_GAP = 150;
const ICON_OVERSHOOT = 64;

/** Python's round(): a half goes to the even number. build-font.py rounds the arc points so. */
function pyRound(x: number): number {
  const floor = Math.floor(x);
  const rest = x - floor;
  if (rest !== 0.5) {
    return rest < 0.5 ? floor : floor + 1;
  }
  return floor % 2 === 0 ? floor : floor + 1;
}

/** fontTools' otRound(): a half goes up. TTGlyphPen rounds each stored point so. */
function otRound(x: number): number {
  return Math.floor(x + 0.5);
}

// CPython computes math.radians(x) as x * (pi / 180), and math.degrees(x) as x * (180 / pi).
const RADIANS = Math.PI / 180;
const DEGREES = 180 / Math.PI;

/** A pen with the calls of a fontTools pen and the contour rules of TTGlyphPen. */
type Pen = {
  moveTo: (x: number, y: number) => void;
  lineTo: (x: number, y: number) => void;
  qCurveTo: (cx: number, cy: number, x: number, y: number) => void;
  closePath: () => void;
  contours: () => Contour[];
};

function pen(): Pen {
  const contours: Contour[] = [];
  let current: Point[] = [];
  return {
    moveTo(x, y) {
      current = [{ x, y, on: true }];
    },
    lineTo(x, y) {
      current.push({ x, y, on: true });
    },
    qCurveTo(cx, cy, x, y) {
      current.push({ x: cx, y: cy, on: false }, { x, y, on: true });
    },
    closePath() {
      const [first] = current;
      const last = current.at(-1);
      // TTGlyphPen drops a path of one point, and a last point that repeats the first.
      if (first && last && current.length > 1) {
        if (first.x === last.x && first.y === last.y) {
          current.pop();
        }
        contours.push(current);
      }
      current = [];
    },
    contours: () =>
      contours.map((contour) =>
        contour.map((p) => ({ x: otRound(p.x), y: otRound(p.y), on: p.on })),
      ),
  };
}

/** A circle arc from angle a0 to a1 (degrees), as quadratic curves: arc() of build-font.py. */
function arc(p: Pen, cx: number, cy: number, r: number, a0: number, a1: number, steps = 3): void {
  for (let i = 0; i < steps; i += 1) {
    const t0 = (a0 + ((a1 - a0) * i) / steps) * RADIANS;
    const t1 = (a0 + ((a1 - a0) * (i + 1)) / steps) * RADIANS;
    const mid = (t0 + t1) / 2;
    const k = r / Math.cos((t1 - t0) / 2);
    p.qCurveTo(
      pyRound(cx + k * Math.cos(mid)),
      pyRound(cy + k * Math.sin(mid)),
      pyRound(cx + r * Math.cos(t1)),
      pyRound(cy + r * Math.sin(t1)),
    );
  }
}

// ------------------------------------------------------------- dividers --

/**
 * The fill of a divider from `reach` units left of the cell edge to x `end`, with round corners on
 * the right.
 */
function closeSegment(cell: Cell, end: number, r: number, reach: number): Contour[] {
  const p = pen();
  p.moveTo(-reach, cell.top);
  p.lineTo(end - r, cell.top);
  arc(p, end - r, cell.top - r, r, 90, 0);
  p.lineTo(end, cell.bottom + r);
  arc(p, end - r, cell.bottom + r, r, 0, -90);
  p.lineTo(-reach, cell.bottom);
  p.closePath();
  // The speck: too small to see, it only extends the bounding box to the cell edge.
  const mid = Math.floor((cell.top + cell.bottom) / 2);
  p.moveTo(cell.width - 2, mid + 1);
  p.lineTo(cell.width, mid + 1);
  p.lineTo(cell.width, mid - 1);
  p.lineTo(cell.width - 2, mid - 1);
  p.closePath();
  return p.contours();
}

/**
 * The mirror image of a contour in the cell. A mirror turns the contour around, so the points are
 * turned back, with the first point kept first, as the fontTools pen ReverseContourPen does.
 */
function mirror(contour: Contour, width: number): Contour {
  const [first, ...rest] = contour.map((p) => ({ ...p, x: width - p.x }));
  return first ? [first, ...rest.toReversed()] : [];
}

/**
 * The two divider glyphs: U+E0D6 closes a segment, U+E0D7 is its mirror image and opens one. With
 * a `reach`, each fill goes that many units past its outer cell edge: U+E0D6 to the left, U+E0D7 to
 * the right. The full font needs it for Apple Terminal (RES-296); the statusline font has none.
 */
export function dividerGlyphs(cell: Cell, reach = 0): Glyph[] {
  const close = closeSegment(cell, DIVIDER_END, DIVIDER_RADIUS, reach);
  return [
    { cp: DIVIDER_CODE, contours: close, advance: cell.width },
    {
      cp: DIVIDER_CODE + 1,
      contours: close.map((c) => mirror(c, cell.width)),
      advance: cell.width,
    },
  ];
}

// --------------------------------------------------------- progress bar --

function barPiece(cell: Cell, roundLeft: boolean, roundRight: boolean): Contour[] {
  const mid = cell.capHeight / 2;
  const r = BAR_HALF_THICKNESS;
  const y0 = mid - r;
  const y1 = mid + r;
  const x0 = roundLeft ? BAR_INSET + r : -BAR_OVERLAP;
  const x1 = roundRight ? cell.width - BAR_INSET - r : cell.width + BAR_OVERLAP;
  const p = pen();
  p.moveTo(pyRound(x0), y1);
  p.lineTo(pyRound(x1), y1);
  if (roundRight) {
    arc(p, x1, mid, r, 90, -90, 6);
  } else {
    p.lineTo(pyRound(x1), y0);
  }
  p.lineTo(pyRound(x0), y0);
  if (roundLeft) {
    arc(p, x0, mid, r, 270, 90, 6);
  }
  p.closePath();
  return p.contours();
}

/**
 * The four progress bar pieces, one for each cell: a left end, a middle, a right end, and a piece
 * with both ends. The bar is centered on the middle of a capital letter (DEC-154).
 */
export function progressBarGlyphs(cell: Cell): Glyph[] {
  const ends: [boolean, boolean][] = [
    [true, false],
    [false, false],
    [false, true],
    [true, true],
  ];
  return ends.map(([left, right], i) => ({
    cp: PROGRESS_BAR_CODE + i,
    contours: barPiece(cell, left, right),
    advance: cell.width,
  }));
}

// -------------------------------------------------------- progress icon --

type Circle = { cx: number; cy: number; ro: number };

/** A part of the progress icon with round ends, from t0 to t1 (degrees, clockwise from the top). */
function iconArc({ cx, cy, ro }: Circle, t0: number, t1: number): Contour[] {
  const ri = ro - ICON_STROKE;
  const rc = ro - ICON_STROKE / 2;
  const cap = ICON_STROKE / 2;
  // The same angles, counterclockwise from the x axis.
  const f0 = 90 - t0;
  const f1 = 90 - t1;
  const x = (r: number, f: number) => cx + r * Math.cos(f * RADIANS);
  const y = (r: number, f: number) => cy + r * Math.sin(f * RADIANS);
  const n = Math.max(2, Math.ceil((t1 - t0) / 30));
  const p = pen();
  p.moveTo(pyRound(x(ro, f0)), pyRound(y(ro, f0)));
  // The outer edge, the round end at the tip, the inner edge back, the round end at the start.
  arc(p, cx, cy, ro, f0, f1, n);
  arc(p, x(rc, f1), y(rc, f1), cap, f1, f1 - 180);
  arc(p, cx, cy, ri, f1, f0, n);
  arc(p, x(rc, f0), y(rc, f0), cap, f0 + 180, f0);
  p.closePath();
  return p.contours();
}

/** The whole progress icon: an outer and an inner circle. */
function iconWhole({ cx, cy, ro }: Circle): Contour[] {
  const ri = ro - ICON_STROKE;
  const p = pen();
  p.moveTo(pyRound(cx), pyRound(cy + ro));
  arc(p, cx, cy, ro, 90, -270, 12);
  p.closePath();
  p.moveTo(pyRound(cx), pyRound(cy + ri));
  arc(p, cx, cy, ri, 90, 450, 12);
  p.closePath();
  return p.contours();
}

/**
 * The steps of the progress icon, in two colors, so two glyphs in two cells: the fill (fill code
 * + step, step 1 to 20) in the first cell, and the track that is left (track code + step, step 0
 * to 19) drawn one cell to the left of its own cell. The fill starts at the top and goes
 * clockwise. Step 0 is a whole track, step 20 a whole fill.
 */
export function progressIconGlyphs(cell: Cell): Glyph[] {
  const cy = cell.capHeight / 2;
  const ro = cell.capHeight / 2 + ICON_OVERSHOOT;
  const own: Circle = { cx: cell.width / 2, cy, ro };
  const left: Circle = { cx: cell.width / 2 - cell.width, cy, ro };
  // The angle between the centers of two round ends that face each other.
  const sep = ((ICON_STROKE + ICON_GAP) / (ro - ICON_STROKE / 2)) * DEGREES;
  const sweep = 360 - 2 * sep;
  const glyphs: Glyph[] = [];
  for (let k = 0; k <= PROGRESS_ICON_STEPS; k += 1) {
    const f = (sweep * k) / PROGRESS_ICON_STEPS;
    if (k > 0) {
      glyphs.push({
        cp: PROGRESS_ICON_FILL_CODE + k,
        contours: k === PROGRESS_ICON_STEPS ? iconWhole(own) : iconArc(own, sep / 2, sep / 2 + f),
        advance: cell.width,
      });
    }
    if (k < PROGRESS_ICON_STEPS) {
      glyphs.push({
        cp: PROGRESS_ICON_TRACK_CODE + k,
        contours: k === 0 ? iconWhole(left) : iconArc(left, sep / 2 + f + sep, 360 - sep / 2),
        advance: cell.width,
      });
    }
  }
  return glyphs;
}

/** Each shape that the statusline font draws itself (R10.3), in the order of the build. */
export function statuslineShapes(cell: Cell): Glyph[] {
  return [...dividerGlyphs(cell), ...progressBarGlyphs(cell), ...progressIconGlyphs(cell)];
}
