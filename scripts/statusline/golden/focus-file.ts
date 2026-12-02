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

const isMark = (char: string): boolean => /^[\u{300}-\u{36F}]$/u.test(char);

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
