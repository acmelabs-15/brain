/**
 * The terminal config of the statusline setup for Ghostty and kitty (SPEC-010 R11.7). The setup in
 * skills/setup-brain starts this script only after the person says yes, and only after the system
 * finds the font Brain (R11.6).
 *
 *   bun scripts/statusline/setup/terminals.ts ghostty|kitty <config file> [--dry-run]
 *
 * The config file is an argument, not a fixed path, because the same lines serve macOS and Linux
 * (DEC-173). The script maps the codes of the statusline to the font Brain (DEC-158, DEC-159):
 * U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF.
 *
 *   Ghostty: font-codepoint-map = U+ABCD-U+DEFG=fontname, one line for each range.
 *     Source: https://ghostty.org/docs/config/reference#font-codepoint-map
 *   kitty: symbol_map U+ABCD-U+DEFG,U+1234-U+5678 Font Family Name.
 *     Source: https://sw.kovidgoyal.net/kitty/conf/#opt-kitty.symbol_map
 *
 * Both formats take a comment only on a line of its own that starts with #
 * (https://ghostty.org/docs/config, https://sw.kovidgoyal.net/kitty/conf/). The lines of the
 * statusline sit between two such comments at the end of the file. A write removes that block and
 * each map line of an old font "Statusline Bar N", then adds the block again, so a second write
 * gives the same file. Each other line stays as it is.
 *
 * It prints one JSON answer: { result, file, backup, removed, added }. result is "written",
 * "unchanged" (the file has the lines already; nothing written) or "would-write" (--dry-run; nothing
 * written). Before a write the script copies the old file to <file>.before-brain-<time>. Exit 0 for
 * these three; exit 1 with result "error" when the file cannot be read or written; exit 2 for a usage
 * error.
 */
import {
  chmod,
  copyFile,
  constants,
  mkdir,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

import { FAMILY } from "../font/build";

export type Terminal = "ghostty" | "kitty";
export type ConfigResult = {
  result: "written" | "unchanged" | "would-write";
  file: string;
  /** The copy of the old file, or null when nothing was written or there was no old file. */
  backup: string | null;
  /** The old map lines that the write takes out, the block of an earlier write not included. */
  removed: string[];
  /** The lines of the block, the two comments not included. */
  added: string[];
};
export type WriteOptions = { dryRun?: boolean; now?: Date };

/** The code ranges of the statusline font (R11.7, DEC-159), in the notation of both terminals. */
export const STATUSLINE_RANGES = ["U+16A0-U+16DF", "U+E0D6-U+E0D7", "U+100000-U+10FFFF"];

export const BLOCK_START =
  "# brain statusline: start. The statusline setup of the brain plugin writes these lines.";
export const BLOCK_END = "# brain statusline: end";

/** The map lines of each terminal. */
const MAP_LINES: Record<Terminal, string[]> = {
  ghostty: STATUSLINE_RANGES.map((range) => `font-codepoint-map = ${range}=${FAMILY}`),
  kitty: [`symbol_map ${STATUSLINE_RANGES.join(",")} ${FAMILY}`],
};

/**
 * A map line to an old statusline font, "Statusline Bar 4" to "Statusline Bar 18" (DEC-158). A
 * Ghostty value can be quoted.
 */
const OLD_LINE: Record<Terminal, RegExp> = {
  ghostty: /^\s*font-codepoint-map\s*=.*=\s*Statusline Bar \d+\s*"?\s*$/u,
  kitty: /^\s*symbol_map\s+\S+\s+Statusline Bar \d+\s*$/u,
};

/** A config file that cannot be read or written. The script writes nothing. */
export class TerminalConfigError extends Error {
  readonly file: string;

  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = "TerminalConfigError";
    this.file = file;
  }
}

/**
 * The lines of `text` with the block and the old lines taken out, and the old lines. A start line
 * with no end line stops the write, so that no line of the person is lost.
 */
function withoutStatuslineLines(
  terminal: Terminal,
  file: string,
  text: string,
): { kept: string[]; removed: string[] } {
  const kept: string[] = [];
  const removed: string[] = [];
  let inBlock = false;
  for (const line of text.split("\n")) {
    if (line === BLOCK_START) {
      inBlock = true;
    } else if (inBlock) {
      inBlock = line !== BLOCK_END;
    } else if (OLD_LINE[terminal].test(line)) {
      removed.push(line);
    } else {
      kept.push(line);
    }
  }
  if (inBlock) {
    throw new TerminalConfigError(file, `has the line "${BLOCK_START}" but no end line`);
  }
  return { kept, removed };
}

/** The new text: the kept lines, one empty line, the block. */
export function configText(
  terminal: Terminal,
  file: string,
  text: string,
): { text: string; removed: string[] } {
  const { kept, removed } = withoutStatuslineLines(terminal, file, text);
  const body = kept.join("\n").replace(/\n+$/u, "");
  const block = [BLOCK_START, ...MAP_LINES[terminal], BLOCK_END].join("\n");
  return { text: `${body === "" ? "" : `${body}\n\n`}${block}\n`, removed };
}

/** The permission bits of a mode: the low 12 bits, as a remainder of 2^12. */
const PERMISSION_BITS = 4096;

/** The text of a file, or null when it is absent. */
async function readText(file: string): Promise<string | null> {
  try {
    const found = await stat(file);
    if (!found.isFile()) {
      throw new TerminalConfigError(file, "is not a file");
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
  return Bun.file(file).text();
}

/** A time as a part of a file name: 2026-12-01T10-00-00-000Z. */
function stamp(now: Date): string {
  return now.toISOString().replaceAll(/[:.]/gu, "-");
}

/**
 * Copies the old file to `backup`, then writes `text` through a temporary file and a rename, into
 * the target of a symlink. The new file keeps the mode of the old one; a new file gets 0644, the
 * mode of a config file that the person makes. Returns the copy, or null when there was no old file.
 */
export async function writeWithBackup(
  file: string,
  text: string,
  backupOf: (target: string) => string,
): Promise<string | null> {
  const target = await realpath(file).catch(() => file);
  const old = await stat(target).catch(() => null);
  const mode = old ? old.mode % PERMISSION_BITS : 0o644;
  let backup: string | null = null;
  if (old) {
    backup = backupOf(target);
    await mkdir(path.dirname(backup), { recursive: true });
    await copyFile(target, backup, constants.COPYFILE_EXCL);
  }
  await mkdir(path.dirname(target), { recursive: true });
  const temporary = `${target}.brain-${process.pid}.tmp`;
  try {
    await writeFile(temporary, text, { mode, flag: "wx" });
    await chmod(temporary, mode);
    await rename(temporary, target);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  return backup;
}

/** Writes the map lines of `terminal` into `file`, or with dryRun only answers what it would do. */
export async function writeTerminalConfig(
  terminal: Terminal,
  file: string,
  options: WriteOptions = {},
): Promise<ConfigResult> {
  const old = await readText(file);
  const next = configText(terminal, file, old ?? "");
  const answer = { file, backup: null, removed: next.removed, added: MAP_LINES[terminal] };
  if (next.text === old) {
    return { ...answer, result: "unchanged" };
  }
  if (options.dryRun) {
    return { ...answer, result: "would-write" };
  }
  const time = stamp(options.now ?? new Date());
  const backup = await writeWithBackup(
    file,
    next.text,
    (target) => `${target}.before-brain-${time}`,
  );
  return { ...answer, result: "written", backup };
}

const USAGE = "bun scripts/statusline/setup/terminals.ts ghostty|kitty <config file> [--dry-run]";

function isTerminal(name: string): name is Terminal {
  return name === "ghostty" || name === "kitty";
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[]): Promise<number> {
  const [terminal = "", file, ...flags] = argv;
  const dryRun = flags.length === 1 && flags[0] === "--dry-run";
  if (!isTerminal(terminal) || !file || (flags.length > 0 && !dryRun)) {
    const message = isTerminal(terminal)
      ? "no config file, or an unknown flag"
      : `unknown terminal: ${terminal}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  try {
    const answer = await writeTerminalConfig(terminal, path.resolve(file), { dryRun });
    console.log(JSON.stringify(answer, null, 2));
    return 0;
  } catch (error) {
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", file: path.resolve(file), message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
