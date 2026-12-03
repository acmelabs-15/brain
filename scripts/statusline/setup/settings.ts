/**
 * The settings steps of the statusline setup (SPEC-010 R11.1, R11.3 and R11.8). The setup in
 * skills/setup-brain starts read before its offer of the statusline, and a write only after the
 * person says yes or asks for it.
 *
 *   bun scripts/statusline/setup/settings.ts <command> [--data-dir <dir>] [--project <dir>]
 *       [--plugin-list <file>] [--managed-dir <dir>] [--managed-plist <file>]
 *
 * Each command prints one JSON answer:
 *   read       what the setup must know before its first question (R11.1):
 *              { result: "ok", install, switch, entries, fontSetUp }
 *                install    { scope, file }: the scope where Brain is installed for this project,
 *                           and the settings file that holds the switch for that scope
 *                switch     { value, file }: the value of the switch at the scope of this project,
 *                           "on" or "off", and the highest file that sets it, or null
 *                entries    each statusLine entry with its scope and file, the highest scope first
 *                fontSetUp  true when statusline-font.json, the record of the font build, is in
 *                           the folder of --data-dir (R1.7); null with no --data-dir
 *   enable     sets only pluginConfigs["brain@acmelabs"].options.statusline to "on", in the
 *              settings file of the install scope (DEC-153, DEC-215)
 *   disable    sets the same option to "off"
 *              enable and disable answer { result: "set" | "unchanged", scope, file, value,
 *              reformatted, switch }. scope and file are the install scope and its settings file.
 *              switch is the switch at the scope after the write, as in read. When its value is
 *              not the written value, the higher file switch.file still sets the other value.
 * Exit 0 after a write or no change; exit 1 with nothing written for result "no-install" (Brain
 * has no install for this project) and for result "error" (a settings file is not a JSON object,
 * or the installs cannot be read); exit 2 for a usage error.
 *
 * The install scope comes from `claude plugin list --json` (agent's choice 192): each enabled
 * install of brain@acmelabs of the scope user or managed, and of the scope project or local whose
 * projectPath is the project folder. With more than one, the first of local, project, user and
 * managed decides. --plugin-list names a file with that answer in the place of the command; the
 * tests give one.
 *
 * The config folder is CLAUDE_CONFIG_DIR, else ~/.claude. It holds the user settings. --project is
 * the project folder, whose .claude/ holds the project and local settings (default: the working
 * folder). --managed-dir and --managed-plist replace the system places of the managed settings;
 * the tests give throwaway ones.
 *
 * The script moves, changes and removes no statusLine entry (DEC-216): it only reads them.
 *
 * A write changes only the settings file of the install scope (R11.8): settings.json of the config
 * folder for a user or managed install, .claude/settings.json of the project for a project
 * install, .claude/settings.local.json for a local install. It makes the folder and the file when
 * they are absent. It keeps each other key and value and the key order. The bytes stay the same
 * when the file has the form of JSON.stringify with its own indent; else the answer says
 * `reformatted: true`.
 */
import { chmod, mkdir, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { fileNames } from "../../lib/files";
import { FONT_INFO } from "../font/output";
import { commandOutput } from "./command";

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
/** The scope where Brain is installed, and the settings file that holds the switch for it. */
export type Install = { scope: Scope; file: string };

export type SwitchValue = "on" | "off";
/** The value of the switch at the scope of this project, and the file that sets it, or null. */
export type SwitchAtScope = { value: SwitchValue; file: string | null };
export type ReadAnswer = {
  result: "ok";
  install: Install;
  switch: SwitchAtScope;
  entries: StatusLineEntry[];
  /** True when statusline-font.json is in the folder of --data-dir; null with no --data-dir. */
  fontSetUp: boolean | null;
};
export type SwitchResult = {
  result: "set" | "unchanged";
  /** The install scope, and its settings file. */
  scope: Scope;
  file: string;
  value: SwitchValue;
  reformatted: boolean;
  /** The switch at the scope after the write. A higher file can still set the other value. */
  switch: SwitchAtScope;
};

export const PLUGIN_ID = "brain@acmelabs";
export const SWITCH_OPTION = "statusline";

/** When Brain has more than one install for a project, the first scope of this list decides. */
const INSTALL_ORDER: Scope[] = ["local", "project", "user", "managed"];

type JsonObject = Record<string, unknown>;
type Source = { file: string; value: JsonObject };
type ScopedSource = [Scope, Source];

/** A settings file that is not a JSON object. The script writes nothing. */
export class SettingsError extends Error {
  readonly file: string;

  constructor(file: string, message: string) {
    super(`${file}: ${message}`);
    this.name = "SettingsError";
    this.file = file;
  }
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
    managedDir: platform === "darwin" ? "/Library/Application Support/ClaudeCode" : null,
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

/** A settings file of the project: settings.json, or settings.local.json for one person. */
function projectSettingsFile(paths: SettingsPaths, name: string): string {
  return path.join(paths.projectDir, ".claude", name);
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
  const file = projectSettingsFile(paths, name);
  const same = (await resolved(file)) === (await resolved(userSettingsFile(paths)));
  return same ? null : readSource(file);
}

/** Each settings source that exists, with its scope, the highest scope first. */
async function scopedSources(paths: SettingsPaths): Promise<ScopedSource[]> {
  const managed = await managedSources(paths);
  const scoped: [Scope, Source | null][] = managed.map((source) => ["managed", source]);
  scoped.push(
    ["local", await projectSource(paths, "settings.local.json")],
    ["project", await projectSource(paths, "settings.json")],
    ["user", await readSource(userSettingsFile(paths))],
  );
  return scoped.filter((each): each is ScopedSource => each[1] !== null);
}

function entriesOf(sources: ScopedSource[]): StatusLineEntry[] {
  return sources
    .filter(([, source]) => source.value.statusLine !== undefined)
    .map(([scope, source]) => ({ scope, file: source.file, statusLine: source.value.statusLine }));
}

/** Each statusLine entry with its scope, the highest scope first. */
export async function statusLineEntries(paths: SettingsPaths): Promise<StatusLineEntry[]> {
  return entriesOf(await scopedSources(paths));
}

/** The options of Brain in a settings object; null when the entry or its options are no object. */
function brainOptions(settings: JsonObject): JsonObject | null {
  const plugin = isObject(settings.pluginConfigs) ? settings.pluginConfigs[PLUGIN_ID] : null;
  return isObject(plugin) && isObject(plugin.options) ? plugin.options : null;
}

/**
 * The switch at the scope of this project: the value of the highest source that sets it (R9.5).
 * A value that is not "on" counts as "off", the default of the option.
 */
function switchOf(sources: ScopedSource[]): SwitchAtScope {
  for (const [, source] of sources) {
    const value = brainOptions(source.value)?.[SWITCH_OPTION];
    if (value !== undefined) {
      return { value: value === "on" ? "on" : "off", file: source.file };
    }
  }
  return { value: "off", file: null };
}

const PLUGIN_LIST = ["claude", "plugin", "list", "--json"];

/**
 * The answer of `claude plugin list --json`: the content of `file` when the command line names
 * one, else the output of the command.
 */
async function pluginList(file: string | null): Promise<unknown> {
  try {
    const text = file === null ? await commandOutput(PLUGIN_LIST) : await Bun.file(file).text();
    return JSON.parse(text ?? "");
  } catch {
    throw new SettingsError(
      file ?? PLUGIN_LIST.join(" "),
      "gives no JSON answer, so the setup cannot find where Brain is installed",
    );
  }
}

/** True for a user or managed install, and for a project or local install of `project`. */
async function isForProject(plugin: JsonObject, project: string): Promise<boolean> {
  if (plugin.scope !== "project" && plugin.scope !== "local") {
    return true;
  }
  return typeof plugin.projectPath === "string" && (await resolved(plugin.projectPath)) === project;
}

/**
 * The settings file that holds the switch for an install of `scope` (R11.8). The setup cannot
 * write the managed settings, so a managed install gets the user settings.
 */
function settingsFileOf(scope: Scope, paths: SettingsPaths): string {
  if (scope === "local") {
    return projectSettingsFile(paths, "settings.local.json");
  }
  if (scope === "project") {
    return projectSettingsFile(paths, "settings.json");
  }
  return userSettingsFile(paths);
}

/**
 * The install of Brain that decides for this project, or null with none (agent's choice 192).
 * `plugins` is the answer of `claude plugin list --json`: one object for each install, with `id`,
 * `scope`, `enabled`, and `projectPath` for a project or local install.
 */
export async function findInstall(plugins: unknown, paths: SettingsPaths): Promise<Install | null> {
  const project = await resolved(paths.projectDir);
  const scopes = new Set<unknown>();
  for (const plugin of Array.isArray(plugins) ? plugins : []) {
    const counts = isObject(plugin) && plugin.id === PLUGIN_ID && plugin.enabled === true;
    if (counts && (await isForProject(plugin, project))) {
      scopes.add(plugin.scope);
    }
  }
  const scope = INSTALL_ORDER.find((each) => scopes.has(each));
  return scope ? { scope, file: settingsFileOf(scope, paths) } : null;
}

/**
 * What the setup must know before its first question (R11.1): the install, the switch, each
 * statusLine entry, and if the record of the font build is in `dataDir`, the plugin data folder.
 */
export async function readSetup(
  paths: SettingsPaths,
  install: Install,
  dataDir: string | null,
): Promise<ReadAnswer> {
  const sources = await scopedSources(paths);
  return {
    result: "ok",
    install,
    switch: switchOf(sources),
    entries: entriesOf(sources),
    fontSetUp: dataDir === null ? null : await Bun.file(path.join(dataDir, FONT_INFO)).exists(),
  };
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
 * Sets only pluginConfigs["brain@acmelabs"].options.statusline, in the settings file of the
 * install (DEC-153, DEC-215). Each other option keeps no stored value, so its default stays live.
 * The answer has the switch at the scope after the write: a higher file can still set the other
 * value.
 */
export async function setStatusline(
  paths: SettingsPaths,
  { scope, file }: Install,
  value: SwitchValue,
): Promise<SwitchResult> {
  const settings = await readSettings(file);
  const root = settings?.value ?? {};
  // Before objectAt adds a key to `root`.
  const differs = settings !== null && isReformatted(root, settings.text);
  const pluginConfigs = objectAt(root, "pluginConfigs", file);
  const plugin = objectAt(pluginConfigs, PLUGIN_ID, file);
  const options = objectAt(plugin, "options", file);
  const unchanged = settings !== null && options[SWITCH_OPTION] === value;
  if (!unchanged) {
    options[SWITCH_OPTION] = value;
    await writeAtomic(file, format(root, settings?.text ?? null));
  }
  return {
    result: unchanged ? "unchanged" : "set",
    scope,
    file,
    value,
    reformatted: differs && !unchanged,
    switch: switchOf(await scopedSources(paths)),
  };
}

const USAGE =
  "bun scripts/statusline/setup/settings.ts read|enable|disable [--data-dir <dir>] [--project <dir>] [--plugin-list <file>] [--managed-dir <dir>] [--managed-plist <file>]";

/** The paths of the command line: the places of the settings, and the two files of a command. */
type Input = SettingsPaths & {
  /** A file with the answer of `claude plugin list --json`; null runs the command. */
  pluginList: string | null;
  /** The plugin data folder, where the font build writes its record; null for none. */
  dataDir: string | null;
};

/** The paths of the command line: the defaults, with each flag in the place of its default. */
function inputFromArgs(flags: string[], defaults: SettingsPaths): Input | string {
  const input: Input = { ...defaults, pluginList: null, dataDir: null };
  const names: Record<string, Exclude<keyof Input, "configDir">> = {
    "--project": "projectDir",
    "--managed-dir": "managedDir",
    "--managed-plist": "managedPlist",
    "--plugin-list": "pluginList",
    "--data-dir": "dataDir",
  };
  for (let index = 0; index < flags.length; index += 2) {
    const name = names[flags[index] ?? ""];
    const value = flags[index + 1];
    if (!name || value === undefined) {
      return `unknown flag or flag with no value: ${flags[index]}`;
    }
    input[name] = path.resolve(value);
  }
  return input;
}

const COMMANDS: Record<string, Command> = {
  read: (input, install) => readSetup(input, install, input.dataDir),
  enable: (input, install) => setStatusline(input, install, "on"),
  disable: (input, install) => setStatusline(input, install, "off"),
};

const NO_INSTALL = {
  result: "no-install",
  message: `Brain is not installed as ${PLUGIN_ID} for this project, so the setup has no settings file for the switch of the statusline. A plugin that --plugin-dir loads is no install.`,
};
/** The answers after which the setup stops: nothing was written. */
const STOPS = new Set(["error", "no-install"]);

type Command = (input: Input, install: Install) => Promise<unknown>;

/** The answer of one command; a SettingsError of any step becomes the answer "error". */
async function answerOf(run: Command, input: Input): Promise<unknown> {
  try {
    const install = await findInstall(await pluginList(input.pluginList), input);
    return install ? await run(input, install) : NO_INSTALL;
  } catch (error) {
    if (error instanceof SettingsError) {
      return { result: "error", file: error.file, message: error.message };
    }
    throw error;
  }
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(
  argv: string[],
  defaults: SettingsPaths = defaultPaths(),
): Promise<number> {
  const [command = "", ...flags] = argv;
  const input = inputFromArgs(flags, defaults);
  const run = Object.hasOwn(COMMANDS, command) ? COMMANDS[command] : undefined;
  if (!run || typeof input === "string") {
    const message = typeof input === "string" ? input : `unknown command: ${command}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  const answer = await answerOf(run, input);
  console.log(JSON.stringify(answer, null, 2));
  return STOPS.has((answer as { result?: string }).result ?? "") ? 1 : 0;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
