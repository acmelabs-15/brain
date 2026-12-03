// The import tool of the focus reference (SPEC-010 R15.11, DEC-185), `bun run
// statusline:golden-focus`. It reads the captures of the frozen focus prototype and writes them
// into the repo as test data. It runs on Peter's machine only, because only there the frozen
// folder exists; the tests read only the repo data. It never writes into the frozen folder.
//
// From each capture it keeps the rows that the mod draws: the statusline rows under the prompt,
// and the rows of a dialog in the band or in a pane. In a kept row, each cell outside the columns
// of the mod is a cell of Claude Code: it is not compared and loses its content. The log text of
// the prototype (`→ would …` in `#98c379`), which the build does not draw, becomes blank cells.
//
//   bun run statusline:golden-focus             writes the files of the repo that differ
//   bun run statusline:golden-focus -- --check  writes nothing; fails when a file differs
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import { FOCUS_SOURCES, FOCUS_STATES, encodeFocusRow, focusText, isMark } from "./focus-file";
import type {
  FocusBlock,
  FocusCell,
  FocusCorner,
  FocusPictureId,
  FocusRowCell,
  FocusSite,
  FocusStateFile,
} from "./focus-file";
import { FOCUS_GLYPH_HASHES, MOVED_GLYPH_HASHES, glyphSha256 } from "./focus-glyphs";
import type { GlyphFacts } from "./focus-glyphs";
import { FOCUS_PICTURES, FOCUS_PICTURE_INDEX, cornerOf, pngRgba } from "./focus-pictures";
import type { FocusPicture } from "./focus-pictures";
import { MOVED_SETS } from "./moved-shapes";

/** One cell of a capture, as `final/harness/golden.ts` writes it. */
export type SourceCell = {
  readonly x: number;
  /** The codes of the cell, such as `U+10EEEE U+305 U+305`. */
  readonly ch: string;
  /** `#rrggbb`, or `default`. */
  readonly fg: string;
  readonly bg: string;
  readonly bold: number;
  readonly italic: number;
  readonly dim: number;
  readonly underline: number;
  readonly inverse: number;
  /** The width in columns. */
  readonly w: number;
};

/** One capture of the frozen prototype: a state file of `final/golden/`. */
export type SourceState = {
  readonly state: string;
  readonly what: string;
  readonly run: string;
  readonly renderer: string;
  readonly cols: number;
  readonly rows: number;
  readonly model: string;
  readonly fastRow: boolean;
  readonly directory: string;
  readonly keys: readonly string[];
  readonly prompt: string;
  readonly pictures: readonly string[];
  readonly cells: readonly (readonly SourceCell[])[];
};

const REPO_ROOT = path.resolve(import.meta.dir, "../../..");
/** The name of the scratch folder. No file of the repo data holds it, or a path of a home folder. */
const SCRATCH_NAME = "brain-statusline-scratch";
/** The golden folder of the frozen prototype (DEC-185). The import only reads it. */
export const FROZEN_GOLDEN = path.join(
  homedir(),
  "Dev/ACMElabs",
  SCRATCH_NAME,
  "session-5/row89/final/golden",
);
/** Above this size the data goes to Peter before a commit (SPEC-010 plan, Risks). */
const SIZE_LIMIT = 5 * 1024 * 1024;

/** The color of the log text of the prototype (`proto.tsx`, line 566). */
const LOG_COLOR = "#98c379";
/** Claude Code keeps this number of columns free at each side of the statusline. */
const STATUSLINE_MARGIN = 2;

const CODE = {
  prompt: 0x27_6f,
  separator: 0x25_00,
  /** The first character of the row of Claude Code under the statusline (`⏵⏵ auto mode on`). */
  mode: 0x23_f5,
  /** The left end of a key of the hint row. */
  keyEnd: 0x16_d4,
  /** The placeholder of a picture cell (kitty graphics). */
  picture: 0x10_ee_ee,
  /** The left edge of the panel of a dialog. */
  panelLeft: 0x16_dc,
  /** The cell that ends each row of a dialog. */
  spacer: 0x28_00,
  /** The frame of a pane, which Claude Code draws. */
  frame: 0x25_02,
} as const;

const ATTRIBUTES = ["bold", "italic", "dim", "underline", "inverse"] as const;
const BLANK: FocusCell = { char: " " };

const codesOf = (cell: SourceCell): number[] =>
  cell.ch.split(" ").map((code) => Number.parseInt(code.slice(2), 16));
const firstCode = (cell: SourceCell | undefined): number =>
  cell === undefined ? -1 : (codesOf(cell)[0] ?? -1);

const isBlank = (cell: SourceCell): boolean =>
  cell.ch === "U+20" &&
  cell.fg === "default" &&
  cell.bg === "default" &&
  ATTRIBUTES.every((name) => cell[name] === 0);

function colorOf(color: string, where: string): { color?: string } {
  if (color === "default") {
    return {};
  }
  if (!/^#[\da-f]{6}$/u.test(color)) {
    throw new Error(`${where}: the form holds no color ${color}`);
  }
  return { color };
}

/** A cell of the mod in the form of the repo. It stops at a cell that the form cannot hold. */
function cellOf(cell: SourceCell, where: string): FocusCell {
  if (cell.w !== 1) {
    throw new Error(`${where}: the form holds no cell of ${cell.w} columns`);
  }
  const [char = "", ...marks] = codesOf(cell).map((code) => String.fromCodePoint(code));
  if (isMark(char) || !marks.every((mark) => isMark(mark))) {
    throw new Error(`${where}: the form holds no cell with the codes ${cell.ch}`);
  }
  const { color: fg } = colorOf(cell.fg, where);
  const { color: bg } = colorOf(cell.bg, where);
  return {
    char: [char, ...marks].join(""),
    ...(fg === undefined ? {} : { fg }),
    ...(bg === undefined ? {} : { bg }),
    ...Object.fromEntries(
      ATTRIBUTES.filter((name) => cell[name] !== 0).map((name) => [name, true]),
    ),
  };
}

/** The row of the screen with the prompt: the last row that starts with `❯`. */
function promptRow(source: SourceState, id: string): number {
  const y = source.cells.findLastIndex((row) => firstCode(row[0]) === CODE.prompt);
  const lines = [source.cells[y - 1], source.cells[y + 1]];
  if (y === -1 || !lines.every((row) => row?.every((cell) => firstCode(cell) === CODE.separator))) {
    throw new Error(`${id}: no prompt row between two lines`);
  }
  return y;
}

/** A statusline row: the cells of the mod between the margins, with no log text. */
function statuslineRow(row: readonly SourceCell[], where: string): FocusRowCell[] {
  const end = row.length - STATUSLINE_MARGIN;
  const isHintRow = firstCode(row[STATUSLINE_MARGIN]) === CODE.keyEnd;
  return row.map((cell, x) => {
    if (x < STATUSLINE_MARGIN || x >= end) {
      if (!isBlank(cell)) {
        throw new Error(`${where}: a cell in the margin of the statusline is not blank`);
      }
      return null;
    }
    if (cell.fg === LOG_COLOR) {
      if (!isHintRow) {
        throw new Error(`${where}: log text outside a hint row`);
      }
      return BLANK;
    }
    return cellOf(cell, where);
  });
}

/** The statusline rows: from the second row under the prompt to the row of Claude Code. */
function statuslineBlock(source: SourceState, id: string): FocusBlock | undefined {
  const first = promptRow(source, id) + 2;
  const mode = source.cells.findIndex(
    (row, y) => y >= first && firstCode(row[STATUSLINE_MARGIN]) === CODE.mode,
  );
  if (mode === -1) {
    throw new Error(`${id}: no row of Claude Code under the statusline`);
  }
  if (mode === first) {
    return undefined;
  }
  const rows = source.cells
    .slice(first, mode)
    .map((row, index) => encodeFocusRow(statuslineRow(row, `${id}, row ${first + index}`)));
  return { site: "statusline", y: first, rows };
}

/** The rows and columns of a dialog on the screen, each end included. */
type DialogBox = { top: number; bottom: number; left: number; right: number };

const isPicture = (cell: SourceCell | undefined): boolean => firstCode(cell) === CODE.picture;

/**
 * The place of a dialog: from the row with the first picture cell down, while the first cell is
 * the left edge of the panel or a picture; from that first picture cell to the U+2800 that ends
 * each row of a dialog (`proto.tsx`, line 1658).
 */
function dialogBox(source: SourceState, id: string): DialogBox | undefined {
  const top = source.cells.findIndex((row) => row.some((cell) => isPicture(cell)));
  if (top === -1) {
    return undefined;
  }
  const row = source.cells[top] ?? [];
  const left = row.findIndex((cell) => isPicture(cell));
  const right = row.findLastIndex((cell) => firstCode(cell) === CODE.spacer);
  if (right < left) {
    throw new Error(`${id}, row ${top}: the row of the dialog does not end with U+2800`);
  }
  const isDialogRow = (y: number): boolean => {
    const first = source.cells[y]?.[left];
    return firstCode(first) === CODE.panelLeft || isPicture(first);
  };
  let bottom = top;
  while (isDialogRow(bottom + 1)) {
    bottom += 1;
  }
  return { top, bottom, left, right };
}

/** Stops when the cells beside a row of the mod are not the cells that Claude Code draws there. */
function checkBeside(site: FocusSite, isTop: boolean, beside: SourceCell[], where: string): void {
  if (site === "pane") {
    // A pane has a frame at its left: `│`, with the transcript before it in fullscreen rendering.
    if (!beside.some((cell) => firstCode(cell) === CODE.frame)) {
      throw new Error(`${where}: no frame of the pane beside the dialog`);
    }
    return;
  }
  // Claude Code draws the mark `[-]` of the band beside the first row, and nothing else.
  const text = beside
    .filter((cell) => !isBlank(cell))
    .map((cell) => String.fromCodePoint(...codesOf(cell)))
    .join("");
  if (text !== "" && !(isTop && text === "[-]")) {
    throw new Error(`${where}: the cells beside the band are not the mark of the band`);
  }
}

/** The rows of a dialog: the cells of the mod in its columns; each other cell is not compared. */
function dialogBlock(source: SourceState, box: DialogBox, id: string): FocusBlock {
  const site: FocusSite = box.left === 0 ? "band" : "pane";
  const rows = source.cells.slice(box.top, box.bottom + 1).map((row, index) => {
    const where = `${id}, row ${box.top + index}`;
    if (firstCode(row[box.right]) !== CODE.spacer) {
      throw new Error(`${where}: the row of the dialog does not end with U+2800`);
    }
    const isInside = (x: number): boolean => x >= box.left && x <= box.right;
    checkBeside(
      site,
      index === 0,
      row.filter((_cell, x) => !isInside(x)),
      where,
    );
    return encodeFocusRow(row.map((cell, x) => (isInside(x) ? cellOf(cell, where) : null)));
  });
  return { site, y: box.top, rows };
}

const CORNERS = ["top-left", "top-right", "bottom-left", "bottom-right"] as const;
/** The marks of a picture cell: row 0, and column 0 or 1 (the kitty placeholder rules). */
const PICTURE_ROW_0 = 0x3_05;
const PICTURE_COLUMNS = [0x3_05, 0x3_0d];

/** The corner of a dialog that a picture cell is part of, or `undefined` for another place. */
function cornerAt(box: DialogBox, x: number, y: number, cell: SourceCell): FocusCorner | undefined {
  // The column of the cell in the left corner and in the right corner: 0 or 1 in its own corner.
  const columns = [x - box.left, x - (box.right - 2)];
  const side = columns.findIndex((column) => column === 0 || column === 1);
  const edge = [box.top, box.bottom].indexOf(y);
  const [, rowMark, columnMark] = codesOf(cell);
  if (rowMark !== PICTURE_ROW_0 || columnMark !== PICTURE_COLUMNS[columns[side] ?? -1]) {
    return undefined;
  }
  return side === -1 || edge === -1 ? undefined : CORNERS[edge * 2 + side];
}

/**
 * The pictures that the cells of a dialog show. A picture cell holds the id of its picture as
 * its color. The prototype sends the four corners in the order of `CORNERS`, with ids that go up
 * by one, so a cell of a corner must hold the id of the top-left corner plus its place.
 */
function dialogPictures(source: SourceState, box: DialogBox, id: string): FocusPictureId[] {
  const firstId = Number.parseInt((source.cells[box.top]?.[box.left]?.fg ?? "").slice(1), 16);
  const found = new Map<number, FocusCorner>();
  for (const [y, row] of source.cells.entries()) {
    for (const cell of row.filter((candidate) => isPicture(candidate))) {
      const picture = Number.parseInt(cell.fg.slice(1), 16);
      const corner = cornerAt(box, cell.x, y, cell);
      if (corner === undefined) {
        throw new Error(`${id}, row ${y}: a picture cell that is no corner of the dialog`);
      }
      if (picture - firstId !== CORNERS.indexOf(corner)) {
        throw new Error(
          `${id}, row ${y}: the picture ${picture} is not the ${corner} corner of its dialog`,
        );
      }
      found.set(picture, corner);
    }
  }
  return [...found].map(([picture, corner]) => ({ id: picture, picture: corner }));
}

/** A capture of the frozen prototype as a state of the repo. */
export function focusStateOf(id: string, source: SourceState): FocusStateFile {
  if (
    source.cells.length !== source.rows ||
    source.cells.some((row) => row.length !== source.cols)
  ) {
    throw new Error(`${id}: the cells do not fill the screen`);
  }
  const statusline = statuslineBlock(source, id);
  const box = dialogBox(source, id);
  const dialog = box === undefined ? undefined : dialogBlock(source, box, id);
  return {
    id,
    state: source.state,
    what: source.what,
    run: source.run,
    renderer: source.renderer,
    screen: { columns: source.cols, rows: source.rows },
    model: source.model,
    fastRow: source.fastRow,
    directory: source.directory,
    keys: [...source.keys],
    prompt: source.prompt,
    pictureCommands: [...source.pictures],
    pictures: box === undefined ? [] : dialogPictures(source, box, id),
    blocks: [dialog, statusline]
      .filter((block) => block !== undefined)
      .toSorted((one, other) => one.y - other.y),
  };
}

/** The files of the focus reference: the path from the repo root, and the content. */
export type FocusFiles = Map<string, string | Uint8Array>;

const sha256 = (bytes: string | Uint8Array): string =>
  createHash("sha256").update(bytes).digest("hex");

/** The text of a file for the repo. It stops at a path of a home folder or of the scratch folder. */
function repoText(value: unknown, source: string): string {
  const text = focusText(value);
  const found = ["/Users/", "/home/", SCRATCH_NAME].find((part) => text.includes(part));
  if (found !== undefined) {
    throw new Error(`${source}: the text for the repo holds ${found}`);
  }
  return text;
}

/** The golden folder of the frozen prototype, with the SHA-256 of each file that was read. */
type Source = {
  /** The bytes of a file; the name is its path from the golden folder. */
  readonly read: (name: string) => Buffer;
  /** The JSON files of a folder of the golden folder, in the order of their names. */
  readonly jsonFiles: (folder: string) => string[];
  readonly hashes: Map<string, string>;
};

function sourceOf(golden: string): Source {
  const hashes = new Map<string, string>();
  return {
    hashes,
    read: (name) => {
      const bytes = readFileSync(path.join(golden, name));
      hashes.set(name, sha256(bytes));
      return bytes;
    },
    jsonFiles: (folder) =>
      readdirSync(path.join(golden, folder))
        .filter((name) => name.endsWith(".json"))
        .toSorted(),
  };
}

function jsonOf<T>(source: Source, name: string): T {
  return JSON.parse(source.read(name).toString("utf-8")) as T;
}

/** One file for each state, checked against the list of states of the harness. */
function stateFiles(source: Source, files: FocusFiles): void {
  const names = source.jsonFiles(".");
  const listed = source
    .read("states.jsonl")
    .toString("utf-8")
    .trim()
    .split("\n")
    .map((line) => (JSON.parse(line) as { file: string }).file)
    .toSorted();
  if (listed.join("\n") !== names.join("\n")) {
    throw new Error("the state files of the golden folder are not the files of its states.jsonl");
  }
  for (const name of names) {
    const id = name.replace(/\.json$/u, "");
    const state = focusStateOf(id, jsonOf<SourceState>(source, name));
    files.set(`${FOCUS_STATES}/${id}.json`, repoText(state, name));
  }
}

/** The mark in the name of a glyph set that version 5.0 of the prototype does not draw. */
const NOT_DRAWN = "not drawn in 5.0";
/** The frozen font, and the font file that its glyphs are cut from (R15.9). */
const FONT_FILES = new Set(["BrainR89.ttf", "GoogleSansCodeNerdFontMono-SemiBold.ttf"]);

/**
 * The file of the glyph hashes: one SHA-256 for each code of each glyph set that version 5.0
 * draws (agent's choices 36 and 37). The outline points stay in the frozen folder (DEC-124).
 */
function glyphHashes(source: Source): unknown {
  const index = jsonOf<{ sha256: Record<string, string> }>(source, "font/index.json");
  const sets: Record<string, Record<string, string>> = {};
  for (const name of source.jsonFiles("font").filter((file) => file !== "index.json")) {
    const { set, glyphs } = jsonOf<{ set: string; glyphs: (GlyphFacts & { code: string })[] }>(
      source,
      `font/${name}`,
    );
    // A set that DEC-202 moved has other codes and other outlines in the build.
    if (!set.includes(NOT_DRAWN) && MOVED_SETS[set] === undefined) {
      sets[set] = Object.fromEntries(glyphs.map((glyph) => [glyph.code, glyphSha256(glyph)]));
    }
  }
  return {
    what: `One SHA-256 for each glyph of the glyph sets that version 5.0 of the focus prototype draws, from the font golden of the frozen prototype (SPEC-010 R15.9, R15.11). The repo holds no outline point (DEC-124). The four sets whose shapes DEC-202 moved are not here: ${path.basename(MOVED_GLYPH_HASHES)} has their hashes.`,
    hash: "The SHA-256 of the UTF-8 bytes of glyphHashText (scripts/statusline/golden/focus-glyphs.ts): the advance, the bounds, and each contour with its direction and its points.",
    fonts: Object.fromEntries(
      Object.entries(index.sha256)
        .map(([file, hash]) => [path.basename(file), hash] as const)
        .filter(([file]) => FONT_FILES.has(file)),
    ),
    sets,
  };
}

/** The four corner pictures as the prototype saved them, and their list in the order of corners. */
function pictureFiles(source: Source, files: FocusFiles): void {
  type Entry = Pick<FocusPicture, "file" | "width" | "height" | "columns" | "rows">;
  const index = jsonOf<{ pictures: Entry[] }>(source, "pictures/index.json");
  const pictures = index.pictures.map((entry): FocusPicture => {
    const bytes = source.read(`pictures/${entry.file}`);
    const pixels = pngRgba(bytes, entry.file);
    const rgbaSha256 = sha256(pixels.rgba);
    // The prototype names a file by its size and the first 16 hex digits of this hash.
    const name = `picture-${pixels.width}x${pixels.height}-${rgbaSha256.slice(0, 16)}.png`;
    if (entry.file !== name || entry.width !== pixels.width || entry.height !== pixels.height) {
      throw new Error(`${entry.file}: the picture is not what its name and the list say`);
    }
    files.set(`${FOCUS_PICTURES}/${entry.file}`, bytes);
    return {
      picture: cornerOf(pixels, entry.file),
      file: entry.file,
      width: entry.width,
      height: entry.height,
      columns: entry.columns,
      rows: entry.rows,
      rgbaSha256,
    };
  });
  if (new Set(pictures.map((entry) => entry.picture)).size !== pictures.length) {
    throw new Error("two pictures of the golden folder are for the same corner");
  }
  const list = {
    what: "The corner pictures of the panel of a dialog, as the frozen focus prototype sent them (SPEC-010 R15.11). A state names a picture by its corner.",
    pictures: pictures.toSorted(
      (one, other) => CORNERS.indexOf(one.picture) - CORNERS.indexOf(other.picture),
    ),
  };
  files.set(FOCUS_PICTURE_INDEX, repoText(list, "pictures/index.json"));
}

/**
 * Each file of the focus reference, from the golden folder of the frozen prototype. It reads
 * only; the caller writes the files or compares them.
 */
export function importFocus(golden: string): FocusFiles {
  const files: FocusFiles = new Map();
  const source = sourceOf(golden);
  stateFiles(source, files);
  files.set(FOCUS_GLYPH_HASHES, repoText(glyphHashes(source), "font/"));
  pictureFiles(source, files);
  const record = {
    what: "The SHA-256 of each file that the import of the focus reference read in final/golden/ of the frozen focus prototype (SPEC-010 R15.11, DEC-185). The import stops when a file differs.",
    files: Object.fromEntries(
      [...source.hashes].toSorted(([one], [other]) => (one < other ? -1 : 1)),
    ),
  };
  files.set(FOCUS_SOURCES, repoText(record, "sources.json"));
  return files;
}

type SourceRecord = { readonly files: Record<string, string> };

/**
 * The files of the record of an earlier import that the import now read with another SHA-256,
 * or did not read. A file that the record does not hold yet is no change of the frozen folder.
 */
export function changedSources(
  recorded: Record<string, string>,
  read: Record<string, string>,
): string[] {
  return Object.keys(recorded)
    .filter((name) => recorded[name] !== read[name])
    .toSorted();
}

/** The changed source files, by the record of the last import in the repo. */
function changedSinceLastImport(files: FocusFiles): string[] {
  const file = path.join(REPO_ROOT, FOCUS_SOURCES);
  if (!existsSync(file)) {
    return [];
  }
  const recorded = JSON.parse(readFileSync(file, "utf-8")) as SourceRecord;
  const read = JSON.parse(String(files.get(FOCUS_SOURCES))) as SourceRecord;
  return changedSources(recorded.files, read.files);
}

/** The files of the import that the repo does not hold with the same bytes. */
export function staleFiles(files: FocusFiles, root: string = REPO_ROOT): string[] {
  return [...files]
    .filter(([file, content]) => {
      const onDisk = path.join(root, file);
      return !existsSync(onDisk) || !readFileSync(onDisk).equals(Buffer.from(content));
    })
    .map(([file]) => file);
}

const bytesOf = (content: string | Uint8Array): number => Buffer.from(content).length;

/** One line for each part of the data, with its number of files and its size. */
function sizeLines(files: FocusFiles): string[] {
  const parts = new Map<string, { count: number; bytes: number }>();
  for (const [file, content] of files) {
    const folder = path.dirname(file);
    const part = parts.get(folder) ?? { count: 0, bytes: 0 };
    parts.set(folder, { count: part.count + 1, bytes: part.bytes + bytesOf(content) });
  }
  const total = [...files.values()].reduce((sum, content) => sum + bytesOf(content), 0);
  return [
    ...[...parts].map(([folder, part]) => `  ${folder}: ${part.count} files, ${part.bytes} bytes`),
    `  in all: ${files.size} files, ${total} bytes (${(total / 1024 / 1024).toFixed(2)} MB)`,
    ...(total > SIZE_LIMIT
      ? ["  The data is above 5 MB: do not commit it before Peter decides (SPEC-010 plan, Risks)."]
      : []),
  ];
}

function main(): void {
  const tool = "statusline:golden-focus";
  if (!existsSync(FROZEN_GOLDEN)) {
    console.error(
      `${tool}: ${FROZEN_GOLDEN} does not exist. The import runs on Peter's machine only.`,
    );
    process.exit(1);
  }
  const files = importFocus(FROZEN_GOLDEN);
  const changed = changedSinceLastImport(files);
  if (changed.length > 0) {
    console.error(
      [
        `${tool}: the frozen folder is not as the last import read it (DEC-185). Nothing is written.`,
        ...changed.map((name) => `  ${name}`),
        `To take the change, remove ${FOCUS_SOURCES} and run the import again.`,
      ].join("\n"),
    );
    process.exit(1);
  }
  const stale = staleFiles(files);
  if (process.argv.includes("--check")) {
    console.log(
      [
        `${tool}: ${files.size - stale.length} of ${files.size} files are as the import writes them`,
        ...stale.map((file) => `  differs: ${file}`),
      ].join("\n"),
    );
    process.exit(stale.length === 0 ? 0 : 1);
  }
  for (const file of stale) {
    const onDisk = path.join(REPO_ROOT, file);
    mkdirSync(path.dirname(onDisk), { recursive: true });
    writeFileSync(onDisk, files.get(file) ?? "");
  }
  console.log(
    [
      `${tool}: wrote ${stale.length} files; ${files.size - stale.length} files had the same bytes`,
      ...sizeLines(files),
    ].join("\n"),
  );
}

if (import.meta.main) {
  main();
}
