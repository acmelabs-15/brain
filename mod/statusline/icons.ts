// The icon lookup of SPEC-010 R5 (DEC-159, DEC-172): the name list of Nerd Fonts, the code form
// of an icon value, and the record of the codes that the font build copied (R10.6). The texts
// come in as arguments; `api.ts` reads the two files with `$.fs.read`.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** The name list of Nerd Fonts: the code of each name, and the set of all codes (R5.2). */
export type NameList = {
  readonly codeOfName: ReadonlyMap<string, number>;
  readonly codes: ReadonlySet<number>;
};

// A line of the name list: a name with its `nf-` prefix, one space, 4 or 5 lowercase hex digits.
const NAME_LINE = /^(?<name>nf-\S+) (?<code>[0-9a-f]{4,5})$/u;
// A code of the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, in any case (R5.1).
const CODE_VALUE = /^(?:u\+|0x)?(?<digits>[0-9a-f]{4,5})$/iu;

/** Reads the `name code` lines of `data/nerd-font-names.txt`. A `#` line and a wrong line are skipped. */
export function parseNameList(text: string): NameList {
  const codeOfName = new Map<string, number>();
  const codes = new Set<number>();
  for (const line of text.split("\n")) {
    const groups = NAME_LINE.exec(line.trim())?.groups;
    if (groups?.name === undefined || groups.code === undefined) {
      continue;
    }
    const code = Number.parseInt(groups.code, 16);
    codeOfName.set(groups.name, code);
    codes.add(code);
  }
  return { codeOfName, codes };
}

/**
 * The source code of an icon value: a name of the list, or a code of the list in the code form
 * of R5.1. A value that the list does not hold gives `undefined`.
 */
export function iconSource(value: string, names: NameList): number | undefined {
  const named = names.codeOfName.get(value);
  if (named !== undefined) {
    return named;
  }
  const digits = CODE_VALUE.exec(value)?.groups?.digits;
  if (digits === undefined) {
    return undefined;
  }
  const code = Number.parseInt(digits, 16);
  return names.codes.has(code) ? code : undefined;
}

/**
 * The source codes that the font build copied, from the text of `statusline-font.json`. With no
 * record, or a record that it cannot read, it gives `undefined`: the mod then takes each code as
 * present (R5.4).
 */
export function parseFontRecord(text?: string): ReadonlySet<number> | undefined {
  if (text === undefined) {
    return undefined;
  }
  let record: unknown;
  try {
    record = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (typeof record !== "object" || record === null || !("sourceCodes" in record)) {
    return undefined;
  }
  const { sourceCodes } = record;
  if (!Array.isArray(sourceCodes) || !sourceCodes.every((code) => Number.isInteger(code))) {
    return undefined;
  }
  return new Set<number>(sourceCodes);
}
