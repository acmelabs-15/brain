/**
 * The font install of the statusline setup (SPEC-010 R11.6, DEC-158, DEC-211). The setup in
 * skills/setup-brain starts this script after the person says yes, with the two files of one style
 * that `nerd-font.ts` found or downloaded.
 *
 *   bun scripts/statusline/setup/install-font.ts install <terminal.ttf> <icons.ttf> [--data-dir <dir>] [--iterm2] [--timeout <seconds>] [--dry-run]
 *   bun scripts/statusline/setup/install-font.ts wait [--timeout <seconds>] [--dry-run]
 *
 * install builds the statusline font `Brain` (R10) into the font folder of the person on macOS,
 * ~/Library/Fonts. The build writes Brain.ttf through a temporary name and a rename, removes each
 * older file of the family Brain there, and writes statusline-font.json into the data folder
 * (--data-dir, else CLAUDE_PLUGIN_DATA). Last, it waits until Core Text, the font system of macOS,
 * gives the new file for the family Brain. The setup changes a terminal config only after that
 * (R11.6, RES-291 A2): a Ghostty window that looks for the font too early keeps "not found" for
 * its lifetime.
 *
 * With --iterm2, the person picked iTerm2 (R11.5, DEC-219). iTerm2 takes the two round ends of a
 * pill from the font of the `terminal` file, and it finds a font only when macOS has it. So after
 * Brain, install asks the font system for the family of that file. With no file of the family, as
 * after a download of the setup, it copies the `terminal` file into the font folder and waits
 * until the font system gives it. A file of that name that is there already stays as it is. The
 * answer says what happened in nerdFont: { result: "present" | "installed" | "timeout" |
 * "would-install", file }. With no --iterm2, nerdFont is null and no such file is written.
 *
 * wait does only the last step, for the file Brain.ttf in the font folder.
 *
 * The answer of install: { result, file, infoFile, removed, seen, waitedMs, nerdFonts, nerdFont,
 * message }.
 * result is "installed", "would-install" (--dry-run: the build runs in memory
 * and nothing is written) or "timeout" (the font system does not give the new file; the setup must
 * not change a terminal config). seen lists the files that the font system gave for Brain at the
 * last ask. The answer of wait: { result: "found" | "timeout", file, seen, waitedMs }. Exit 0 for
 * "installed", "would-install" and "found"; 1 for "timeout" and for "error" (the build or a write
 * stopped); 2 for a usage error.
 */
import { constants, copyFile, readdir, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { buildStatuslineFontWithIcons } from "../font/build";
import { NAME_LIST, nameListCodes } from "../font/names";
import { familyOf, saveStatuslineFont } from "../font/output";
import { FontBuildError, readSourceFont } from "../font/tables";
import type { SourceFont } from "../font/tables";
import { commandOutput } from "./command";
import { FAMILY } from "./font-map";
import { fontInstallFolder } from "./nerd-font";

const DEFAULT_TIMEOUT_MS = 30_000;
const DEFAULT_INTERVAL_MS = 500;

/** The files that the font system gives for a family. */
export type FontFinder = (family: string) => Promise<string[]>;

/**
 * Core Text through JavaScript for Automation, which macOS has built in: the file of each font
 * that matches the family. The family is an argument of run(), never a part of the script text.
 * Sources: https://developer.apple.com/documentation/coretext/ctfontdescriptorcreatematchingfontdescriptors(_:_:)
 * https://developer.apple.com/documentation/coretext/kctfonturlattribute and the ObjC bridge of
 * https://developer.apple.com/library/archive/releasenotes/InterapplicationCommunication/RN-JavaScriptForAutomation/Articles/OSX10-10.html
 */
const CORE_TEXT_FIND = `
ObjC.import("CoreText");
ObjC.import("Foundation");
ObjC.bindFunction("CTFontDescriptorCreateWithAttributes", ["id", ["id"]]);
ObjC.bindFunction("CTFontDescriptorCreateMatchingFontDescriptors", ["id", ["id", "id"]]);
ObjC.bindFunction("CTFontDescriptorCopyAttribute", ["id", ["id", "id"]]);
function run(argv) {
  const familyKey = ObjC.castRefToObject($.kCTFontFamilyNameAttribute);
  const urlKey = ObjC.castRefToObject($.kCTFontURLAttribute);
  const wanted = $.NSDictionary.dictionaryWithObjectForKey($(argv[0]), familyKey);
  const matches = $.CTFontDescriptorCreateMatchingFontDescriptors(
    $.CTFontDescriptorCreateWithAttributes(wanted),
    $.NSSet.setWithObject(familyKey),
  );
  const files = [];
  for (let index = 0; !matches.isNil() && index < matches.count; index += 1) {
    const url = $.CTFontDescriptorCopyAttribute(matches.objectAtIndex(index), urlKey);
    if (!url.isNil()) {
      files.push(url.path.js);
    }
  }
  return JSON.stringify(files);
}
`;

/** The font system of macOS, Core Text: the files that it gives for a family. */
export const systemFontFiles: FontFinder = async (family) => {
  const text = await commandOutput(["osascript", "-l", "JavaScript", "-e", CORE_TEXT_FIND, family]);
  return text === null ? [] : (JSON.parse(text) as string[]);
};

export type WaitOptions = { timeoutMs?: number; intervalMs?: number };
export type WaitAnswer = { found: boolean; seen: string[]; waitedMs: number };

/** The real path of a file, or the path itself when it is absent. */
function real(file: string): Promise<string> {
  return realpath(file).catch(() => file);
}

/** Asks the font system for the family until it gives `file`, or until the timeout. */
export async function waitForFont(
  file: string,
  find: FontFinder,
  { timeoutMs = DEFAULT_TIMEOUT_MS, intervalMs = DEFAULT_INTERVAL_MS }: WaitOptions = {},
  family = FAMILY,
): Promise<WaitAnswer> {
  const wanted = await real(file);
  const start = performance.now();
  for (;;) {
    const seen = await find(family);
    const seenFiles = await Promise.all(seen.map(real));
    const found = seenFiles.includes(wanted);
    const waitedMs = Math.round(performance.now() - start);
    if (found || waitedMs >= timeoutMs) {
      return { found, seen, waitedMs };
    }
    await Bun.sleep(intervalMs);
  }
}

export type InstallInput = WaitOptions & {
  /** The Mono file of the person's terminal style: the metrics. */
  terminal: string;
  /** The normal file of the same style: the icons. */
  icons: string;
  fontFolder: string;
  dataFolder: string;
  find: FontFinder;
  dryRun?: boolean;
  /** The person picked iTerm2, which takes the round ends of a pill from the `terminal` file. */
  iterm2?: boolean;
};
/**
 * What the install did with the `terminal` file of the Nerd Font, for iTerm2 (DEC-219):
 * "present" (the font system has the font; nothing written), "installed" (the file is in the font
 * folder and the font system gives it), "timeout" (the file is there, and the font system does not
 * give it yet) or "would-install" (--dry-run; nothing written).
 */
export type NerdFontAnswer = {
  result: "present" | "installed" | "timeout" | "would-install";
  file: string;
};
export type InstallAnswer = {
  result: "installed" | "would-install" | "timeout";
  file: string;
  infoFile: string;
  /** The older files of the family Brain that the install removes. */
  removed: string[];
  seen: string[];
  waitedMs: number;
  /** The Nerd Fonts release of the icons. */
  nerdFonts: string;
  /** Null when iTerm2 is not picked, and after a timeout of the font Brain. */
  nerdFont: NerdFontAnswer | null;
  message: string;
};

/** The source font in a file; a missing file stops the build with a message. */
export async function readFont(file: string): Promise<SourceFont> {
  const source = Bun.file(file);
  if (!(await source.exists())) {
    throw new FontBuildError(`no font file at ${file}`);
  }
  return readSourceFont(new Uint8Array(await source.arrayBuffer()), file);
}

/** The files of the family in the folder other than `file`: the install removes them. */
export async function olderFiles(folder: string, file: string, family = FAMILY): Promise<string[]> {
  const names = await readdir(folder).catch(() => []);
  const older: string[] = [];
  for (const name of names.toSorted()) {
    const other = path.join(folder, name);
    if (other !== file && /\.(?:ttf|otf)$/iu.test(name) && (await familyOf(other)) === family) {
      older.push(other);
    }
  }
  return older;
}

/**
 * Installs the `terminal` file of the Nerd Font for iTerm2 (R11.5, DEC-219). iTerm2 finds a font
 * only when macOS has it, and a download of the setup is in no font folder. So when the font
 * system has no file of the family, the file goes into the font folder, and the install waits
 * until the font system gives it. A file of that name that is there already stays as it is.
 */
async function installNerdFont(input: InstallInput): Promise<NerdFontAnswer> {
  const { terminal, fontFolder, find, dryRun, timeoutMs, intervalMs } = input;
  const family = (await familyOf(terminal)) ?? "";
  const [present] = await find(family);
  if (present !== undefined) {
    return { result: "present", file: present };
  }
  const file = path.join(fontFolder, path.basename(terminal));
  if (dryRun) {
    return { result: "would-install", file };
  }
  await copyFile(terminal, file, constants.COPYFILE_EXCL).catch((error: NodeJS.ErrnoException) => {
    if (error.code !== "EEXIST") {
      throw error;
    }
  });
  const wait = await waitForFont(file, find, { timeoutMs, intervalMs }, family);
  return { result: wait.found ? "installed" : "timeout", file };
}

/**
 * Builds and installs the font Brain, then waits until the font system gives it (R11.6). With
 * iTerm2 picked, it then installs the `terminal` file of the Nerd Font where the Mac lacks it.
 */
export async function installFont(input: InstallInput): Promise<InstallAnswer> {
  const { fontFolder, dataFolder, dryRun } = input;
  const built = buildStatuslineFontWithIcons({
    terminal: await readFont(input.terminal),
    icons: await readFont(input.icons),
    sources: nameListCodes(await Bun.file(NAME_LIST).text()),
  });
  const file = path.join(fontFolder, `${FAMILY}.ttf`);
  const answer = {
    file,
    infoFile: path.join(dataFolder, "statusline-font.json"),
    nerdFonts: built.nerdFonts,
  };
  if (dryRun) {
    return {
      ...answer,
      result: "would-install",
      removed: await olderFiles(fontFolder, file),
      seen: [],
      waitedMs: 0,
      nerdFont: input.iterm2 ? await installNerdFont(input) : null,
      message: `The setup would write ${file} and wait until the system finds the font ${FAMILY}.`,
    };
  }
  const saved = await saveStatuslineFont({
    bytes: built.bytes,
    fontFolder,
    dataFolder,
    family: FAMILY,
    nerdFonts: built.nerdFonts,
    sourceCodes: built.sourceCodes,
  });
  const { timeoutMs, intervalMs } = input;
  const wait = await waitForFont(saved.file, input.find, { timeoutMs, intervalMs });
  const seconds = Math.round(wait.waitedMs / 1000);
  return {
    ...answer,
    result: wait.found ? "installed" : "timeout",
    file: saved.file,
    infoFile: saved.infoFile,
    removed: saved.removed,
    seen: wait.seen,
    waitedMs: wait.waitedMs,
    nerdFont: input.iterm2 && wait.found ? await installNerdFont(input) : null,
    message: wait.found
      ? `The system finds the font ${FAMILY} at ${saved.file}.`
      : `The system does not give the font ${FAMILY} at ${saved.file} after ${seconds} seconds, so the setup does not change a terminal config.`,
  };
}

// -------------------------------------------------------------------------------- command --

const USAGE =
  "bun scripts/statusline/setup/install-font.ts install <terminal.ttf> <icons.ttf> [--data-dir <dir>] [--iterm2] [--timeout <seconds>] [--dry-run] | wait [--timeout <seconds>] [--dry-run]";

type Command =
  | {
      name: "install";
      terminal: string;
      icons: string;
      dataFolder: string;
      dryRun: boolean;
      iterm2: boolean;
    }
  | { name: "wait" };
type Parsed = { command: Command; timeoutMs: number };

type Args = { files: string[]; flags: Record<string, string>; dryRun: boolean; iterm2: boolean };

/** The files and the flags of the command line, or a usage message. */
function splitArgs(args: string[]): Args | string {
  const split: Args = { files: [], flags: {}, dryRun: false, iterm2: false };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    const value = args[index + 1];
    if (arg === "--dry-run") {
      split.dryRun = true;
    } else if (arg === "--iterm2") {
      split.iterm2 = true;
    } else if ((arg === "--data-dir" || arg === "--timeout") && value !== undefined) {
      split.flags[arg] = value;
      index += 1;
    } else if (arg.startsWith("-")) {
      return `unknown flag or flag with no value: ${arg}`;
    } else {
      split.files.push(arg);
    }
  }
  return split;
}

/** The command of the command line, or a usage message. */
function parseArgs(
  [name = "", ...args]: string[],
  env: Record<string, string | undefined>,
): Parsed | string {
  const split = splitArgs(args);
  if (typeof split === "string") {
    return split;
  }
  const { files, flags, dryRun, iterm2 } = split;
  const seconds = Number(flags["--timeout"] ?? DEFAULT_TIMEOUT_MS / 1000);
  if (!Number.isFinite(seconds) || seconds < 0) {
    return `the timeout is not a number of seconds: ${flags["--timeout"]}`;
  }
  const timeoutMs = seconds * 1000;
  if (name === "wait") {
    // wait writes nothing, so --dry-run changes nothing; it is accepted as in each setup script.
    return files.length === 0 && !flags["--data-dir"] && !iterm2
      ? { command: { name }, timeoutMs }
      : "wait takes only --timeout and --dry-run";
  }
  if (name !== "install") {
    return `unknown command: ${name}`;
  }
  const [terminal, icons] = files;
  const dataFolder = flags["--data-dir"] ?? env.CLAUDE_PLUGIN_DATA;
  if (!terminal || !icons || files.length !== 2) {
    return "install needs the terminal file and the icons file";
  }
  if (!dataFolder) {
    return "install needs --data-dir or CLAUDE_PLUGIN_DATA";
  }
  return {
    command: {
      name,
      terminal: path.resolve(terminal),
      icons: path.resolve(icons),
      dataFolder: path.resolve(dataFolder),
      dryRun,
      iterm2,
    },
    timeoutMs,
  };
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[]): Promise<number> {
  const parsed = parseArgs(argv, process.env);
  if (typeof parsed === "string") {
    console.log(JSON.stringify({ result: "usage", message: parsed, usage: USAGE }));
    return 2;
  }
  const { command, timeoutMs } = parsed;
  const fontFolder = fontInstallFolder(homedir());
  if (command.name === "wait") {
    const file = path.join(fontFolder, `${FAMILY}.ttf`);
    const wait = await waitForFont(file, systemFontFiles, { timeoutMs });
    const result = wait.found ? "found" : "timeout";
    console.log(
      JSON.stringify({ result, file, seen: wait.seen, waitedMs: wait.waitedMs }, null, 2),
    );
    return wait.found ? 0 : 1;
  }
  try {
    const answer = await installFont({ ...command, fontFolder, find: systemFontFiles, timeoutMs });
    console.log(JSON.stringify(answer, null, 2));
    return answer.result === "timeout" ? 1 : 0;
  } catch (error) {
    // A file system error, such as a font folder that the person cannot write, also gives an answer.
    if (!(error instanceof FontBuildError) && !(error as NodeJS.ErrnoException).code) {
      throw error;
    }
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
