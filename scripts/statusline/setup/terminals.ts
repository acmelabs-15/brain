/**
 * The terminal config of the statusline setup for Ghostty and kitty (SPEC-010 R11.7). The setup in
 * skills/setup-brain starts this script only after the person says yes, and only after the system
 * finds the font Brain (R11.6).
 *
 *   bun scripts/statusline/setup/terminals.ts ghostty|kitty <config file> [--dry-run]
 *
 * The config file is an argument, not a fixed path, because the same lines serve macOS and Linux
 * (DEC-173). The script maps the codes of the statusline to the font Brain (DEC-158, DEC-159):
 * U+16A0-U+16DF, U+E0D6-U+E0D7 and U+100000-U+10FFFF, and the four ranges of the glyph sets of
 * the keyboard focus and the dialogs (R15.9): U+1400-U+167F, U+2C00-U+2C5F, U+2C80-U+2C85 and
 * U+A640-U+A666.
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
 * gives the same file. The block of an earlier setup, with fewer ranges, goes in that same write.
 * Each other line stays as it is.
 *
 * It prints one JSON answer: { result, file, backup, removed, added }. result is "written",
 * "unchanged" (the file has the lines already; nothing written) or "would-write" (--dry-run; nothing
 * written). Before a write the script copies the old file to <file>.before-brain-<time>. Exit 0 for
 * these three; exit 1 with result "error" when the file cannot be read or written; exit 2 for a usage
 * error.
 */
import { stat } from "node:fs/promises";
import path from "node:path";

import { FAMILY, OLD_FONT, STATUSLINE_RANGES, rangeText } from "./font-map";
import { stamp, writeWithBackup } from "./write";

export type Terminal = "ghostty" | "kitty";
export type ConfigResult = {
  result: "written" | "unchanged" | "would-write";
  file: string;
  /** The copy of the old file, or null when nothing was written or there was no old file. */
  backup: string | null;
  /**
   * The lines that the write takes out: each map line of an old font, and each line of the block
   * that is not a map line of today, such as a line that the person added or the kitty line of an
   * earlier setup. The map lines of today are not included.
   */
  removed: string[];
  /** The lines of the block, the two comments not included. */
  added: string[];
};
export type WriteOptions = { dryRun?: boolean; now?: Date };

export const BLOCK_START =
  "# brain statusline: start. The statusline setup of the brain plugin writes these lines.";
export const BLOCK_END = "# brain statusline: end";

const RANGES = STATUSLINE_RANGES.map(rangeText);

/** The map lines of each terminal. */
const MAP_LINES: Record<Terminal, string[]> = {
  ghostty: RANGES.map((range) => `font-codepoint-map = ${range}=${FAMILY}`),
  kitty: [`symbol_map ${RANGES.join(",")} ${FAMILY}`],
};

/** A map line to an old statusline font (DEC-158). A Ghostty value can be quoted. */
const OLD_LINE: Record<Terminal, RegExp> = {
  ghostty: new RegExp(String.raw`^\s*font-codepoint-map\s*=.*=\s*${OLD_FONT}\s*"?\s*$`, "u"),
  kitty: new RegExp(String.raw`^\s*symbol_map\s+\S+\s+${OLD_FONT}\s*$`, "u"),
};

/** A config file that the script does not change. It writes nothing. */
export class TerminalConfigError extends Error {
  override name = "TerminalConfigError";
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
      // Each other line of the block goes with it; the answer names it.
      if (inBlock && !MAP_LINES[terminal].includes(line)) {
        removed.push(line);
      }
    } else if (OLD_LINE[terminal].test(line)) {
      removed.push(line);
    } else {
      kept.push(line);
    }
  }
  if (inBlock) {
    throw new TerminalConfigError(`${file}: has the line "${BLOCK_START}" but no end line`);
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

/** The text of a file, or null when it is absent. */
async function readText(file: string): Promise<string | null> {
  const found = await stat(file).catch((error: NodeJS.ErrnoException) => {
    if (error.code === "ENOENT") {
      return null;
    }
    throw error;
  });
  if (found === null) {
    return null;
  }
  if (!found.isFile()) {
    throw new TerminalConfigError(`${file}: is not a file`);
  }
  return Bun.file(file).text();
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
  const backup = await writeWithBackup(file, next.text, {
    backupOf: (target) => `${target}.before-brain-${time}`,
  });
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
