// The copy code rule of SPEC-010 R5.3 (DEC-159, DEC-172). The statusline font holds a copy of
// each icon of the Nerd Font at a code of its own in plane 16, so the terminal sends only that
// range to the statusline font. The mod uses the rule to draw a copy; the font build uses it to
// place each copy. Plain code with no import: no `node:`, no `Bun`, no mods API (RES-288).

// The first code of the `md` set of Nerd Fonts: U+F0001 to U+F1AF0 in release 3.5.1.
const MD_SET_START = 0xf_00_00;
const LAST_PLANE_15_CODE = 0xf_ff_ff;
// The `md` copies start at U+104000, so the codes of the icons of today (U+100010 to U+10001A)
// stay free (RES-291 B3). An `md` code from U+FA000 gets a copy code from U+10E000, where the
// other copies are; `copyCodes` finds that.
const MD_COPY_START = 0x10_40_00;
const OTHER_COPY_START = 0x10_00_00;
// The source code modulo 0x10000 keeps its last 4 hex digits.
const PLANE_SIZE = 0x1_00_00;
const LAST_CODE = 0x10_ff_ff;

function codeText(code: number): string {
  return `U+${code.toString(16).toUpperCase().padStart(4, "0")}`;
}

/** The copy code of the icon at the source code `source` of the Nerd Font. */
export function copyCode(source: number): number {
  const start =
    source >= MD_SET_START && source <= LAST_PLANE_15_CODE ? MD_COPY_START : OTHER_COPY_START;
  const copy = start + (source % PLANE_SIZE);
  if (copy > LAST_CODE) {
    throw new RangeError(`${codeText(source)} gets no copy code: U+10FFFF is the last code`);
  }
  return copy;
}

/**
 * Each source code with its copy code, in the order of the first time each source code comes.
 * Throws when two source codes get the same copy code, or a copy gets the code of a shape.
 */
export function copyCodes(
  sources: Iterable<number>,
  shapes: Iterable<number>,
): Map<number, number> {
  const shapeCodes = new Set(shapes);
  const copies = new Map<number, number>();
  const sourceOfCopy = new Map<number, number>();
  for (const source of sources) {
    if (copies.has(source)) {
      continue;
    }
    const copy = copyCode(source);
    const other = sourceOfCopy.get(copy);
    if (other !== undefined) {
      throw new Error(
        `${codeText(other)} and ${codeText(source)} both get the copy code ${codeText(copy)}`,
      );
    }
    if (shapeCodes.has(copy)) {
      throw new Error(
        `${codeText(source)} gets the copy code ${codeText(copy)}, which is the code of a shape`,
      );
    }
    copies.set(source, copy);
    sourceOfCopy.set(copy, source);
  }
  return copies;
}
