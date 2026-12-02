// The output of the font build (SPEC-010 R10.6, DEC-158, RES-291 A4): the font file, written to
// a temporary name and renamed, so a terminal never reads a half-written file; the removal of each
// older file of the same family in the font folder, so two files never share the family; and
// statusline-font.json, which tells the mod which icons the font holds (R5.4). The full font
// Brain Mono (R10.5) is a second font file beside Brain, with its own family.

import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";

import { compactFamily, readSourceFont } from "./tables";

/** The file that the mod reads in the data folder of the plugin (R5.4, R10.6). */
export const FONT_INFO = "statusline-font.json";

const TRUETYPE = 0x00_01_00_00;
// The build writes TrueType only, so a CFF font (an .otf that starts with OTTO) counts as no family.
const FONT_FILE = /\.(?:ttf|otf)$/iu;
const TYPOGRAPHIC_FAMILY_ID = 16;
const FAMILY_ID = 1;

/** The content of statusline-font.json. */
export type FontInfo = {
  family: string;
  /** The Nerd Fonts release of the icon source, such as "3.5.1". */
  nerdFonts: string;
  /** The source codes of the Nerd Font that got a copy, in order. */
  sourceCodes: number[];
};

export type FontOutput = FontInfo & {
  bytes: Uint8Array;
  /** The folder of the font file, such as ~/Library/Fonts. */
  fontFolder: string;
  /** The data folder of the plugin (CLAUDE_PLUGIN_DATA). */
  dataFolder: string;
};

/** Writes the content to a temporary name in the folder of `file`, then renames it to `file`. */
async function replaceFile(file: string, content: Uint8Array | string): Promise<void> {
  const folder = path.dirname(file);
  await mkdir(folder, { recursive: true });
  // Not a font name: the font system does not pick up the temporary file.
  const temporary = path.join(folder, `.${path.basename(file)}.${crypto.randomUUID()}.tmp`);
  try {
    await Bun.write(temporary, content);
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

/** The name records of a font file, by name ID; null for an absent record. */
export type NameRecords = (id: number) => string | null;

/**
 * The name records of a TrueType font file, or null for a file that is not a TrueType font. It
 * reads only the table directory and the name table, not the outlines of a large font. A record
 * that cannot be read gives null.
 */
export async function nameRecordsOf(file: string): Promise<NameRecords | null> {
  try {
    const blob = Bun.file(file);
    const top = new DataView(await blob.slice(0, 12).arrayBuffer());
    if (top.byteLength < 12 || top.getUint32(0) !== TRUETYPE) {
      return null;
    }
    const directory = new Uint8Array(await blob.slice(0, 12 + top.getUint16(4) * 16).arrayBuffer());
    const view = new DataView(directory.buffer);
    for (let at = 12; at + 16 <= directory.length; at += 16) {
      if (new TextDecoder().decode(directory.subarray(at, at + 4)) === "name") {
        const offset = view.getUint32(at + 8);
        const length = view.getUint32(at + 12);
        if (offset + length > blob.size) {
          // A damaged or hostile header: no allocation larger than the file.
          return null;
        }
        // The directory and the name table at their places in the file; the rest stays zero.
        const partial = new Uint8Array(offset + length);
        partial.set(directory);
        partial.set(
          new Uint8Array(await blob.slice(offset, offset + length).arrayBuffer()),
          offset,
        );
        const font = readSourceFont(partial, file);
        return (id) => {
          try {
            return font.nameRecord(id);
          } catch {
            return null;
          }
        };
      }
    }
    return null;
  } catch {
    // A file that cannot be read as a font has no name records.
    return null;
  }
}

/**
 * The family name of a TrueType font file: the typographic family (name ID 16), else the family
 * (name ID 1). Null for a file that is not a TrueType font or has no such name.
 */
export async function familyOf(file: string): Promise<string | null> {
  const names = await nameRecordsOf(file);
  return names ? (names(TYPOGRAPHIC_FAMILY_ID) ?? names(FAMILY_ID)) : null;
}

/** True when the two paths name one file, also on a disk that ignores letter case. */
async function sameFile(a: string, b: { ino: number; dev: number }): Promise<boolean> {
  const { ino, dev } = await stat(a);
  return ino === b.ino && dev === b.dev;
}

/** Removes each font file of `family` in `folder` other than `keep`, and gives their paths. */
async function removeOlderFonts(folder: string, family: string, keep: string): Promise<string[]> {
  const kept = await stat(keep);
  const removed: string[] = [];
  for (const name of await readdir(folder)) {
    const file = path.join(folder, name);
    if (
      FONT_FILE.test(name) &&
      (await familyOf(file)) === family &&
      !(await sameFile(file, kept))
    ) {
      await rm(file, { force: true });
      removed.push(file);
    }
  }
  return removed;
}

/**
 * Saves a built font as its family name with no spaces and `.ttf`, such as `Brain.ttf` and
 * `BrainMono.ttf`, in the font folder, and removes each older file of the same family there. A
 * file of another family stays: Brain and Brain Mono each have their own file (R10.6).
 */
export async function saveFontFile({
  bytes,
  fontFolder,
  family,
}: {
  bytes: Uint8Array;
  fontFolder: string;
  family: string;
}): Promise<{ file: string; removed: string[] }> {
  const file = path.join(fontFolder, `${compactFamily(family)}.ttf`);
  await replaceFile(file, bytes);
  return { file, removed: await removeOlderFonts(fontFolder, family, file) };
}

/**
 * Saves the statusline font as `<family>.ttf` in the font folder, removes each older file of the
 * same family there, and writes statusline-font.json into the data folder (R10.6).
 */
export async function saveStatuslineFont({
  bytes,
  fontFolder,
  dataFolder,
  family,
  nerdFonts,
  sourceCodes,
}: FontOutput): Promise<{ file: string; infoFile: string; removed: string[] }> {
  const { file, removed } = await saveFontFile({ bytes, fontFolder, family });
  const infoFile = path.join(dataFolder, FONT_INFO);
  const info: FontInfo = { family, nerdFonts, sourceCodes };
  await replaceFile(infoFile, `${JSON.stringify(info)}\n`);
  return { file, infoFile, removed };
}
