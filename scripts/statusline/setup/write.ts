/**
 * The write of a terminal config by the statusline setup: a copy of the old file first, then the
 * new text through a temporary file and a rename (SPEC-010 R11.7).
 */
import {
  chmod,
  constants,
  copyFile,
  mkdir,
  realpath,
  rename,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
import path from "node:path";

export type WriteOptions = {
  /** The path of the copy of the old file, from the path that the write changes. */
  backupOf: (target: string) => string;
  /**
   * The folder of the temporary file; the folder of the target when absent. It must be on the
   * volume of the target, so that the rename works. A folder that a program reads in full, such as
   * the Dynamic Profiles folder of iTerm2, gives another folder here.
   */
  temporaryDir?: string;
};

/** The permission bits of a mode: the low 12 bits, as a remainder of 2^12. */
const PERMISSION_BITS = 4096;

/** A time as a part of a file name: 2026-12-01T10-00-00-000Z. */
export function stamp(now: Date): string {
  return now.toISOString().replaceAll(/[:.]/gu, "-");
}

/**
 * Copies the old file, then writes `text` into the target of a symlink. The new file keeps the mode
 * of the old one; a new file gets 0644, the mode of a config file that the person makes. Returns the
 * copy, or null when there was no old file.
 */
export async function writeWithBackup(
  file: string,
  text: string,
  options: WriteOptions,
): Promise<string | null> {
  const target = await realpath(file).catch(() => file);
  const old = await stat(target).catch(() => null);
  const mode = old ? old.mode % PERMISSION_BITS : 0o644;
  let backup: string | null = null;
  if (old) {
    backup = options.backupOf(target);
    await mkdir(path.dirname(backup), { recursive: true });
    await copyFile(target, backup, constants.COPYFILE_EXCL);
  }
  await mkdir(path.dirname(target), { recursive: true });
  const temporaryDir = options.temporaryDir ?? path.dirname(target);
  await mkdir(temporaryDir, { recursive: true });
  const temporary = path.join(temporaryDir, `${path.basename(target)}.brain-${process.pid}.tmp`);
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
