/**
 * The font install of the statusline setup (SPEC-010 R11.6, DEC-158, DEC-173). The setup in
 * skills/setup-brain starts this script after the person says yes, with the two files of one style
 * that `nerd-font.ts` found or downloaded.
 *
 *   bun scripts/statusline/setup/install-font.ts install <terminal.ttf> <icons.ttf> [--data-dir <dir>] [--timeout <seconds>] [--dry-run]
 *   bun scripts/statusline/setup/install-font.ts wait [--timeout <seconds>] [--dry-run]
 *
 * install builds the statusline font `Brain` (R10) into the font folder of the person: macOS
 * ~/Library/Fonts; Linux $XDG_DATA_HOME/fonts, which is ~/.local/share/fonts when XDG_DATA_HOME is
 * not set. The build writes Brain.ttf through a temporary name and a rename, removes each older
 * file of the family Brain there, and writes statusline-font.json into the data folder (--data-dir,
 * else CLAUDE_PLUGIN_DATA). On Linux it then runs `fc-cache -f` on the font folder. Last, it waits
 * until the font system gives the new file for the family Brain: Core Text on macOS, `fc-match` on
 * Linux. The setup changes a terminal config only after that (R11.6, RES-291 A2): a Ghostty window
 * that looks for the font too early keeps "not found" for its lifetime.
 *
 * wait does only the last step, for the file Brain.ttf in the font folder.
 *
 * The answer of install: { result, platform, file, infoFile, removed, cache, seen, waitedMs,
 * nerdFonts, message }. result is "installed", "would-install" (--dry-run: the build runs in memory
 * and nothing is written) or "timeout" (the font system does not give the new file; the setup must
 * not change a terminal config). seen lists the files that the font system gave for Brain at the
 * last ask. The answer of wait: { result: "found" | "timeout", file, seen, waitedMs }. Exit 0 for
 * "installed", "would-install" and "found"; 1 for "timeout" and for "error" (the build or a write
 * stopped); 2 for a usage error.
 */
import { readdir, realpath } from "node:fs/promises";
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

/** The font system of the platform: Core Text on macOS, fontconfig on Linux. */
export function systemFontFiles(platform: NodeJS.Platform): FontFinder {
  if (platform === "darwin") {
    return async (family) => {
      const text = await commandOutput([
        "osascript",
        "-l",
        "JavaScript",
        "-e",
        CORE_TEXT_FIND,
        family,
      ]);
      return text === null ? [] : (JSON.parse(text) as string[]);
    };
  }
  // fc-match gives the best match, which is another family when Brain is absent, so the answer
  // counts only when the family of the match is the family asked.
  // Source: https://www.freedesktop.org/software/fontconfig/fontconfig-user.html (fc-match, FORMAT)
  return async (family) => {
    const text = await commandOutput(["fc-match", "--format", "%{file}\t%{family}", family]);
    const [file, families = ""] = (text ?? "").split("\t");
    return file && families.split(",").includes(family) ? [file] : [];
  };
}

/** Runs `fc-cache -f` on the font folder, so that fontconfig knows the new file (DEC-173). */
async function fcCache(folder: string): Promise<void> {
  // Source: https://www.freedesktop.org/software/fontconfig/fontconfig-user.html (fc-cache)
  const done = await commandOutput(["fc-cache", "-f", folder]);
  if (done === null) {
    throw new FontBuildError(
      `fc-cache did not run on ${folder}. The statusline setup on Linux needs fontconfig.`,
    );
  }
}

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
  platform: NodeJS.Platform;
  find: FontFinder;
  /** fc-cache on Linux; the tests give a stand-in. */
  refreshCache?: (folder: string) => Promise<void>;
  dryRun?: boolean;
};
export type InstallAnswer = {
  result: "installed" | "would-install" | "timeout";
  platform: NodeJS.Platform;
  file: string;
  infoFile: string;
  /** The older files of the family Brain that the install removes. */
  removed: string[];
  cache: "fc-cache" | null;
  seen: string[];
  waitedMs: number;
  /** The Nerd Fonts release of the icons. */
  nerdFonts: string;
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

/** Builds and installs the font Brain, then waits until the font system gives it (R11.6). */
export async function installFont(input: InstallInput): Promise<InstallAnswer> {
  const { fontFolder, dataFolder, platform, dryRun } = input;
  const built = buildStatuslineFontWithIcons({
    terminal: await readFont(input.terminal),
    icons: await readFont(input.icons),
    sources: nameListCodes(await Bun.file(NAME_LIST).text()),
  });
  if (platform === "linux" && !input.refreshCache && Bun.which("fc-cache") === null) {
    // Checked before the write, so that no font file stays when fontconfig is absent.
    throw new FontBuildError(
      "The statusline setup on Linux needs fontconfig: fc-cache is not found.",
    );
  }
  const file = path.join(fontFolder, `${FAMILY}.ttf`);
  const answer = {
    platform,
    file,
    infoFile: path.join(dataFolder, "statusline-font.json"),
    nerdFonts: built.nerdFonts,
  };
  if (dryRun) {
    return {
      ...answer,
      result: "would-install",
      removed: await olderFiles(fontFolder, file),
      cache: null,
      seen: [],
      waitedMs: 0,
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
  const cache = platform === "linux" ? "fc-cache" : null;
  if (cache) {
    await (input.refreshCache ?? fcCache)(fontFolder);
  }
  const { timeoutMs, intervalMs } = input;
  const wait = await waitForFont(saved.file, input.find, { timeoutMs, intervalMs });
  const seconds = Math.round(wait.waitedMs / 1000);
  return {
    ...answer,
    result: wait.found ? "installed" : "timeout",
    file: saved.file,
    infoFile: saved.infoFile,
    removed: saved.removed,
    cache,
    seen: wait.seen,
    waitedMs: wait.waitedMs,
    message: wait.found
      ? `The system finds the font ${FAMILY} at ${saved.file}.`
      : `The system does not give the font ${FAMILY} at ${saved.file} after ${seconds} seconds, so the setup does not change a terminal config.`,
  };
}

// -------------------------------------------------------------------------------- command --

const USAGE =
  "bun scripts/statusline/setup/install-font.ts install <terminal.ttf> <icons.ttf> [--data-dir <dir>] [--timeout <seconds>] [--dry-run] | wait [--timeout <seconds>] [--dry-run]";

type Command =
  | { name: "install"; terminal: string; icons: string; dataFolder: string; dryRun: boolean }
  | { name: "wait" };
type Parsed = { command: Command; timeoutMs: number };

type Args = { files: string[]; flags: Record<string, string>; dryRun: boolean };

/** The files and the flags of the command line, or a usage message. */
function splitArgs(args: string[]): Args | string {
  const split: Args = { files: [], flags: {}, dryRun: false };
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index] as string;
    const value = args[index + 1];
    if (arg === "--dry-run") {
      split.dryRun = true;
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
  const { files, flags, dryRun } = split;
  const seconds = Number(flags["--timeout"] ?? DEFAULT_TIMEOUT_MS / 1000);
  if (!Number.isFinite(seconds) || seconds < 0) {
    return `the timeout is not a number of seconds: ${flags["--timeout"]}`;
  }
  const timeoutMs = seconds * 1000;
  if (name === "wait") {
    // wait writes nothing, so --dry-run changes nothing; it is accepted as in each setup script.
    return files.length === 0 && !flags["--data-dir"]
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
  const { platform } = process;
  const fontFolder = fontInstallFolder(platform, process.env, homedir());
  const find = systemFontFiles(platform);
  if (command.name === "wait") {
    const file = path.join(fontFolder, `${FAMILY}.ttf`);
    const wait = await waitForFont(file, find, { timeoutMs });
    const result = wait.found ? "found" : "timeout";
    console.log(
      JSON.stringify({ result, file, seen: wait.seen, waitedMs: wait.waitedMs }, null, 2),
    );
    return wait.found ? 0 : 1;
  }
  try {
    const answer = await installFont({ ...command, fontFolder, platform, find, timeoutMs });
    console.log(JSON.stringify(answer, null, 2));
    return answer.result === "timeout" ? 1 : 0;
  } catch (error) {
    // A file system error, such as a font folder that the person cannot write, also gives an answer.
    if (!(error instanceof FontBuildError) && !(error as NodeJS.ErrnoException).code) {
      throw error;
    }
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", platform, message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
