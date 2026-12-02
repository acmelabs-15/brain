/**
 * The settings steps of the statusline setup (SPEC-010 R11.3 and R11.8). The setup in
 * skills/setup-brain starts this script only after the person says yes.
 *
 * The config folder is CLAUDE_CONFIG_DIR, else ~/.claude. It holds the user settings and
 * brain-statusline-previous.json, the previous statusLine entry. That file is outside the plugin
 * data folder, so an uninstall keeps it.
 *
 * A statusLine entry from managed settings cannot move: moveOut reports it and writes nothing.
 * moveOut also refuses when a previous entry exists, and moveBack refuses when the user settings
 * have a new statusLine entry, so that no command is lost.
 *
 * A write keeps each other key and value and the key order, and moveBack puts the entry back at its
 * old place. The bytes stay the same when the file has the form of JSON.stringify with its own
 * indent; else the answer says `reformatted: true`.
 */
import { chmod, realpath, rename, rm, stat } from "node:fs/promises";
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
  const converted = Bun.spawnSync(["plutil", "-convert", "json", "-o", "-", file]);
  if (!converted.success) {
    throw new SettingsError(file, "plutil cannot read it");
  }
  const value: unknown = JSON.parse(converted.stdout.toString());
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

/** Each statusLine entry with its scope, the highest scope first, and the previous entry. */
export async function readStatusLine(paths: SettingsPaths): Promise<StatusLineReport> {
  const managed = await managedSources(paths);
  const scoped: [Scope, Source | null][] = managed.map((source) => ["managed", source]);
  scoped.push(
    ["local", await readSource(path.join(paths.projectDir, ".claude", "settings.local.json"))],
    ["project", await readSource(path.join(paths.projectDir, ".claude", "settings.json"))],
    ["user", await readSource(userSettingsFile(paths))],
  );
  const entries: StatusLineEntry[] = [];
  for (const [scope, source] of scoped) {
    if (source?.value.statusLine !== undefined) {
      entries.push({ scope, file: source.file, statusLine: source.value.statusLine });
    }
  }
  const previous = await readSettings(previousFile(paths));
  return { entries, previous: previous ? (previous.value as PreviousEntry) : null };
}

/** The text of `value` in the indent and the end of line of `like`. */
function format(value: JsonObject, like: string | null): string {
  const indent = like?.match(/\n(?<indent>[ \t]+)"/u)?.groups?.indent ?? "  ";
  const end = like === null || like.endsWith("\n") ? "\n" : "";
  return JSON.stringify(value, null, indent) + end;
}

/** Writes `text` through a temporary file and a rename, into the target of a symlink. */
async function writeAtomic(file: string, text: string): Promise<void> {
  const target = await realpath(file).catch(() => file);
  const mode = await stat(target).then(
    (found) => found.mode % 0o7777,
    () => null,
  );
  const temporary = `${target}.brain-${process.pid}.tmp`;
  await Bun.write(temporary, text);
  if (mode !== null) {
    await chmod(temporary, mode);
  }
  await rename(temporary, target);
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
    reformatted: format(settings.value, settings.text) !== settings.text,
    stillSet: report.entries.filter((entry) => entry.scope !== "user"),
  };
}

/** Puts the previous entry back at its old place in its settings file, and removes the previous file. */
export async function moveBack(paths: SettingsPaths): Promise<MoveResult> {
  const { previous } = await readStatusLine(paths);
  if (!previous) {
    return { result: "none" };
  }
  if (typeof previous.file !== "string" || previous.statusLine === undefined) {
    throw new SettingsError(previousFile(paths), "has no file or no statusLine");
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
    reformatted: settings !== null && format(current, settings.text) !== settings.text,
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
  const pluginConfigs = objectAt(root, "pluginConfigs", file);
  const plugin = objectAt(pluginConfigs, PLUGIN_ID, file);
  const options = objectAt(plugin, "options", file);
  if (settings && options[SWITCH_OPTION] === value) {
    return { result: "unchanged", file, value, reformatted: false };
  }
  const reformatted =
    settings !== null && format(JSON.parse(settings.text), settings.text) !== settings.text;
  options[SWITCH_OPTION] = value;
  await writeAtomic(file, format(root, settings?.text ?? null));
  return { result: "set", file, value, reformatted };
}
