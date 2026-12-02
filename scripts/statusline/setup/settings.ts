/**
 * The settings steps of the statusline setup (SPEC-010 R11.3 and R11.8). The setup in
 * skills/setup-brain starts this script only after the person says yes.
 *
 *   bun scripts/statusline/setup/settings.ts <command> [--project <dir>] [--managed-dir <dir>] [--managed-plist <file>]
 *
 * Each command prints one JSON answer:
 *   read       each statusLine entry with its scope and file, the highest scope first, and the
 *              previous entry: { entries, previous }
 *   move-out   moves the statusLine entry of the user settings to the previous file:
 *              { result: "moved" | "none" | "managed" | "previous-exists", file, stillSet }
 *   move-back  puts the previous entry back at its old place: { result: "moved" | "none" | "conflict" }
 *   enable     sets only pluginConfigs["brain@acmelabs"].options.statusline to "on" (DEC-153)
 *   disable    sets the same option to "off"
 *              enable and disable answer { result: "set" | "unchanged", file, value }
 * Exit 0 after a write or no change; exit 1 when the step refuses (managed, previous-exists,
 * conflict) or a settings file is not a JSON object (result "error"), with nothing written; exit 2
 * for a usage error. "Put the old statusline back" is move-back, then disable.
 *
 * The config folder is CLAUDE_CONFIG_DIR, else ~/.claude. It holds the user settings and
 * brain-statusline-previous.json, the previous statusLine entry. That file is outside the plugin
 * data folder, so an uninstall keeps it. --project is the folder whose .claude/ holds the project
 * and local settings (default: the working folder). --managed-dir and --managed-plist replace the
 * system places of the managed settings; the tests give throwaway ones.
 *
 * A statusLine entry from managed settings cannot move: move-out reports it and writes nothing.
 * move-out moves only the user entry; a project or local entry stays and is named in stillSet.
 * move-out also refuses when a previous entry exists, and move-back refuses when the user settings
 * have a new statusLine entry, so that no command is lost.
 *
 * A write keeps each other key and value and the key order, and moveBack puts the entry back at its
 * old place. The bytes stay the same when the file has the form of JSON.stringify with its own
 * indent; else the answer says `reformatted: true`.
 */
import { chmod, mkdir, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { fileNames } from "../../lib/files";

export type Scope = "managed" | "local" | "project" | "user";
export type SettingsPaths = {
  /** CLAUDE_CONFIG_DIR, else ~/.claude. */
  configDir: string;
  /** The folder whose .claude/ holds the project and local settings. */
  projectDir: string;
  /** The system folder of managed-settings.json and managed-settings.d/; null for none. */
  managedDir: string | null;
  /** The macOS managed preferences file of an MDM profile; null for none. */
  managedPlist: string | null;
};
export type StatusLineEntry = { scope: Scope; file: string; statusLine: unknown };
/** The content of brain-statusline-previous.json. */
export type PreviousEntry = {
  /** The settings file that held the entry. */
  file: string;
  /** The place of the key among the top-level keys of that file. */
  position: number;
  statusLine: unknown;
  movedAt: string;
};
export type StatusLineReport = { entries: StatusLineEntry[]; previous: PreviousEntry | null };
export type MoveResult =
  | { result: "moved"; file: string; reformatted: boolean; stillSet: StatusLineEntry[] }
  | { result: "none" }
  | { result: "managed"; file: string }
  | { result: "previous-exists"; file: string }
  | { result: "conflict"; file: string };

export type SwitchValue = "on" | "off";
export type SwitchResult = {
  result: "set" | "unchanged";
  file: string;
  value: SwitchValue;
  reformatted: boolean;
};

export const PREVIOUS_FILE = "brain-statusline-previous.json";
export const PLUGIN_ID = "brain@acmelabs";
export const SWITCH_OPTION = "statusline";

type JsonObject = Record<string, unknown>;
type Source = { file: string; value: JsonObject };

/** A settings file that is not a JSON object. The script writes nothing. */
export class SettingsError extends Error {
  readonly file: string;

  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = "SettingsError";
    this.file = file;
  }
}

function managedDirFor(platform: NodeJS.Platform): string | null {
  if (platform === "darwin") {
    return "/Library/Application Support/ClaudeCode";
  }
  if (platform === "linux") {
    return "/etc/claude-code";
  }
  return null;
}

/** The places of the settings for this machine and process. */
export function defaultPaths(
  env: Record<string, string | undefined> = process.env,
  platform: NodeJS.Platform = process.platform,
  cwd: string = process.cwd(),
): SettingsPaths {
  return {
    configDir: env.CLAUDE_CONFIG_DIR || path.join(homedir(), ".claude"),
    projectDir: cwd,
    managedDir: managedDirFor(platform),
    managedPlist:
      platform === "darwin" ? "/Library/Managed Preferences/com.anthropic.claudecode.plist" : null,
  };
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The text and the object of a JSON settings file, or null when the file is absent. */
async function readSettings(file: string): Promise<{ text: string; value: JsonObject } | null> {
  const handle = Bun.file(file);
  if (!(await handle.exists())) {
    return null;
  }
  const text = await handle.text();
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch (error) {
    throw new SettingsError(file, `not valid JSON (${(error as Error).message})`);
  }
  if (!isObject(value)) {
    throw new SettingsError(file, "not a JSON object");
  }
  return { text, value };
}

/** The managed settings of an MDM profile, through plutil; null when the file is absent. */
async function readPlist(file: string): Promise<Source | null> {
  if (!(await Bun.file(file).exists())) {
    return null;
  }
  let value: unknown;
  try {
    const converted = Bun.spawnSync(["/usr/bin/plutil", "-convert", "json", "-o", "-", file]);
    if (!converted.success) {
      throw new Error(converted.stderr.toString().trim());
    }
    value = JSON.parse(converted.stdout.toString());
  } catch (error) {
    throw new SettingsError(file, `plutil cannot read it (${(error as Error).message})`);
  }
  if (!isObject(value)) {
    throw new SettingsError(file, "not a dictionary");
  }
  return { file, value };
}

async function readSource(file: string): Promise<Source | null> {
  const settings = await readSettings(file);
  return settings ? { file, value: settings.value } : null;
}

/** managed-settings.json, then each drop-in file of managed-settings.d in alphabetical order. */
async function managedFiles(managedDir: string): Promise<string[]> {
  const dropInDir = path.join(managedDir, "managed-settings.d");
  const dropIns = await fileNames(dropInDir);
  return [
    path.join(managedDir, "managed-settings.json"),
    ...dropIns
      .filter((name) => name.endsWith(".json") && !name.startsWith("."))
      .map((name) => path.join(dropInDir, name)),
  ];
}

/**
 * Each managed source that exists, in the order of Claude Code: the cache of server-managed
 * settings, the MDM profile, then the managed settings files.
 */
async function managedSources(paths: SettingsPaths): Promise<Source[]> {
  const sources = [
    await readSource(path.join(paths.configDir, "remote-settings.json")),
    paths.managedPlist ? await readPlist(paths.managedPlist) : null,
  ];
  for (const file of paths.managedDir ? await managedFiles(paths.managedDir) : []) {
    sources.push(await readSource(file));
  }
  return sources.filter((source) => source !== null);
}

function userSettingsFile(paths: SettingsPaths): string {
  return path.join(paths.configDir, "settings.json");
}

function previousFile(paths: SettingsPaths): string {
  return path.join(paths.configDir, PREVIOUS_FILE);
}

/** The path of `file` with each symlink followed, or the path itself when it is absent. */
function resolved(file: string): Promise<string> {
  return realpath(file).catch(() => path.resolve(file));
}

/**
 * The project or local settings file, or null when it is the user settings file: with the home
 * folder as the project folder, .claude/settings.json is the user settings file.
 */
async function projectSource(paths: SettingsPaths, name: string): Promise<Source | null> {
  const file = path.join(paths.projectDir, ".claude", name);
  const same = (await resolved(file)) === (await resolved(userSettingsFile(paths)));
  return same ? null : readSource(file);
}

/**
 * The previous entry, or null when there is none. It must name the user settings file of the
 * config folder, so that move-back writes no other file.
 */
async function readPrevious(paths: SettingsPaths): Promise<PreviousEntry | null> {
  const file = previousFile(paths);
  const settings = await readSettings(file);
  if (!settings) {
    return null;
  }
  const { value } = settings;
  if (value.statusLine === undefined) {
    throw new SettingsError(file, "has no statusLine");
  }
  if (
    typeof value.file !== "string" ||
    (await resolved(value.file)) !== (await resolved(userSettingsFile(paths)))
  ) {
    throw new SettingsError(file, `${String(value.file)} is not the user settings file`);
  }
  return value as PreviousEntry;
}

/** Each statusLine entry with its scope, the highest scope first, and the previous entry. */
export async function readStatusLine(paths: SettingsPaths): Promise<StatusLineReport> {
  const managed = await managedSources(paths);
  const scoped: [Scope, Source | null][] = managed.map((source) => ["managed", source]);
  scoped.push(
    ["local", await projectSource(paths, "settings.local.json")],
    ["project", await projectSource(paths, "settings.json")],
    ["user", await readSource(userSettingsFile(paths))],
  );
  const entries: StatusLineEntry[] = [];
  for (const [scope, source] of scoped) {
    if (source?.value.statusLine !== undefined) {
      entries.push({ scope, file: source.file, statusLine: source.value.statusLine });
    }
  }
  return { entries, previous: await readPrevious(paths) };
}

/** The text of `value` in the indent and the end of line of `like`. */
function format(value: JsonObject, like: string | null): string {
  const indent = like?.match(/\n(?<indent>[ \t]+)"/u)?.groups?.indent ?? "  ";
  const end = like === null || like.endsWith("\n") ? "\n" : "";
  return JSON.stringify(value, null, indent) + end;
}

/** True when a write of `value` changes more of `text` than its keys and values. */
function isReformatted(value: JsonObject, text: string): boolean {
  return format(value, text) !== text;
}

/** The permission bits of a mode: the low 12 bits, as a remainder of 2^12. */
const PERMISSION_BITS = 4096;

/**
 * Writes `text` through a temporary file and a rename, into the target of a symlink. The new file
 * keeps the mode of the old one; a file that did not exist gets 0600, because settings can hold
 * tokens. The temporary file is made with that mode, and never through a file of the same name.
 */
async function writeAtomic(file: string, text: string): Promise<void> {
  const target = await realpath(file).catch(() => file);
  const mode = await stat(target).then(
    (found) => found.mode % PERMISSION_BITS,
    () => 0o600,
  );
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
}

/** Moves the statusLine entry of the user settings to the previous file. */
export async function moveOut(paths: SettingsPaths, now: Date = new Date()): Promise<MoveResult> {
  const report = await readStatusLine(paths);
  const managed = report.entries.find((entry) => entry.scope === "managed");
  if (managed) {
    return { result: "managed", file: managed.file };
  }
  if (report.previous) {
    return { result: "previous-exists", file: previousFile(paths) };
  }
  const file = userSettingsFile(paths);
  const settings = await readSettings(file);
  if (!settings || settings.value.statusLine === undefined) {
    return { result: "none" };
  }

  const previous: PreviousEntry = {
    file,
    position: Object.keys(settings.value).indexOf("statusLine"),
    statusLine: settings.value.statusLine,
    movedAt: now.toISOString(),
  };
  const rest = Object.fromEntries(
    Object.entries(settings.value).filter(([key]) => key !== "statusLine"),
  );
  await writeAtomic(previousFile(paths), format(previous, null));
  try {
    await writeAtomic(file, format(rest, settings.text));
  } catch (error) {
    await rm(previousFile(paths), { force: true });
    throw error;
  }
  return {
    result: "moved",
    file,
    reformatted: isReformatted(settings.value, settings.text),
    stillSet: report.entries.filter((entry) => entry.scope !== "user"),
  };
}

/**
 * Puts the previous entry back at its old place in the user settings, and removes the previous
 * file. It reads no other settings file, so a broken project file does not stop it.
 */
export async function moveBack(paths: SettingsPaths): Promise<MoveResult> {
  const previous = await readPrevious(paths);
  if (!previous) {
    return { result: "none" };
  }
  const settings = await readSettings(previous.file);
  const current = settings?.value ?? {};
  if (current.statusLine !== undefined) {
    return { result: "conflict", file: previous.file };
  }

  const entries = Object.entries(current);
  const wanted = Number.isInteger(previous.position) ? previous.position : entries.length;
  entries.splice(Math.min(Math.max(wanted, 0), entries.length), 0, [
    "statusLine",
    previous.statusLine,
  ]);
  await writeAtomic(previous.file, format(Object.fromEntries(entries), settings?.text ?? null));
  await rm(previousFile(paths), { force: true });
  return {
    result: "moved",
    file: previous.file,
    reformatted: settings !== null && isReformatted(current, settings.text),
    stillSet: [],
  };
}

/** The object at `key` of `parent`, made when absent; an error when the key holds something else. */
function objectAt(parent: JsonObject, key: string, file: string): JsonObject {
  const value = parent[key] ?? {};
  if (!isObject(value)) {
    throw new SettingsError(file, `${key} is not an object`);
  }
  parent[key] = value;
  return value;
}

/**
 * Sets only pluginConfigs["brain@acmelabs"].options.statusline in the user settings (DEC-153).
 * Each other option keeps no stored value, so its default stays live.
 */
export async function setStatusline(
  paths: SettingsPaths,
  value: SwitchValue,
): Promise<SwitchResult> {
  const file = userSettingsFile(paths);
  const settings = await readSettings(file);
  const root = settings?.value ?? {};
  const reformatted = settings !== null && isReformatted(root, settings.text);
  const pluginConfigs = objectAt(root, "pluginConfigs", file);
  const plugin = objectAt(pluginConfigs, PLUGIN_ID, file);
  const options = objectAt(plugin, "options", file);
  if (settings && options[SWITCH_OPTION] === value) {
    return { result: "unchanged", file, value, reformatted: false };
  }
  options[SWITCH_OPTION] = value;
  await writeAtomic(file, format(root, settings?.text ?? null));
  return { result: "set", file, value, reformatted };
}

const USAGE =
  "bun scripts/statusline/setup/settings.ts read|move-out|move-back|enable|disable [--project <dir>] [--managed-dir <dir>] [--managed-plist <file>]";
/** The answers after which the setup stops: nothing was written. */
const REFUSALS = new Set(["managed", "previous-exists", "conflict"]);

/** The paths of the command line: the defaults, with each flag in the place of its default. */
function pathsFromArgs(flags: string[], defaults: SettingsPaths): SettingsPaths | string {
  const paths = { ...defaults };
  const names: Record<string, "projectDir" | "managedDir" | "managedPlist"> = {
    "--project": "projectDir",
    "--managed-dir": "managedDir",
    "--managed-plist": "managedPlist",
  };
  for (let index = 0; index < flags.length; index += 2) {
    const name = names[flags[index] ?? ""];
    const value = flags[index + 1];
    if (!name || value === undefined) {
      return `unknown flag or flag with no value: ${flags[index]}`;
    }
    paths[name] = path.resolve(value);
  }
  return paths;
}

const COMMANDS: Record<string, (paths: SettingsPaths) => Promise<unknown>> = {
  read: readStatusLine,
  "move-out": (paths) => moveOut(paths),
  "move-back": moveBack,
  enable: (paths) => setStatusline(paths, "on"),
  disable: (paths) => setStatusline(paths, "off"),
};

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(
  argv: string[],
  defaults: SettingsPaths = defaultPaths(),
): Promise<number> {
  const [command = "", ...flags] = argv;
  const paths = pathsFromArgs(flags, defaults);
  const run = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
  if (!run || typeof paths === "string") {
    const message = typeof paths === "string" ? paths : `unknown command: ${command}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  const answer = await run(paths).catch((error: unknown) => {
    if (error instanceof SettingsError) {
      return { result: "error", file: error.file, message: error.message };
    }
    throw error;
  });
  console.log(JSON.stringify(answer, null, 2));
  const result = (answer as { result?: string }).result ?? "";
  return result === "error" || REFUSALS.has(result) ? 1 : 0;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
