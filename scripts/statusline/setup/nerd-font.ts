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
 *
 *   bun scripts/statusline/setup/nerd-font.ts download <folder> [--dry-run]
 *
 * download gets GoogleSansCode.tar.xz of release 3.5.1 from the releases of Nerd Fonts on GitHub,
 * checks its SHA-256 against the hash in this file before the extract, and extracts the normal and
 * Mono files and OFL.txt with the tar of the system into <folder>, such as
 * $CLAUDE_PLUGIN_DATA/nerd-fonts/3.5.1. It does not install them: the build reads them there. It
 * answers { result, release, url, sha256, folder, styles }: "downloaded"; "present" (the folder
 * holds the fonts of the release already; no download); or "would-download" (--dry-run: no
 * request, nothing written). Exit 0 for these, 1 with result "error" when the download or the
 * check stops (nothing stays behind), 2 for a usage error.
 */
import type { Dirent } from "node:fs";
import { lstat, mkdir, mkdtemp, readdir, realpath, rename, rm, rmdir } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { nameRecordsOf } from "../font/output";
import { compareVersions } from "./checks";
import { commandOutput } from "./command";

/** The oldest Nerd Fonts release with Google Sans Code and U+EC7D (DEC-122, RES-274). */
export const MINIMUM_RELEASE = "3.5.0";
/** The family of the normal files of the source Nerd Font (name ID 16). */
const SOURCE_FAMILY = "GoogleSansCode Nerd Font";
const MONO_FAMILY = `${SOURCE_FAMILY} Mono`;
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

/** The folder where the setup installs the font Brain: the first folder of nerdFontFolders. */
export function fontInstallFolder(
  platform: NodeJS.Platform,
  env: Record<string, string | undefined>,
  home: string,
): string {
  return nerdFontFolders(platform, env, home)[0] as string;
}

/**
 * The font files that `fc-list` gives with Google Sans Code in their family; none without
 * fontconfig. Source: https://www.freedesktop.org/software/fontconfig/fontconfig-user.html
 */
export async function fcListFiles(): Promise<string[]> {
  const output = await commandOutput(["fc-list", "--format", "%{file}\t%{family}\n"]);
  return (output ?? "")
    .split("\n")
    .map((line) => line.split("\t"))
    .filter(([file, families]) => file && families?.includes("GoogleSansCode"))
    .map(([file]) => file as string);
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
  if (!names || !family?.startsWith(SOURCE_FAMILY)) {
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
  const current = (font: FontFile): font is FontFile & { release: string } =>
    font.release !== null && compareVersions(font.release, MINIMUM_RELEASE) >= 0;
  const styles = new Map<string, NerdFontStyle>();
  for (const mono of fonts.filter(current).filter((font) => font.family === MONO_FAMILY)) {
    const { release } = mono;
    const normal = fonts.find(
      (font) =>
        font.family === SOURCE_FAMILY && font.style === mono.style && font.release === release,
    );
    const best = styles.get(mono.style);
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

// ------------------------------------------------------------------------------- download --

export type DownloadSource = { release: string; url: string; sha256: string };

/**
 * The release that the setup downloads, the address of its archive and the SHA-256 of that archive
 * (R11.5). The hash is the one in SHA-256.txt of the release, and the hash of the archive that
 * RES-274 part 5 downloaded. A fixed hash in the code is a stronger check than SHA-256.txt from the
 * same server as the archive.
 */
export const NERD_FONTS_DOWNLOAD: DownloadSource = {
  release: "3.5.1",
  url: "https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/GoogleSansCode.tar.xz",
  sha256: "b5a2a79b6ac0f021049c63b67bb42a1dcf81d5bc4e447fc6205c79d969605f42",
};
/** The largest archive that the download takes. The archive of 3.5.1 has 2894120 bytes. */
const MAX_ARCHIVE_BYTES = 16 * 1024 * 1024;
const DOWNLOAD_TIMEOUT_MS = 120_000;
/**
 * The members that the extract takes: the normal and Mono files of each style and the license
 * files. The Propo files are not necessary for the build.
 */
const WANTED_MEMBER = /^(?:GoogleSansCodeNerdFont(?:Mono)?-[A-Za-z]+\.ttf|OFL\.txt|README\.md)$/u;

/** A download or an extract that stopped. It leaves no file behind. */
export class NerdFontDownloadError extends Error {
  override name = "NerdFontDownloadError";
}

export type DownloadAnswer = DownloadSource & {
  result: "downloaded" | "present" | "would-download";
  folder: string;
  styles: NerdFontStyle[];
};
export type DownloadOptions = {
  source?: DownloadSource;
  dryRun?: boolean;
  maxBytes?: number;
};

/**
 * The members of the archive that the extract takes. Each member of the archive of Nerd Fonts is in
 * its top folder, so a member with a folder in its name stops the extract: an absolute path or a
 * parent folder can write outside the target. A name that occurs two times stops it too: a link
 * and then a file of the same name could write through the link.
 */
export function archiveMembers(names: string[]): string[] {
  const members: string[] = [];
  for (const name of names.filter((line) => line !== "")) {
    if (path.isAbsolute(name) || name.includes("/") || name.includes("\\")) {
      throw new NerdFontDownloadError(
        `the archive has the member "${name}" outside its top folder`,
      );
    }
    if (members.includes(name)) {
      throw new NerdFontDownloadError(`the archive has the member "${name}" two times`);
    }
    if (WANTED_MEMBER.test(name)) {
      members.push(name);
    }
  }
  if (!members.some((name) => name.endsWith(".ttf"))) {
    throw new NerdFontDownloadError("the archive has no font file of Google Sans Code Nerd Font");
  }
  return members;
}

/** Runs the tar of the system with no shell, and gives its output. */
async function tar(args: string[]): Promise<string> {
  try {
    const child = Bun.spawn(["tar", ...args], { stdout: "pipe", stderr: "pipe", stdin: "ignore" });
    const [output, errors, code] = await Promise.all([
      new Response(child.stdout).text(),
      new Response(child.stderr).text(),
      child.exited,
    ]);
    if (code !== 0) {
      throw new NerdFontDownloadError(`tar ${args[0]} stopped with code ${code}: ${errors.trim()}`);
    }
    return output;
  } catch (error) {
    if (error instanceof NerdFontDownloadError) {
      throw error;
    }
    throw new NerdFontDownloadError(`the setup cannot start tar: ${(error as Error).message}`);
  }
}

/** Downloads the archive into `file` and gives its SHA-256 in hex. */
async function fetchArchive(source: DownloadSource, file: string, maxBytes: number) {
  const response = await fetch(source.url, {
    redirect: "follow",
    signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS),
  }).catch((error: Error) => {
    throw new NerdFontDownloadError(`the download of ${source.url} failed: ${error.message}`);
  });
  if (!response.ok || !response.body) {
    throw new NerdFontDownloadError(
      `the download of ${source.url} failed: HTTP ${response.status}`,
    );
  }
  const tooLarge = () =>
    new NerdFontDownloadError(`the archive at ${source.url} is larger than ${maxBytes} bytes`);
  if (Number(response.headers.get("content-length") ?? 0) > maxBytes) {
    await response.body.cancel();
    throw tooLarge();
  }
  const hasher = new Bun.CryptoHasher("sha256");
  const writer = Bun.file(file).writer();
  let size = 0;
  try {
    for await (const chunk of response.body) {
      size += chunk.length;
      if (size > maxBytes) {
        throw tooLarge();
      }
      hasher.update(chunk);
      writer.write(chunk);
    }
  } finally {
    await writer.end();
  }
  return hasher.digest("hex");
}

/**
 * Downloads the archive of Google Sans Code Nerd Font into a temporary folder beside `folder`,
 * checks its SHA-256 before the extract, extracts the members of archiveMembers with the tar of the
 * system (RES-274 part 5: Bun cannot read .tar.xz) and moves them to `folder`. A folder that
 * already holds the fonts of the release gives "present" with no download.
 */
export async function downloadNerdFont(
  folder: string,
  options: DownloadOptions = {},
): Promise<DownloadAnswer> {
  const source = options.source ?? NERD_FONTS_DOWNLOAD;
  const answer = { ...source, folder };
  const existing = await readdir(folder).catch(() => null);
  if (existing !== null && existing.length > 0) {
    const { styles } = await findNerdFont({ folders: [folder] });
    const present = styles.filter((style) => style.release === source.release);
    if (present.length > 0) {
      return { ...answer, result: "present", styles: present };
    }
    throw new NerdFontDownloadError(
      `${folder} is not empty, and it holds no Google Sans Code Nerd Font ${source.release}`,
    );
  }
  if (options.dryRun) {
    return { ...answer, result: "would-download", styles: [] };
  }
  const parent = path.dirname(folder);
  await mkdir(parent, { recursive: true });
  // The temporary folder is on the volume of the target, so that the last step is a rename.
  const work = await mkdtemp(path.join(parent, ".brain-nerd-font-"));
  try {
    const archive = path.join(work, path.basename(new URL(source.url).pathname));
    const sha256 = await fetchArchive(source, archive, options.maxBytes ?? MAX_ARCHIVE_BYTES);
    if (sha256 !== source.sha256) {
      throw new NerdFontDownloadError(
        `the archive from ${source.url} has the SHA-256 ${sha256}. Its SHA-256 is not ${source.sha256}, so the setup does not extract it`,
      );
    }
    const listing = await tar(["-tJf", archive]);
    const members = archiveMembers(listing.split("\n"));
    const files = path.join(work, "files");
    await mkdir(files);
    await tar(["-xJf", archive, "--no-same-owner", "-C", files, ...members]);
    for (const name of await readdir(files)) {
      const info = await lstat(path.join(files, name));
      if (!info.isFile() || !members.includes(name)) {
        throw new NerdFontDownloadError(`the archive member ${name} is not a plain file`);
      }
    }
    if (existing !== null) {
      await rmdir(folder);
    }
    await rename(files, folder);
  } finally {
    await rm(work, { recursive: true, force: true });
  }
  const { styles } = await findNerdFont({ folders: [folder] });
  return { ...answer, result: "downloaded", styles };
}

// -------------------------------------------------------------------------------- command --

const USAGE =
  "bun scripts/statusline/setup/nerd-font.ts find [--dir <folder>]... [--dry-run] | download <folder> [--dry-run]";

type Command =
  | { name: "find"; dirs: string[] }
  | { name: "download"; folder: string; dryRun: boolean };

/** The command of the command line, or a usage message. */
function parseArgs([name = "", ...flags]: string[]): Command | string {
  const dryRun = flags.includes("--dry-run");
  const rest = flags.filter((flag) => flag !== "--dry-run");
  if (name === "download") {
    const [folder] = rest;
    return rest.length === 1 && folder && !folder.startsWith("-")
      ? { name, folder: path.resolve(folder), dryRun }
      : "download needs one folder";
  }
  if (name !== "find") {
    return `unknown command: ${name}`;
  }
  const dirs: string[] = [];
  for (let index = 0; index < rest.length; index += 2) {
    const value = rest[index + 1];
    if (rest[index] !== "--dir" || value === undefined) {
      return `unknown flag or flag with no value: ${rest[index]}`;
    }
    dirs.push(path.resolve(value));
  }
  return { name, dirs };
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[]): Promise<number> {
  const command = parseArgs(argv);
  if (typeof command === "string") {
    console.log(JSON.stringify({ result: "usage", message: command, usage: USAGE }));
    return 2;
  }
  if (command.name === "find") {
    const answer = await findNerdFont({
      folders: [...nerdFontFolders(process.platform, process.env, homedir()), ...command.dirs],
      fcList: process.platform === "linux" ? fcListFiles : undefined,
    });
    console.log(JSON.stringify(answer, null, 2));
    return 0;
  }
  try {
    const answer = await downloadNerdFont(command.folder, { dryRun: command.dryRun });
    console.log(JSON.stringify(answer, null, 2));
    return 0;
  } catch (error) {
    // A file system error, such as a folder that the person cannot write, also gives a JSON answer.
    if (!(error instanceof NerdFontDownloadError) && !(error as NodeJS.ErrnoException).code) {
      throw error;
    }
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", folder: command.folder, message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
