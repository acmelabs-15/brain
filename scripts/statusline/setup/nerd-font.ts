/**
 * The Nerd Font step of the statusline setup (SPEC-010 R11.5): find an installed Google Sans Code
 * Nerd Font of Nerd Fonts 3.5.0 or newer, or download release 3.5.1. The font build reads two files
 * of one style: the Mono file for the metrics and the normal file for the icons (R10.2).
 *
 *   bun scripts/statusline/setup/nerd-font.ts find [--dir <folder>]... [--dry-run]
 *
 * find looks in the font folders of the platform (macOS: ~/Library/Fonts, /Library/Fonts; Linux:
 * the files that `fc-list` gives, ~/.local/share/fonts and ~/.fonts) and in each --dir. It reads
 * the name table of each file: the family (name ID 16, else 1), the style (17, else 2) and the
 * release in the version string (5), such as "Version 7.001;Nerd Fonts 3.5.1" (RES-274 part 5).
 * It answers { result: "found" | "none", styles, older } and exits 0. Each style has its release
 * and the two files; older lists the files of a release before 3.5.0. find writes nothing.
 */
import type { Dirent } from "node:fs";
import { readdir, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { nameRecordsOf } from "../font/output";
import { compareVersions } from "./checks";

/** The oldest Nerd Fonts release with Google Sans Code and U+EC7D (DEC-122, RES-274). */
export const MINIMUM_RELEASE = "3.5.0";
const FAMILY = "GoogleSansCode Nerd Font";
const MONO_FAMILY = `${FAMILY} Mono`;
const RELEASE = /Nerd Fonts (?<release>\d+\.\d+\.\d+)/u;
/** A file of the font, by its name in the archive of Nerd Fonts. */
const FONT_FILE = /^GoogleSansCode.*\.ttf$/iu;
/** The depth of subfolders that find reads, such as ~/Library/Fonts/GoogleSansCodeNF. */
const MAX_DEPTH = 3;
const NAME = { family: 1, style: 2, version: 5, typographicFamily: 16, typographicStyle: 17 };

/** One style of the font: the Mono file for the metrics, the normal file for the icons. */
export type NerdFontStyle = { style: string; release: string; terminal: string; icons: string };
/** A file of the font from a release before 3.5.0, or with no release in its version string. */
export type OlderFile = { file: string; release: string | null };
export type FindAnswer = {
  result: "found" | "none";
  styles: NerdFontStyle[];
  older: OlderFile[];
};
export type FindOptions = {
  folders: string[];
  /** The font files that fontconfig knows (Linux). */
  fcList?: () => Promise<string[]>;
};

type FontFile = { file: string; family: string; style: string; release: string | null };

/** The folders where find looks on a platform (R11.5, RES-274 part 5). */
export function nerdFontFolders(
  platform: NodeJS.Platform,
  env: Record<string, string | undefined>,
  home: string,
): string[] {
  if (platform === "darwin") {
    return [path.join(home, "Library", "Fonts"), "/Library/Fonts"];
  }
  // fontconfig reads $XDG_DATA_HOME/fonts, and ~/.local/share/fonts when it is not set. A relative
  // path is not valid there. Source: https://specifications.freedesktop.org/basedir-spec/latest/
  const dataHome = env.XDG_DATA_HOME;
  const data =
    dataHome && path.isAbsolute(dataHome) ? dataHome : path.join(home, ".local", "share");
  return [path.join(data, "fonts"), path.join(home, ".fonts")];
}

/** The font files that `fc-list` gives with Google Sans Code in their family; none without it. */
export async function fcListFiles(): Promise<string[]> {
  try {
    // Source: https://www.freedesktop.org/software/fontconfig/fontconfig-user.html (fc-list, FORMAT)
    const child = Bun.spawn(["fc-list", "--format", "%{file}\t%{family}\n"], {
      stdout: "pipe",
      stderr: "ignore",
      stdin: "ignore",
    });
    const [output, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    if (code !== 0) {
      return [];
    }
    return output
      .split("\n")
      .map((line) => line.split("\t"))
      .filter(([file, families]) => file && families?.includes("GoogleSansCode"))
      .map(([file]) => file as string);
  } catch {
    // No fontconfig: the folders alone.
    return [];
  }
}

/** The paths of the font files under `folder`, to MAX_DEPTH; none for an absent folder. */
async function fontFilesIn(folder: string, depth = 0): Promise<string[]> {
  const entries: Dirent[] = await readdir(folder, { withFileTypes: true }).catch(() => []);
  const files: string[] = [];
  for (const entry of entries) {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory() && depth < MAX_DEPTH) {
      files.push(...(await fontFilesIn(file, depth + 1)));
    } else if ((entry.isFile() || entry.isSymbolicLink()) && FONT_FILE.test(entry.name)) {
      files.push(file);
    }
  }
  return files;
}

/** The names of a file of the font, or null for a file of another font or no font. */
async function readFontFile(file: string): Promise<FontFile | null> {
  const names = await nameRecordsOf(file);
  const family = names && (names(NAME.typographicFamily) ?? names(NAME.family));
  if (!names || !family?.startsWith(FAMILY)) {
    return null;
  }
  return {
    file,
    family,
    style: names(NAME.typographicStyle) ?? names(NAME.style) ?? "Regular",
    release: RELEASE.exec(names(NAME.version) ?? "")?.groups?.release ?? null,
  };
}

/** Regular first, then the other styles by name. */
function styleOrder(a: NerdFontStyle, b: NerdFontStyle): number {
  if ((a.style === "Regular") !== (b.style === "Regular")) {
    return a.style === "Regular" ? -1 : 1;
  }
  return a.style.localeCompare(b.style);
}

/** Finds each style of Google Sans Code Nerd Font 3.5.0 or newer (R11.5). */
export async function findNerdFont({ folders, fcList }: FindOptions): Promise<FindAnswer> {
  const inFolders = await Promise.all(folders.map((folder) => fontFilesIn(folder)));
  const candidates = [...inFolders.flat(), ...((await fcList?.()) ?? [])];
  const seen = new Set<string>();
  const fonts: FontFile[] = [];
  for (const candidate of candidates) {
    const real = await realpath(candidate).catch(() => null);
    if (real === null || seen.has(real)) {
      continue;
    }
    seen.add(real);
    const font = await readFontFile(candidate);
    if (font) {
      fonts.push(font);
    }
  }
  const current = (font: FontFile) =>
    font.release !== null && compareVersions(font.release, MINIMUM_RELEASE) >= 0;
  const styles = new Map<string, NerdFontStyle>();
  for (const mono of fonts.filter((font) => current(font) && font.family === MONO_FAMILY)) {
    const normal = fonts.find(
      (font) =>
        font.family === FAMILY && font.style === mono.style && font.release === mono.release,
    );
    const best = styles.get(mono.style);
    const release = mono.release as string;
    if (normal && (!best || compareVersions(release, best.release) > 0)) {
      styles.set(mono.style, {
        style: mono.style,
        release,
        terminal: mono.file,
        icons: normal.file,
      });
    }
  }
  const found = [...styles.values()].toSorted(styleOrder);
  return {
    result: found.length > 0 ? "found" : "none",
    styles: found,
    older: fonts.filter((font) => !current(font)).map(({ file, release }) => ({ file, release })),
  };
}

const USAGE = "bun scripts/statusline/setup/nerd-font.ts find [--dir <folder>]... [--dry-run]";

/** The --dir folders of the command line, or a usage message. */
function dirsFromArgs(flags: string[]): string[] | string {
  const dirs: string[] = [];
  for (let index = 0; index < flags.length; index += 1) {
    const flag = flags[index];
    if (flag === "--dry-run") {
      continue;
    }
    const value = flags[index + 1];
    if (flag !== "--dir" || value === undefined) {
      return `unknown flag or flag with no value: ${flag}`;
    }
    dirs.push(path.resolve(value));
    index += 1;
  }
  return dirs;
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[]): Promise<number> {
  const [command = "", ...flags] = argv;
  const dirs = dirsFromArgs(flags);
  if (command !== "find" || typeof dirs === "string") {
    const message = typeof dirs === "string" ? dirs : `unknown command: ${command}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  const answer = await findNerdFont({
    folders: [...nerdFontFolders(process.platform, process.env, homedir()), ...dirs],
    fcList: process.platform === "linux" ? fcListFiles : undefined,
  });
  console.log(JSON.stringify(answer, null, 2));
  return 0;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
