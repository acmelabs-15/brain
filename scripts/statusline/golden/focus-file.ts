// The form of the focus reference in the repo (SPEC-010 R15.11, DEC-185): the import tool writes
// it, and the reference test reads it. A row is a list of runs, as in `golden-file.ts`, so that a
// reader can review a file line by line:
//
//   "<fg>|<bg>|<mark>|<text>"
//
// `fg` and `bg` are `#rrggbb`, or empty for the default color of the terminal. `mark` is:
//
//   <attributes>          a text: neighbour cells with the same colors and attributes. The
//                         attributes are `bold`, `italic`, `dim`, `underline` and `inverse`,
//                         joined with `+`, or nothing.
//   <attributes>*<count>  a run of equal cells: the text is the one character of each cell.
//   not-compared*<count>  cells that Claude Code draws. They have no content, and the text is
//                         empty.
//
// A cell is one character with the marks that follow it (U+0300 to U+036F): a picture cell is
// U+10EEEE with the marks of its row and its column. In a file, each character that is not ASCII
// is an escape.
//
// `loadFocusState` reads a state of the repo back into full rows of cells. `loadReferenceState`
// gives the same state as the build draws it: the shapes that DEC-202 moved have their new codes.
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { movedText } from "./moved-shapes";

/** The folder of the focus reference, from the repo root: the states, the pictures, the hashes. */
export const FOCUS_DATA = "mod/statusline/__tests__/golden-focus";
/** The folder of the state files, one file for each state. */
export const FOCUS_STATES = `${FOCUS_DATA}/states`;
/** The file with the SHA-256 of each file of the frozen prototype that the import read. */
export const FOCUS_SOURCES = `${FOCUS_DATA}/sources.json`;

/** One cell of the reference, as the test compares it. Each cell is one column wide. */
export type FocusCell = {
  /** The character, with the marks that follow it. */
  readonly char: string;
  readonly fg?: string;
  readonly bg?: string;
  readonly bold?: true;
  readonly italic?: true;
  readonly dim?: true;
  readonly underline?: true;
  readonly inverse?: true;
};

/** A cell of a row: `null` is a cell that Claude Code draws, which the test does not compare. */
export type FocusRowCell = FocusCell | null;

/** Where the mod draws rows: under the prompt, in the band above the prompt, or in a pane. */
export type FocusSite = "statusline" | "band" | "pane";

/**
 * The rows that the mod draws at one site, top to bottom. Each row is the full row of the screen
 * as runs: the cells outside the columns of the site are not compared.
 */
export type FocusBlock = {
  readonly site: FocusSite;
  /** The row of the screen of the first row, from 0. */
  readonly y: number;
  readonly rows: readonly (readonly string[])[];
};

/** A corner of the panel of a dialog; each corner is one picture. */
export type FocusCorner = "top-left" | "top-right" | "bottom-left" | "bottom-right";

/**
 * A picture that the cells of a state show. A picture cell has the id as its color (`#rrggbb` is
 * the id in hex), because the terminal finds the picture so. The id changes with each send.
 */
export type FocusPictureId = { readonly id: number; readonly picture: FocusCorner };

/** One state of the focus reference: a file of `golden-focus/states/`. */
export type FocusStateFile = {
  /** The name of the file, and of the capture of the frozen prototype, with no `.json`. */
  readonly id: string;
  readonly state: string;
  /** What the state shows, in the words of the harness of the prototype. */
  readonly what: string;
  readonly run: string;
  /** `full` is fullscreen rendering, `classic` the classic renderer. */
  readonly renderer: string;
  readonly screen: { readonly columns: number; readonly rows: number };
  /** The model alias of the session. */
  readonly model: string;
  /** `$.config.list()` has the `fast` row. */
  readonly fastRow: boolean;
  /** The name of the directory of the session. */
  readonly directory: string;
  /** Each key from the start of the run to this state. The first one is the text `hello`. */
  readonly keys: readonly string[];
  /** The text of the prompt row. It shows which keys went on to the prompt. */
  readonly prompt: string;
  /** The kitty picture commands since the state before, with no pixel data. */
  readonly pictureCommands: readonly string[];
  readonly pictures: readonly FocusPictureId[];
  readonly blocks: readonly FocusBlock[];
};

const ATTRIBUTES = ["bold", "italic", "dim", "underline", "inverse"] as const;
const NOT_COMPARED = "not-compared";
/** From this count on, equal cells are one run with their count. */
const REPEAT_FROM = 4;

function attributesOf(cell: FocusCell): string {
  return ATTRIBUTES.filter((name) => cell[name] === true).join("+");
}

/** The colors and attributes of a cell as the start of its run; cells with the same start join. */
function styleOf(cell: FocusRowCell): string {
  return cell === null
    ? `||${NOT_COMPARED}`
    : `${cell.fg ?? ""}|${cell.bg ?? ""}|${attributesOf(cell)}`;
}

/** The runs of neighbour cells with one style: counts for equal cells, texts for the rest. */
function styleRuns(style: string, chars: readonly string[]): string[] {
  const runs: string[] = [];
  let text = "";
  let at = 0;
  while (at < chars.length) {
    const char = chars[at] ?? "";
    let end = at + 1;
    while (chars[end] === char) {
      end += 1;
    }
    if (end - at >= REPEAT_FROM) {
      if (text !== "") {
        runs.push(`${style}|${text}`);
        text = "";
      }
      runs.push(`${style}*${end - at}|${char}`);
    } else {
      text += char.repeat(end - at);
    }
    at = end;
  }
  if (text !== "") {
    runs.push(`${style}|${text}`);
  }
  return runs;
}

/** The runs of a row. */
export function encodeFocusRow(cells: readonly FocusRowCell[]): string[] {
  const runs: string[] = [];
  let at = 0;
  while (at < cells.length) {
    const style = styleOf(cells[at] ?? null);
    let end = at + 1;
    while (end < cells.length && styleOf(cells[end] ?? null) === style) {
      end += 1;
    }
    const group = cells.slice(at, end);
    if (group[0] === null) {
      runs.push(`${style}*${group.length}|`);
    } else {
      const chars = group.map((cell) => cell?.char ?? "");
      runs.push(...styleRuns(style, chars));
    }
    at = end;
  }
  return runs;
}

/** True for a mark: a character that belongs to the cell of the character before it. */
export const isMark = (char: string): boolean => /^[\u{300}-\u{36F}]$/u.test(char);

/** The cells of a text: each character with the marks that follow it. */
function cellChars(text: string, run: string): string[] {
  const chars: string[] = [];
  for (const char of text) {
    if (!isMark(char)) {
      chars.push(char);
    } else if (chars.length === 0) {
      throw new Error(`a focus run with a mark that follows no character: ${run}`);
    } else {
      chars[chars.length - 1] += char;
    }
  }
  return chars;
}

/** The attributes of a mark as the fields of a cell. */
function attributeFields(names: string, run: string): Partial<FocusCell> {
  const fields: Partial<Record<(typeof ATTRIBUTES)[number], true>> = {};
  for (const name of names === "" ? [] : names.split("+")) {
    const attribute = ATTRIBUTES.find((known) => known === name);
    if (attribute === undefined) {
      throw new Error(`a focus run with an unknown mark: ${run}`);
    }
    fields[attribute] = true;
  }
  return fields;
}

/** The names and the count of a mark. */
function markParts(mark: string, run: string): { names: string; repeat?: number } {
  const { names = "", count } = /^(?<names>[^*]*)(?:\*(?<count>\d+))?$/u.exec(mark)?.groups ?? {};
  if (count === undefined) {
    return { names };
  }
  if (Number(count) === 0) {
    throw new Error(`a focus run with a count of zero: ${run}`);
  }
  return { names, repeat: Number(count) };
}

/** The cells of a run with colors: a text, or one character with its count. */
function comparedCells(style: Omit<FocusCell, "char">, text: string, run: string, repeat?: number) {
  const chars = cellChars(text, run);
  if (chars.length === 0 || (repeat !== undefined && chars.length !== 1)) {
    throw new Error(`a focus run with the wrong number of characters: ${run}`);
  }
  if (repeat === undefined) {
    return chars.map((char): FocusCell => ({ char, ...style }));
  }
  const [char = ""] = chars;
  return Array.from({ length: repeat }, (): FocusCell => ({ char, ...style }));
}

function decodeRun(run: string): FocusRowCell[] {
  const [fg = "", bg = "", mark = "", ...rest] = run.split("|");
  const text = rest.join("|");
  const { names, repeat } = markParts(mark, run);
  if (names === NOT_COMPARED) {
    if (repeat === undefined || text !== "" || fg !== "" || bg !== "") {
      throw new Error(`a focus run of cells that are not compared takes a count only: ${run}`);
    }
    return Array.from({ length: repeat }, () => null);
  }
  const style = {
    ...(fg === "" ? {} : { fg }),
    ...(bg === "" ? {} : { bg }),
    ...attributeFields(names, run),
  };
  return comparedCells(style, text, run, repeat);
}

/** The cells of a row of a file. */
export function decodeFocusRow(runs: readonly string[]): FocusRowCell[] {
  return runs.flatMap((run) => decodeRun(run));
}

/** The width of a line that the formatter of the repo keeps (`oxfmt.config.ts`). */
const PRINT_WIDTH = 100;

/** The first code of the second plane, and the number of codes that one surrogate holds. */
const PLANE_1 = 0x1_00_00;
const SURROGATE_SPAN = 0x4_00;

/** The escape of a character in a JSON text: one for each of its UTF-16 units. */
function escapeOf(char: string): string {
  const code = char.codePointAt(0) ?? 0;
  const units =
    code < PLANE_1
      ? [code]
      : [
          0xd8_00 + Math.floor((code - PLANE_1) / SURROGATE_SPAN),
          0xdc_00 + ((code - PLANE_1) % SURROGATE_SPAN),
        ];
  return units.map((unit) => `\\u${unit.toString(16).padStart(4, "0")}`).join("");
}

/** A JSON string with each character that is not ASCII as an escape. */
function quoted(text: string): string {
  return JSON.stringify(text).replaceAll(/[^\u{20}-\u{7E}]/gu, escapeOf);
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** The number of items of a list or of keys of an object; 0 for each other value. */
function sizeOf(value: unknown): number {
  if (Array.isArray(value)) {
    return value.length;
  }
  return isRecord(value) ? Object.keys(value).length : 0;
}

/** A value on one line, or `undefined` when it holds an object with a key. */
function oneLine(value: unknown): string | undefined {
  if (typeof value === "string") {
    return quoted(value);
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => oneLine(item));
    return items.includes(undefined) ? undefined : `[${items.join(", ")}]`;
  }
  if (isRecord(value)) {
    return sizeOf(value) === 0 ? "{}" : undefined;
  }
  return JSON.stringify(value);
}

/** The formatter breaks a list of two or more lists, or of two or more objects, with 2 items up. */
function alwaysBreaks(items: readonly unknown[]): boolean {
  return (
    items.length > 1 &&
    (items.every((item) => Array.isArray(item) && item.length > 1) ||
      items.every((item) => isRecord(item) && sizeOf(item) > 1))
  );
}

/**
 * A value as the formatter of the repo writes it. `lead` is the number of characters before the
 * value on its line, and `trail` the number after it.
 */
function printed(value: unknown, indent: string, lead: number, trail: number): string {
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    const flat = oneLine(value);
    if (flat !== undefined && !alwaysBreaks(value) && lead + flat.length + trail <= PRINT_WIDTH) {
      return flat;
    }
    const items = value.map(
      (item, index) =>
        `${inner}${printed(item, inner, inner.length, index === value.length - 1 ? 0 : 1)}`,
    );
    return `[\n${items.join(",\n")}\n${indent}]`;
  }
  if (isRecord(value) && sizeOf(value) > 0) {
    const entries = Object.entries(value);
    const lines = entries.map(([key, item], index) => {
      const start = `${inner}${quoted(key)}: `;
      return `${start}${printed(item, inner, start.length, index === entries.length - 1 ? 0 : 1)}`;
    });
    return `{\n${lines.join(",\n")}\n${indent}}`;
  }
  return oneLine(value) ?? "{}";
}

/**
 * The text of a file of the focus reference: JSON in ASCII, as the formatter of the repo keeps
 * it, so that the import writes the same bytes at each run with no formatter step.
 */
export function focusText(value: unknown): string {
  return `${printed(value, "", 0, 0)}\n`;
}

/** The rows of a block as cells. */
export type FocusBlockCells = {
  readonly site: FocusSite;
  /** The row of the screen of the first row, from 0. */
  readonly y: number;
  /** The first column of the cells of the mod, and their number: the same in each row. */
  readonly x: number;
  readonly width: number;
  /** Each row is the full row of the screen: one cell for each column. */
  readonly rows: readonly (readonly FocusRowCell[])[];
};

/** A state of the focus reference with each row as cells. */
export type FocusState = Omit<FocusStateFile, "blocks"> & {
  readonly blocks: readonly FocusBlockCells[];
};

function blockCells(block: FocusBlock, file: FocusStateFile): FocusBlockCells {
  const { columns } = file.screen;
  const rows = block.rows.map((runs, index) => {
    const cells = decodeFocusRow(runs);
    if (cells.length !== columns) {
      throw new Error(
        `${file.id}: row ${block.y + index} has ${cells.length} cells, and the screen has ${columns} columns`,
      );
    }
    return cells;
  });
  const [first = []] = rows;
  const x = first.findIndex((cell) => cell !== null);
  const end = first.findLastIndex((cell) => cell !== null);
  for (const [index, row] of rows.entries()) {
    const hasSameColumns = row.every(
      (cell, column) => (cell !== null) === (column >= x && column <= end),
    );
    if (x === -1 || !hasSameColumns) {
      throw new Error(
        `${file.id}: row ${block.y + index} does not have the cells of the mod in columns ${x} to ${end}`,
      );
    }
  }
  return { site: block.site, y: block.y, x, width: end - x + 1, rows };
}

/** A state file with each row of each block as the full row of the screen. */
export function focusStateCells(file: FocusStateFile): FocusState {
  return { ...file, blocks: file.blocks.map((block) => blockCells(block, file)) };
}

/** The placeholder character of a picture cell (kitty graphics). */
const PICTURE_CHAR = "\u{10EEEE}";
/** The marks of the columns of a picture, from column 0 (the kitty placeholder rules). */
const PICTURE_COLUMN_MARKS = ["\u{305}", "\u{30D}"];

/**
 * The picture that a cell shows, and the column of the cell in the picture. The color of a
 * picture cell is the id of its picture in hex, and its second mark is its column. It gives
 * `undefined` for a cell that is no picture cell.
 */
export function pictureOf(
  state: Pick<FocusStateFile, "pictures">,
  cell: FocusRowCell,
): { picture: FocusCorner; column: number } | undefined {
  const [char, , columnMark = ""] = [...(cell?.char ?? "")];
  if (char !== PICTURE_CHAR) {
    return undefined;
  }
  const id = Number.parseInt((cell?.fg ?? "").slice(1), 16);
  const picture = state.pictures.find((entry) => entry.id === id)?.picture;
  const column = PICTURE_COLUMN_MARKS.indexOf(columnMark);
  if (picture === undefined || column === -1) {
    throw new Error(`a picture cell with no picture of its state: ${cell?.fg ?? ""}`);
  }
  return { picture, column };
}

const REPO_ROOT = path.resolve(import.meta.dir, "../../..");

/** The id of each state of the repo, in the order of the names. */
export function focusStateIds(root: string = REPO_ROOT): string[] {
  return readdirSync(path.join(root, FOCUS_STATES))
    .filter((name) => name.endsWith(".json"))
    .map((name) => name.replace(/\.json$/u, ""))
    .toSorted();
}

/** A state of the repo, with each row as cells: the cells of the frozen prototype. */
export function loadFocusState(id: string, root: string = REPO_ROOT): FocusState {
  const text = readFileSync(path.join(root, FOCUS_STATES, `${id}.json`), "utf-8");
  return focusStateCells(JSON.parse(text) as FocusStateFile);
}

/**
 * A state of the repo as the build draws it: each code of a shape that DEC-202 moved out of
 * plane 16 is its new code. A test that compares the build with a state reads the state here.
 */
export function loadReferenceState(id: string, root: string = REPO_ROOT): FocusState {
  const state = loadFocusState(id, root);
  return {
    ...state,
    blocks: state.blocks.map((block) => ({
      ...block,
      rows: block.rows.map((row) =>
        row.map((cell) => (cell === null ? cell : { ...cell, char: movedText(cell.char) })),
      ),
    })),
  };
}
