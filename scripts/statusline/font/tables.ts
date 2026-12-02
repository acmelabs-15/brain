// The tables of a TrueType font file, read and written with no library (SPEC-010 R10.1, RES-274
// option b). The reader reads what the font build needs from Google Sans Code Nerd Font. The
// writer writes the ten tables OS/2, cmap (formats 4 and 12), glyf, head, hhea, hmtx, loca, maxp,
// name and post, each on a 4-byte boundary, with the table directory sorted by tag.
// Base: the proof build-all.ts of RES-291, which reuses the reader and writer of RES-274.
// The bit fields of the format are read with arithmetic: the lint preset forbids bit operators.

export type Point = { x: number; y: number; on: boolean };
export type Contour = Point[];

/** One glyph of a font that the writer writes. `cp` is null only for glyph 0, `.notdef`. */
export type Glyph = { cp: number | null; contours: Contour[]; advance: number };

export type Box = { xMin: number; yMin: number; xMax: number; yMax: number };

/** The metrics that the build copies from the terminal font into the statusline font. */
export type FontMetrics = {
  unitsPerEm: number;
  ascent: number;
  descent: number;
  lineGap: number;
  capHeight: number;
  xHeight: number;
  underlinePosition: number;
  underlineThickness: number;
};

/**
 * The fields of the OS/2 table beside the metrics. The full font `Brain Mono` copies them from its
 * source, so that it keeps the line of that font (R10.5); the statusline font `Brain` has fixed
 * values (`statuslineOs2`).
 */
export type Os2Fields = {
  weightClass: number;
  widthClass: number;
  /** The 10 bytes of the PANOSE classification. */
  panose: number[];
  /** The numbers of the Unicode range bits that are set, 0 to 127. */
  unicodeRanges: number[];
  fsSelection: number;
  typoAscender: number;
  typoDescender: number;
  typoLineGap: number;
  winAscent: number;
  winDescent: number;
  /** The two 32-bit words of the code page ranges. */
  codePageRanges: number[];
};

/** An error that stops the font build, with a message for the person. */
export class FontBuildError extends Error {
  override name = "FontBuildError";
}

/** A code as the Unicode notation writes it: U+E0D6, U+10EC7D. */
export function codeText(cp: number): string {
  return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
}

const TRUETYPE = 0x00_01_00_00;
const WORD = 2 ** 32;
const SHORT = 2 ** 16;
const ON_CURVE = 1;
const X_SHORT = 2;
const Y_SHORT = 4;
const REPEAT = 8;
const X_SAME_OR_POSITIVE = 16;
const Y_SAME_OR_POSITIVE = 32;

/** True when the flag has the bit (a power of two) set. */
function hasBit(flag: number, bit: number): boolean {
  return Math.floor(flag / bit) % 2 === 1;
}

/** The bounding box of all points, off-curve points too, as fontTools computes it. */
export function boxOf(contours: Contour[]): Box | null {
  let box: Box | null = null;
  for (const contour of contours) {
    for (const { x, y } of contour) {
      box = box
        ? {
            xMin: Math.min(box.xMin, x),
            yMin: Math.min(box.yMin, y),
            xMax: Math.max(box.xMax, x),
            yMax: Math.max(box.yMax, y),
          }
        : { xMin: x, yMin: y, xMax: x, yMax: y };
    }
  }
  return box;
}

// ---------------------------------------------------------------- reader --

/** The outline of a glyph of a source font: its stored bounding box and its contours. */
export type SourceOutline = { box: Box | null; contours: Contour[] };

/** A TrueType font file that the build reads: the terminal font or the Nerd Font of the icons. */
export type SourceFont = {
  /** The name of the file in each message, such as its file name. */
  label: string;
  metrics: () => FontMetrics;
  /** True when the font has a glyph for the code. */
  has: (cp: number) => boolean;
  /** The advance width of the glyph of a code. */
  advanceOf: (cp: number) => number;
  /**
   * The outline of the glyph of a code: its stored bounding box and its contours. A glyph with no
   * outline has the box null and no contour. A composite glyph stops the build: the build reads
   * simple glyphs only (SPEC-010 R10.2).
   */
  outline: (cp: number) => SourceOutline;
  /**
   * The outline of the glyph of a code, with each component of a composite glyph turned into simple
   * contours. The box is the box of the points. The full font reads its letters so (R10.5).
   */
  flatOutline: (cp: number) => SourceOutline;
  /** Each code that has a glyph, in order. */
  codes: () => number[];
  /** The fields of the OS/2 table that `writeFont` takes. */
  os2: () => Os2Fields;
  /** A name record of the Windows platform (3, 1, English), or null. */
  nameRecord: (id: number) => string | null;
};

type Reader = { view: DataView; label: string; table: (tag: string) => number };

function lookupFormat12(v: DataView, sub: number, cp: number): number {
  let lo = 0;
  let hi = v.getUint32(sub + 12) - 1;
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2);
    const group = sub + 16 + mid * 12;
    const start = v.getUint32(group);
    if (cp < start) {
      hi = mid - 1;
    } else if (cp > v.getUint32(group + 4)) {
      lo = mid + 1;
    } else {
      return v.getUint32(group + 8) + (cp - start);
    }
  }
  return 0;
}

/** The glyph index of a code in the segment at byte index `i` of a format 4 subtable. */
function format4SegmentGlyph(v: DataView, sub: number, i: number, cp: number): number {
  const segX2 = v.getUint16(sub + 6);
  const starts = sub + 14 + segX2 + 2;
  const deltas = starts + segX2;
  const rangeOffsets = deltas + segX2;
  const rangeOffset = v.getUint16(rangeOffsets + i);
  if (rangeOffset === 0) {
    return (cp + v.getUint16(deltas + i)) % SHORT;
  }
  const gid = v.getUint16(rangeOffsets + i + rangeOffset + (cp - v.getUint16(starts + i)) * 2);
  return gid === 0 ? 0 : (gid + v.getUint16(deltas + i)) % SHORT;
}

function lookupFormat4(v: DataView, sub: number, cp: number): number {
  const segX2 = v.getUint16(sub + 6);
  const ends = sub + 14;
  const starts = ends + segX2 + 2;
  for (let i = 0; i < segX2; i += 2) {
    if (cp <= v.getUint16(ends + i)) {
      return cp < v.getUint16(starts + i) ? 0 : format4SegmentGlyph(v, sub, i, cp);
    }
  }
  return 0;
}

/** The places of the cmap subtables of format 4 and 12; 0 for a format that the font lacks. */
function cmapSubtables(r: Reader): { format4: number; format12: number } {
  const v = r.view;
  const cmap = r.table("cmap");
  let format4 = 0;
  let format12 = 0;
  for (let i = 0; i < v.getUint16(cmap + 2); i += 1) {
    const sub = cmap + v.getUint32(cmap + 4 + i * 8 + 4);
    const format = v.getUint16(sub);
    if (format === 12) {
      format12 = sub;
    } else if (format === 4) {
      format4 = sub;
    }
  }
  return { format4, format12 };
}

/** The last code of Unicode, U+10FFFF. */
const LAST_CODE = 0x10_ff_ff;

/** The codes of the groups of a format 12 subtable. A group past U+10FFFF stops the build. */
function format12Codes(r: Reader, sub: number): number[] {
  const v = r.view;
  const codes: number[] = [];
  for (let i = 0; i < v.getUint32(sub + 12); i += 1) {
    const group = sub + 16 + i * 12;
    const startCode = v.getUint32(group);
    const endCode = v.getUint32(group + 4);
    const startGlyph = v.getUint32(group + 8);
    // A damaged or hostile group must not start a loop of billions of codes.
    if (
      endCode < startCode ||
      endCode > LAST_CODE ||
      codes.length + endCode - startCode > LAST_CODE
    ) {
      throw new FontBuildError(`${r.label} has a cmap group of codes past U+10FFFF`);
    }
    for (let cp = startCode; cp <= endCode; cp += 1) {
      // A group that starts at glyph 0 maps its first code to no glyph.
      if (startGlyph !== 0 || cp !== startCode) {
        codes.push(cp);
      }
    }
  }
  return codes;
}

/**
 * The codes of a format 4 subtable. A code belongs to the first segment that ends at or after it,
 * as in `lookupFormat4`, so each code is looked at one time.
 */
function format4Codes(v: DataView, sub: number): number[] {
  const segX2 = v.getUint16(sub + 6);
  const ends = sub + 14;
  const starts = ends + segX2 + 2;
  const codes: number[] = [];
  let next = 0;
  for (let i = 0; i < segX2; i += 2) {
    const end = v.getUint16(ends + i);
    for (let cp = Math.max(next, v.getUint16(starts + i)); cp <= end; cp += 1) {
      if (cp !== 0xff_ff && format4SegmentGlyph(v, sub, i, cp) !== 0) {
        codes.push(cp);
      }
    }
    next = Math.max(next, end + 1);
  }
  return codes;
}

/** Each code that has a glyph, in order and one time: from format 12, else from format 4. */
function readCodes(r: Reader): number[] {
  const { format4, format12 } = cmapSubtables(r);
  let codes: number[] = [];
  if (format12) {
    codes = format12Codes(r, format12);
  } else if (format4) {
    codes = format4Codes(r.view, format4);
  }
  return [...new Set(codes)].toSorted((a, b) => a - b);
}

/** The glyph index of a code: 0 when the font has no glyph for it. */
function glyphIndex(r: Reader, cp: number): number {
  const v = r.view;
  const { format4, format12 } = cmapSubtables(r);
  if (format12) {
    return lookupFormat12(v, format12, cp);
  }
  if (format4 && cp < SHORT) {
    return lookupFormat4(v, format4, cp);
  }
  return 0;
}

function requireGlyph(r: Reader, cp: number): number {
  const gid = glyphIndex(r, cp);
  if (gid === 0) {
    throw new FontBuildError(`${r.label} has no glyph at ${codeText(cp)}`);
  }
  return gid;
}

function readMetrics(r: Reader): FontMetrics {
  const v = r.view;
  const head = r.table("head");
  const hhea = r.table("hhea");
  const os2 = r.table("OS/2");
  const post = r.table("post");
  if (v.getUint16(os2) < 2) {
    throw new FontBuildError(`${r.label} has an OS/2 table older than version 2: no cap height`);
  }
  return {
    unitsPerEm: v.getUint16(head + 18),
    ascent: v.getInt16(hhea + 4),
    descent: v.getInt16(hhea + 6),
    lineGap: v.getInt16(hhea + 8),
    capHeight: v.getInt16(os2 + 88),
    xHeight: v.getInt16(os2 + 86),
    underlinePosition: v.getInt16(post + 8),
    underlineThickness: v.getInt16(post + 10),
  };
}

function readFlags(
  v: DataView,
  from: number,
  pointCount: number,
): { flags: number[]; next: number } {
  const flags: number[] = [];
  let p = from;
  while (flags.length < pointCount) {
    const flag = v.getUint8(p);
    p += 1;
    flags.push(flag);
    if (hasBit(flag, REPEAT)) {
      for (let repeat = v.getUint8(p); repeat > 0; repeat -= 1) {
        flags.push(flag);
      }
      p += 1;
    }
  }
  return { flags, next: p };
}

/** The x or the y values of the points, from their deltas. */
function readCoordinates(
  v: DataView,
  from: number,
  flags: number[],
  short: number,
  sameOrPositive: number,
): { values: number[]; next: number } {
  const values: number[] = [];
  let value = 0;
  let p = from;
  for (const flag of flags) {
    if (hasBit(flag, short)) {
      const delta = v.getUint8(p);
      p += 1;
      value += hasBit(flag, sameOrPositive) ? delta : -delta;
    } else if (!hasBit(flag, sameOrPositive)) {
      value += v.getInt16(p);
      p += 2;
    }
    values.push(value);
  }
  return { values, next: p };
}

function readContours(v: DataView, from: number, contourCount: number): Contour[] {
  const ends: number[] = [];
  for (let i = 0; i < contourCount; i += 1) {
    ends.push(v.getUint16(from + i * 2));
  }
  const pointCount = (ends.at(-1) ?? -1) + 1;
  const instructionsAt = from + contourCount * 2;
  const { flags, next } = readFlags(
    v,
    instructionsAt + 2 + v.getUint16(instructionsAt),
    pointCount,
  );
  const xs = readCoordinates(v, next, flags, X_SHORT, X_SAME_OR_POSITIVE);
  const ys = readCoordinates(v, xs.next, flags, Y_SHORT, Y_SAME_OR_POSITIVE);
  const contours: Contour[] = [];
  let first = 0;
  for (const end of ends) {
    const contour: Contour = [];
    for (let i = first; i <= end; i += 1) {
      contour.push({
        x: xs.values[i] ?? 0,
        y: ys.values[i] ?? 0,
        on: hasBit(flags[i] ?? 0, ON_CURVE),
      });
    }
    contours.push(contour);
    first = end + 1;
  }
  return contours;
}

/** The place of the record of a glyph in the glyf table, or null for a glyph with no outline. */
function glyphRecord(r: Reader, gid: number): number | null {
  const v = r.view;
  const loca = r.table("loca");
  const glyf = r.table("glyf");
  const longOffsets = v.getInt16(r.table("head") + 50) === 1;
  const at = (i: number) =>
    longOffsets ? v.getUint32(loca + i * 4) : v.getUint16(loca + i * 2) * 2;
  const start = glyf + at(gid);
  return glyf + at(gid + 1) === start ? null : start;
}

function readOutline(r: Reader, cp: number): SourceOutline {
  const start = glyphRecord(r, requireGlyph(r, cp));
  if (start === null) {
    return { box: null, contours: [] };
  }
  const v = r.view;
  const contourCount = v.getInt16(start);
  if (contourCount < 0) {
    throw new FontBuildError(
      `the glyph at ${codeText(cp)} of ${r.label} is a composite glyph; the build reads simple glyphs only`,
    );
  }
  const box = {
    xMin: v.getInt16(start + 2),
    yMin: v.getInt16(start + 4),
    xMax: v.getInt16(start + 6),
    yMax: v.getInt16(start + 8),
  };
  return { box, contours: readContours(v, start + 10, contourCount) };
}

// The flags of a component of a composite glyph.
const ARGS_ARE_WORDS = 1;
const ARGS_ARE_XY_VALUES = 2;
const HAS_SCALE = 8;
const MORE_COMPONENTS = 32;
const HAS_X_AND_Y_SCALE = 64;
const HAS_TWO_BY_TWO = 128;
const SCALED_COMPONENT_OFFSET = 2048;
const UNSCALED_COMPONENT_OFFSET = 4096;
/** A composite glyph deeper than this stops the build: a loop of components has no end. */
const MAX_COMPOSITE_DEPTH = 16;
/**
 * The most components and points that one glyph can expand to. A chain of glyphs that each use the
 * next glyph several times grows by a power of the depth; these limits stop such a font early.
 */
const MAX_COMPOSITE_COMPONENTS = 1024;
const MAX_GLYPH_POINTS = 65_536;
const F2DOT14 = 2 ** 14;

/** The transform of a component: x' = x·xx + y·yx + dx, y' = x·xy + y·yy + dy, as fontTools reads it. */
type Transform = { xx: number; xy: number; yx: number; yy: number; dx: number; dy: number };

/** Reads one component of a composite glyph at `p`: its glyph, its transform and the next place. */
function readComponent(
  r: Reader,
  p: number,
  cp: number,
): { flags: number; gid: number; transform: Transform; next: number } {
  const v = r.view;
  const flags = v.getUint16(p);
  const gid = v.getUint16(p + 2);
  let at = p + 4;
  if (!hasBit(flags, ARGS_ARE_XY_VALUES)) {
    throw new FontBuildError(
      `the glyph at ${codeText(cp)} of ${r.label} places a component on a point; the build reads offsets only`,
    );
  }
  const words = hasBit(flags, ARGS_ARE_WORDS);
  let dx = words ? v.getInt16(at) : v.getInt8(at);
  let dy = words ? v.getInt16(at + 2) : v.getInt8(at + 1);
  at += words ? 4 : 2;
  const f2 = (offset: number) => v.getInt16(at + offset) / F2DOT14;
  const t = { xx: 1, xy: 0, yx: 0, yy: 1 };
  if (hasBit(flags, HAS_SCALE)) {
    t.xx = f2(0);
    t.yy = t.xx;
    at += 2;
  } else if (hasBit(flags, HAS_X_AND_Y_SCALE)) {
    t.xx = f2(0);
    t.yy = f2(2);
    at += 4;
  } else if (hasBit(flags, HAS_TWO_BY_TWO)) {
    t.xx = f2(0);
    t.xy = f2(2);
    t.yx = f2(4);
    t.yy = f2(6);
    at += 8;
  }
  if (hasBit(flags, SCALED_COMPONENT_OFFSET) && !hasBit(flags, UNSCALED_COMPONENT_OFFSET)) {
    [dx, dy] = [dx * t.xx + dy * t.yx, dx * t.xy + dy * t.yy];
  }
  return { flags, gid, transform: { ...t, dx, dy }, next: at };
}

/** What one glyph has expanded to so far: its components and its points. */
type Expansion = { components: number; points: number };

/**
 * The contours of a glyph, with the components of a composite glyph placed and not yet rounded.
 * The build stops when the glyph goes past the depth, the components or the points of the limits.
 */
function flatContours(
  r: Reader,
  gid: number,
  cp: number,
  depth: number,
  expansion: Expansion,
): Contour[] {
  const tooLarge = (what: string) =>
    new FontBuildError(`the glyph at ${codeText(cp)} of ${r.label} has ${what}`);
  if (depth > MAX_COMPOSITE_DEPTH) {
    throw tooLarge(`components deeper than ${MAX_COMPOSITE_DEPTH} levels`);
  }
  const start = glyphRecord(r, gid);
  if (start === null) {
    return [];
  }
  const v = r.view;
  const contourCount = v.getInt16(start);
  if (contourCount >= 0) {
    const contours = readContours(v, start + 10, contourCount);
    expansion.points += contours.reduce((n, c) => n + c.length, 0);
    if (expansion.points > MAX_GLYPH_POINTS) {
      throw tooLarge(`more than ${MAX_GLYPH_POINTS} points`);
    }
    return contours;
  }
  const contours: Contour[] = [];
  let p = start + 10;
  let more = true;
  while (more) {
    expansion.components += 1;
    if (expansion.components > MAX_COMPOSITE_COMPONENTS) {
      throw tooLarge(`more than ${MAX_COMPOSITE_COMPONENTS} components`);
    }
    const component = readComponent(r, p, cp);
    const { xx, xy, yx, yy, dx, dy } = component.transform;
    for (const contour of flatContours(r, component.gid, cp, depth + 1, expansion)) {
      contours.push(
        contour.map(({ x, y, on }) => ({ x: x * xx + y * yx + dx, y: x * xy + y * yy + dy, on })),
      );
    }
    more = hasBit(component.flags, MORE_COMPONENTS);
    p = component.next;
  }
  return contours;
}

/** fontTools' otRound(): a half goes up. */
function otRound(x: number): number {
  return Math.floor(x + 0.5);
}

function readFlatOutline(r: Reader, cp: number): SourceOutline {
  const expansion = { components: 0, points: 0 };
  const contours = flatContours(r, requireGlyph(r, cp), cp, 0, expansion).map((contour) =>
    contour.map(({ x, y, on }) => ({ x: otRound(x), y: otRound(y), on })),
  );
  return { box: boxOf(contours), contours };
}

/** The numbers of the bits that are set in 32-bit words, the first word for bits 0 to 31. */
function setBits(words: number[]): number[] {
  const bits: number[] = [];
  for (const [k, word] of words.entries()) {
    for (let b = 0; b < 32; b += 1) {
      if (hasBit(word, 2 ** b)) {
        bits.push(k * 32 + b);
      }
    }
  }
  return bits;
}

function readOs2(r: Reader): Os2Fields {
  const v = r.view;
  const os2 = r.table("OS/2");
  if (v.getUint16(os2) < 2) {
    throw new FontBuildError(`${r.label} has an OS/2 table older than version 2: no cap height`);
  }
  const panose: number[] = [];
  for (let i = 0; i < 10; i += 1) {
    panose.push(v.getUint8(os2 + 32 + i));
  }
  const ranges = [42, 46, 50, 54].map((at) => v.getUint32(os2 + at));
  return {
    weightClass: v.getUint16(os2 + 4),
    widthClass: v.getUint16(os2 + 6),
    panose,
    unicodeRanges: setBits(ranges),
    fsSelection: v.getUint16(os2 + 62),
    typoAscender: v.getInt16(os2 + 68),
    typoDescender: v.getInt16(os2 + 70),
    typoLineGap: v.getInt16(os2 + 72),
    winAscent: v.getUint16(os2 + 74),
    winDescent: v.getUint16(os2 + 76),
    codePageRanges: [v.getUint32(os2 + 78), v.getUint32(os2 + 82)],
  };
}

function readNameRecord(r: Reader, id: number): string | null {
  const v = r.view;
  const name = r.table("name");
  const strings = name + v.getUint16(name + 4);
  for (let i = 0; i < v.getUint16(name + 2); i += 1) {
    const at = name + 6 + i * 12;
    const windowsEnglish =
      v.getUint16(at) === 3 && v.getUint16(at + 2) === 1 && v.getUint16(at + 4) === 0x04_09;
    if (windowsEnglish && v.getUint16(at + 6) === id) {
      const length = v.getUint16(at + 8);
      const offset = strings + v.getUint16(at + 10);
      const units: number[] = [];
      for (let k = 0; k < length; k += 2) {
        units.push(v.getUint16(offset + k));
      }
      return String.fromCodePoint(...units);
    }
  }
  return null;
}

/**
 * Runs a read of a font file. A read past the end of the file (a damaged or cut-short file)
 * stops the build with a message, not with the RangeError of the DataView.
 */
function guarded<T>(label: string, read: () => T): T {
  try {
    return read();
  } catch (error) {
    if (error instanceof RangeError) {
      throw new FontBuildError(`${label} is damaged or cut short`);
    }
    throw error;
  }
}

function readTableDirectory(bytes: Uint8Array, view: DataView): Map<string, number> {
  const tables = new Map<string, number>();
  for (let i = 0; i < view.getUint16(4); i += 1) {
    const at = 12 + i * 16;
    tables.set(new TextDecoder().decode(bytes.subarray(at, at + 4)), view.getUint32(at + 8));
  }
  return tables;
}

/** Reads a TrueType font file. `label` names the file in each message, such as its file name. */
export function readSourceFont(bytes: Uint8Array, label: string): SourceFont {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length < 12 || view.getUint32(0) !== TRUETYPE) {
    throw new FontBuildError(`${label} is not a TrueType font file`);
  }
  const tables = guarded(label, () => readTableDirectory(bytes, view));
  const reader: Reader = {
    view,
    label,
    table(tag) {
      const offset = tables.get(tag);
      if (offset === undefined) {
        throw new FontBuildError(`${label} has no ${tag} table`);
      }
      return offset;
    },
  };
  return {
    label,
    metrics: () => guarded(label, () => readMetrics(reader)),
    has: (cp) => guarded(label, () => glyphIndex(reader, cp) !== 0),
    advanceOf: (cp) =>
      guarded(label, () => {
        const gid = requireGlyph(reader, cp);
        const metricsCount = view.getUint16(reader.table("hhea") + 34);
        return view.getUint16(reader.table("hmtx") + Math.min(gid, metricsCount - 1) * 4);
      }),
    outline: (cp) => guarded(label, () => readOutline(reader, cp)),
    flatOutline: (cp) => guarded(label, () => readFlatOutline(reader, cp)),
    codes: () => guarded(label, () => readCodes(reader)),
    os2: () => guarded(label, () => readOs2(reader)),
    nameRecord: (id) => guarded(label, () => readNameRecord(reader, id)),
  };
}

// ---------------------------------------------------------------- writer --

/** A growing big-endian byte buffer, as the font tables are. */
type ByteWriter = {
  readonly length: number;
  u8: (v: number) => ByteWriter;
  u16: (v: number) => ByteWriter;
  i16: (v: number) => ByteWriter;
  u32: (v: number) => ByteWriter;
  tag: (text: string) => ByteWriter;
  bytes: (b: Uint8Array) => ByteWriter;
  pad4: () => ByteWriter;
  done: () => Uint8Array;
};

function byteWriter(): ByteWriter {
  let data = new Uint8Array(1024);
  let view = new DataView(data.buffer);
  let length = 0;
  // The position of n new bytes. It can replace `data` and `view`, so each caller reads them only
  // after this call.
  function room(n: number): number {
    if (length + n > data.length) {
      const bigger = new Uint8Array(Math.max(data.length * 2, length + n));
      bigger.set(data.subarray(0, length));
      data = bigger;
      view = new DataView(data.buffer);
    }
    const at = length;
    length += n;
    return at;
  }
  const writer: ByteWriter = {
    get length() {
      return length;
    },
    u8(v) {
      const at = room(1);
      view.setUint8(at, v);
      return writer;
    },
    u16(v) {
      const at = room(2);
      view.setUint16(at, v);
      return writer;
    },
    i16(v) {
      const at = room(2);
      view.setInt16(at, v);
      return writer;
    },
    u32(v) {
      const at = room(4);
      view.setUint32(at, v);
      return writer;
    },
    tag(text) {
      const at = room(4);
      data.set(new TextEncoder().encode(text), at);
      return writer;
    },
    bytes(b) {
      const at = room(b.length);
      data.set(b, at);
      return writer;
    },
    pad4() {
      room((4 - (length % 4)) % 4);
      return writer;
    },
    done: () => data.slice(0, length),
  };
  return writer;
}

/** The sum of the 32-bit words of the data, padded with zeros to a 4-byte boundary. */
function checksum(b: Uint8Array): number {
  const padded = new Uint8Array(Math.ceil(b.length / 4) * 4);
  padded.set(b);
  const view = new DataView(padded.buffer);
  let sum = 0;
  for (let i = 0; i < padded.length; i += 4) {
    sum = (sum + view.getUint32(i)) % WORD;
  }
  return sum;
}

function coordinate(n: number, cp: number | null): number {
  if (!Number.isInteger(n) || n < -32_768 || n > 32_767) {
    const where = cp === null ? ".notdef" : codeText(cp);
    throw new FontBuildError(
      `the glyph at ${where} has a point that is not a 16-bit whole number: ${n}`,
    );
  }
  return n;
}

/** The flag bits and the bytes of one coordinate delta. */
function writeDelta(delta: number, out: ByteWriter, short: number, sameOrPositive: number): number {
  if (delta === 0) {
    return sameOrPositive;
  }
  if (Math.abs(delta) < 256) {
    out.u8(Math.abs(delta));
    return short + (delta > 0 ? sameOrPositive : 0);
  }
  out.i16(delta);
  return 0;
}

/** One simple glyph of the glyf table: header, contour ends, no instructions, flags, x and y. */
function glyfRecord(glyph: Glyph): Uint8Array {
  const box = boxOf(glyph.contours);
  if (!box) {
    // An empty glyph has no record.
    return new Uint8Array(0);
  }
  const out = byteWriter();
  out.i16(glyph.contours.length).i16(box.xMin).i16(box.yMin).i16(box.xMax).i16(box.yMax);
  let count = 0;
  for (const contour of glyph.contours) {
    count += contour.length;
    out.u16(count - 1);
  }
  out.u16(0);
  const flags: number[] = [];
  const xs = byteWriter();
  const ys = byteWriter();
  let px = 0;
  let py = 0;
  for (const p of glyph.contours.flat()) {
    const x = coordinate(p.x, glyph.cp);
    const y = coordinate(p.y, glyph.cp);
    flags.push(
      (p.on ? ON_CURVE : 0) +
        writeDelta(x - px, xs, X_SHORT, X_SAME_OR_POSITIVE) +
        writeDelta(y - py, ys, Y_SHORT, Y_SAME_OR_POSITIVE),
    );
    px = x;
    py = y;
  }
  for (const flag of flags) {
    out.u8(flag);
  }
  return out.bytes(xs.done()).bytes(ys.done()).pad4().done();
}

type Run = { start: number; end: number; gid: number };

/** The runs of codes where the code and the glyph index both go up by one. */
function codeRuns(glyphs: Glyph[]): Run[] {
  const map: { cp: number; gid: number }[] = [];
  for (const [gid, glyph] of glyphs.entries()) {
    if (glyph.cp !== null) {
      map.push({ cp: glyph.cp, gid });
    }
  }
  const runs: Run[] = [];
  for (const m of map.toSorted((a, b) => a.cp - b.cp)) {
    const last = runs.at(-1);
    if (last && m.cp === last.end) {
      throw new FontBuildError(`two glyphs have the code ${codeText(m.cp)}`);
    }
    if (last && m.cp === last.end + 1 && m.gid === last.gid + (m.cp - last.start)) {
      last.end = m.cp;
    } else {
      runs.push({ start: m.cp, end: m.cp, gid: m.gid });
    }
  }
  return runs;
}

/** The cmap table: format 4 for the basic plane, format 12 for each code. */
function cmapTable(runs: Run[]): Uint8Array {
  const segments = runs
    .filter((r) => r.end < SHORT)
    .map((r) => ({ start: r.start, end: r.end, delta: (r.gid - r.start + SHORT) % SHORT }));
  // The closing segment.
  segments.push({ start: 0xff_ff, end: 0xff_ff, delta: 1 });
  const segCount = segments.length;
  const entrySelector = Math.floor(Math.log2(segCount));
  const searchRange = 2 * 2 ** entrySelector;
  const f4 = byteWriter();
  f4.u16(4)
    .u16(16 + segCount * 8)
    .u16(0);
  f4.u16(segCount * 2)
    .u16(searchRange)
    .u16(entrySelector)
    .u16(segCount * 2 - searchRange);
  for (const s of segments) {
    f4.u16(s.end);
  }
  f4.u16(0);
  for (const s of segments) {
    f4.u16(s.start);
  }
  for (const s of segments) {
    f4.u16(s.delta);
  }
  for (let i = 0; i < segCount; i += 1) {
    f4.u16(0);
  }
  const f12 = byteWriter();
  f12
    .u16(12)
    .u16(0)
    .u32(16 + runs.length * 12)
    .u32(0)
    .u32(runs.length);
  for (const r of runs) {
    f12.u32(r.start).u32(r.end).u32(r.gid);
  }
  const header = 4 + 3 * 8;
  const out = byteWriter();
  out.u16(0).u16(3);
  // Unicode platform, full repertoire: format 12.
  out
    .u16(0)
    .u16(4)
    .u32(header + f4.length);
  // Windows, basic plane: format 4.
  out.u16(3).u16(1).u32(header);
  // Windows, full repertoire: format 12.
  out
    .u16(3)
    .u16(10)
    .u32(header + f4.length);
  return out.bytes(f4.done()).bytes(f12.done()).done();
}

/** The UTF-16 code units of a text, as a name record holds them. */
function utf16(text: string): number[] {
  const units: number[] = [];
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    if (cp < SHORT) {
      units.push(cp);
    } else {
      const high = cp - SHORT;
      units.push(0xd8_00 + Math.floor(high / 0x4_00), 0xdc_00 + (high % 0x4_00));
    }
  }
  return units;
}

/** A family name with no spaces, as the PostScript name and the file name hold it: BrainMono. */
export function compactFamily(family: string): string {
  return family.replaceAll(" ", "");
}

/**
 * The name records of a built font: the family, the style Regular, the version 1.0 and the
 * PostScript name, and each record of `sourceIds` that the source font has, such as its copyright
 * and its license.
 */
export function fontNames(
  family: string,
  source: SourceFont,
  sourceIds: number[],
): Map<number, string> {
  const postScriptName = `${compactFamily(family)}-Regular`;
  const names = new Map<number, string>([
    [1, family],
    [2, "Regular"],
    [3, `${postScriptName};1.0`],
    [4, family],
    [5, "Version 1.0"],
    [6, postScriptName],
  ]);
  for (const id of sourceIds) {
    const text = source.nameRecord(id);
    if (text !== null) {
      names.set(id, text);
    }
  }
  return names;
}

function nameTable(records: Map<number, string>): Uint8Array {
  const ids = [...records.keys()].toSorted((a, b) => a - b);
  const strings = byteWriter();
  const out = byteWriter();
  out
    .u16(0)
    .u16(ids.length)
    .u16(6 + ids.length * 12);
  for (const id of ids) {
    const units = utf16(records.get(id) ?? "");
    out
      .u16(3)
      .u16(1)
      .u16(0x04_09)
      .u16(id)
      .u16(units.length * 2)
      .u16(strings.length);
    for (const unit of units) {
      strings.u16(unit);
    }
  }
  return out.bytes(strings.done()).done();
}

// 2026-01-01 in seconds from 1904: a fixed date, so two builds give the same bytes.
const FIXED_DATE = 3_850_070_400;
// The OS/2 Unicode range bits of the blocks that the shapes, the icon copies and the spacer use:
// [bit, first code, last code]. Bit 60 private use; bit 79 Runic; bit 82 Braille; bit 90
// supplementary private use (planes 15 and 16).
const UNICODE_RANGE_BLOCKS: [number, number, number][] = [
  [60, 0xe0_00, 0xf8_ff],
  [79, 0x16_a0, 0x16_ff],
  [82, 0x28_00, 0x28_ff],
  [90, 0xf_00_00, 0x10_ff_ff],
];

/**
 * The Unicode range bits of the blocks of `UNICODE_RANGE_BLOCKS` that hold one of the codes, in
 * order. A code of another block sets no bit: the full font takes those bits from its source.
 */
export function unicodeRangeBits(codes: Iterable<number>): number[] {
  const bits = new Set<number>();
  for (const cp of codes) {
    for (const [bit, first, last] of UNICODE_RANGE_BLOCKS) {
      if (cp >= first && cp <= last) {
        bits.add(bit);
      }
    }
  }
  return [...bits].toSorted((a, b) => a - b);
}

/** The four 32-bit words of the Unicode ranges, from the numbers of the bits that are set. */
function rangeWords(bits: number[]): number[] {
  const words = [0, 0, 0, 0];
  for (const bit of new Set(bits)) {
    const k = Math.floor(bit / 32);
    words[k] = (words[k] ?? 0) + 2 ** (bit % 32);
  }
  return words;
}

/** The OS/2 fields of the statusline font `Brain`: a regular monospaced font with its own codes. */
export function statuslineOs2(m: FontMetrics, codes: Iterable<number>): Os2Fields {
  return {
    weightClass: 400,
    widthClass: 5,
    // PANOSE: Latin text, monospaced.
    panose: [2, 0, 0, 9, 0, 0, 0, 0, 0, 0],
    unicodeRanges: unicodeRangeBits(codes),
    // Regular.
    fsSelection: 0x00_40,
    typoAscender: m.ascent,
    typoDescender: m.descent,
    typoLineGap: m.lineGap,
    winAscent: m.ascent,
    winDescent: -m.descent,
    codePageRanges: [0, 0],
  };
}

function headTable(m: FontMetrics, all: Box): Uint8Array {
  const out = byteWriter();
  out.u32(TRUETYPE).u32(TRUETYPE).u32(0).u32(0x5f_0f_3c_f5).u16(0x00_03).u16(m.unitsPerEm);
  out.u32(0).u32(FIXED_DATE).u32(0).u32(FIXED_DATE);
  out.i16(all.xMin).i16(all.yMin).i16(all.xMax).i16(all.yMax);
  // The mac style, the lowest size, the direction hint, long loca offsets, the glyph data format.
  return out.u16(0).u16(6).i16(2).i16(1).i16(0).done();
}

function hheaTable(m: FontMetrics, glyphs: Glyph[], boxes: (Box | null)[], all: Box): Uint8Array {
  let minRight = Number.POSITIVE_INFINITY;
  for (const [i, glyph] of glyphs.entries()) {
    const box = boxes[i];
    minRight = Math.min(minRight, box ? glyph.advance - box.xMax : glyph.advance);
  }
  const out = byteWriter();
  out.u32(TRUETYPE).i16(m.ascent).i16(m.descent).i16(m.lineGap);
  out.u16(Math.max(...glyphs.map((g) => g.advance)));
  out.i16(all.xMin).i16(minRight).i16(all.xMax);
  // An upright caret.
  out.i16(1).i16(0).i16(0);
  // Four reserved values and the metric data format.
  out.i16(0).i16(0).i16(0).i16(0).i16(0);
  return out.u16(glyphs.length).done();
}

function maxpTable(glyphs: Glyph[]): Uint8Array {
  const out = byteWriter();
  out.u32(TRUETYPE).u16(glyphs.length);
  out.u16(Math.max(...glyphs.map((g) => g.contours.reduce((n, c) => n + c.length, 0))));
  out.u16(Math.max(...glyphs.map((g) => g.contours.length)));
  // No composite glyph, one zone.
  out.u16(0).u16(0).u16(1);
  // No hinting: twilight points, storage, functions, instruction definitions, stack,
  // instruction size, component elements, component depth.
  for (let i = 0; i < 8; i += 1) {
    out.u16(0);
  }
  return out.done();
}

function os2Table(m: FontMetrics, os2: Os2Fields, glyphs: Glyph[], runs: Run[]): Uint8Array {
  const em = m.unitsPerEm;
  const average = glyphs.reduce((n, g) => n + g.advance, 0) / glyphs.length;
  const out = byteWriter();
  out.u16(4).i16(Math.round(average)).u16(os2.weightClass).u16(os2.widthClass).u16(0);
  // The subscript and the superscript.
  out
    .i16(Math.round(em * 0.65))
    .i16(Math.round(em * 0.6))
    .i16(0)
    .i16(Math.round(em * 0.075));
  out
    .i16(Math.round(em * 0.65))
    .i16(Math.round(em * 0.6))
    .i16(0)
    .i16(Math.round(em * 0.35));
  // The strikeout and the family class.
  out
    .i16(m.underlineThickness)
    .i16(Math.round(m.xHeight * 0.6))
    .i16(0);
  for (const v of os2.panose) {
    out.u8(v);
  }
  for (const range of rangeWords(os2.unicodeRanges)) {
    out.u32(range);
  }
  const first = runs[0]?.start ?? 0;
  const last = runs.at(-1)?.end ?? 0;
  out.tag("    ").u16(os2.fsSelection).u16(Math.min(0xff_ff, first)).u16(Math.min(0xff_ff, last));
  out.i16(os2.typoAscender).i16(os2.typoDescender).i16(os2.typoLineGap);
  out.u16(os2.winAscent).u16(os2.winDescent);
  out
    .u32(os2.codePageRanges[0] ?? 0)
    .u32(os2.codePageRanges[1] ?? 0)
    .i16(m.xHeight)
    .i16(m.capHeight)
    .u16(0)
    .u16(0)
    .u16(0);
  return out.done();
}

function postTable(m: FontMetrics): Uint8Array {
  const out = byteWriter();
  out.u32(0x00_03_00_00).u32(0).i16(m.underlinePosition).i16(m.underlineThickness);
  // A fixed pitch, and no glyph names.
  return out.u32(1).u32(0).u32(0).u32(0).u32(0).done();
}

/** The codes of the glyphs; `.notdef` has none. */
export function glyphCodes(glyphs: Glyph[]): number[] {
  return glyphs.flatMap((g) => (g.cp === null ? [] : [g.cp]));
}

function checkGlyphs(glyphs: Glyph[]): void {
  const [notdef, ...rest] = glyphs;
  if (!notdef || notdef.cp !== null || notdef.contours.length > 0) {
    throw new FontBuildError("glyph 0 must be .notdef: no code and no outline");
  }
  if (glyphs.length >= SHORT) {
    throw new FontBuildError(`a TrueType file holds 65535 glyphs at most, not ${glyphs.length}`);
  }
  if (rest.some((g) => g.cp === null)) {
    throw new FontBuildError("each glyph after .notdef must have a code");
  }
}

/**
 * A TrueType font file with the given glyphs. Glyph 0 must be `.notdef`: no code and no outline.
 * The metrics give the cell, the cap height and the x-height; `names` gives the name records of
 * the Windows platform, by name ID; `os2` gives the other fields of the OS/2 table, by default the
 * fields of the statusline font.
 */
export function writeFont(
  glyphs: Glyph[],
  m: FontMetrics,
  names: Map<number, string>,
  os2: Os2Fields = statuslineOs2(m, glyphCodes(glyphs)),
): Uint8Array {
  checkGlyphs(glyphs);
  const runs = codeRuns(glyphs);
  const boxes = glyphs.map((g) => boxOf(g.contours));
  const all = boxOf(glyphs.flatMap((g) => g.contours)) ?? { xMin: 0, yMin: 0, xMax: 0, yMax: 0 };

  const glyf = byteWriter();
  const loca = byteWriter();
  for (const glyph of glyphs) {
    loca.u32(glyf.length);
    glyf.bytes(glyfRecord(glyph));
  }
  loca.u32(glyf.length);

  const hmtx = byteWriter();
  for (const [i, glyph] of glyphs.entries()) {
    hmtx.u16(glyph.advance).i16(boxes[i]?.xMin ?? 0);
  }

  const tables: [string, Uint8Array][] = [
    ["OS/2", os2Table(m, os2, glyphs, runs)],
    ["cmap", cmapTable(runs)],
    ["glyf", glyf.done()],
    ["head", headTable(m, all)],
    ["hhea", hheaTable(m, glyphs, boxes, all)],
    ["hmtx", hmtx.done()],
    ["loca", loca.done()],
    ["maxp", maxpTable(glyphs)],
    ["name", nameTable(names)],
    ["post", postTable(m)],
  ];
  // The directory is sorted by tag, as bytes: an upper-case letter comes first.
  const sorted = tables.toSorted(([a], [b]) => (a < b ? -1 : 1));

  const count = sorted.length;
  const entrySelector = Math.floor(Math.log2(count));
  const searchRange = 16 * 2 ** entrySelector;
  const out = byteWriter();
  out
    .u32(TRUETYPE)
    .u16(count)
    .u16(searchRange)
    .u16(entrySelector)
    .u16(count * 16 - searchRange);
  let offset = 12 + count * 16;
  let headAt = 0;
  for (const [tag, data] of sorted) {
    out.tag(tag).u32(checksum(data)).u32(offset).u32(data.length);
    if (tag === "head") {
      headAt = offset;
    }
    offset += Math.ceil(data.length / 4) * 4;
  }
  for (const [, data] of sorted) {
    out.bytes(data).pad4();
  }
  const file = out.done();
  const adjustment = (0xb1_b0_af_ba - checksum(file) + WORD) % WORD;
  new DataView(file.buffer).setUint32(headAt + 8, adjustment);
  return file;
}
