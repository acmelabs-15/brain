/**
 * The iTerm2 config of the statusline setup (SPEC-010 R11.7, DEC-148), on macOS. The setup in
 * skills/setup-brain starts this script only after the person says yes, and only after Core Text
 * finds the font Brain (R11.6).
 *
 *   bun scripts/statusline/setup/iterm2.ts profiles [--prefs <plist>]
 *   bun scripts/statusline/setup/iterm2.ts write [--profile <guid>] [--dry-run] [--prefs <plist>]
 *       [--profiles-dir <dir>] [--backup-dir <dir>]
 *
 * The way: a Dynamic Profile. The script does not change the person's profile. It writes a new
 * profile, "<name> (Brain statusline)", into brain-statusline.json in the Dynamic Profiles folder.
 * That profile names the person's profile as its parent and takes each setting from it, except
 * these three: the non-ASCII font on, the non-ASCII font, and the Special Exceptions with the codes
 * of the statusline mapped to Brain. The person then picks that profile in iTerm2, or makes it the
 * default one.
 *
 * Sources, checked 2026-12-01:
 * - Dynamic Profiles: a property list file, JSON allowed, in ~/Library/Application Support/iTerm2/
 *   DynamicProfiles; iTerm2 reloads the folder when it changes; each profile needs a Guid and a
 *   Name; "Every profile preference that iTerm2 supports may be an attribute of a Dynamic Profile";
 *   "Dynamic Profile Parent Name" and, from 3.4.9, "Dynamic Profile Parent GUID" name the parent;
 *   "All files in the folder must be valid property lists. If any is malformed, then no changes
 *   will be processed." https://iterm2.com/documentation-dynamic-profiles.html
 * - Special Exceptions show only when the non-ASCII font is on.
 *   https://iterm2.com/documentation-preferences-profiles-text.html
 * - The profile keys "Special Font Config", "Non Ascii Font" and "Use Non-ASCII Font":
 *   sources/Settings/Profiles/ITAddressBookMgr.h lines 179, 180 and 209. The value of
 *   "Special Font Config" is the JSON of FontTable.Config, { entries: [{ start, count,
 *   destination?, fontName, pointSize? }], version: 2 }, and an entry maps the codes
 *   destination..<destination+count (or start..<start+count) to the font fontName:
 *   sources/Fonts/FontTable.swift lines 143-246. A profile with "Use Non-ASCII Font" off uses no
 *   Special Exceptions: FontTable.swift lines 449-475 (fontTable(forProfile:)). All in
 *   https://github.com/gnachman/iTerm2 at commit c9b64756bb9968d2e6404961153e9f26634c8c70.
 *
 * The copy of an old profile file goes into the backup folder, the parent of the Dynamic Profiles
 * folder by default, never into the Dynamic Profiles folder: iTerm2 would load it as a profile.
 *
 * Each command prints one JSON answer. profiles: { profiles: [{ guid, name, isDefault }] }. write:
 * { result: "written" | "unchanged" | "would-write", file, backup, profile, parent }. Exit 0 for
 * these; exit 1 with result "error" when a file cannot be read or written, or the profile does not
 * exist; exit 2 for a usage error.
 */
import { homedir } from "node:os";
import path from "node:path";

import { readIfPresent } from "../../lib/files";
import { FAMILY, OLD_FONT, STATUSLINE_RANGES } from "./font-map";
import { stamp, writeWithBackup } from "./write";

export type ItermPaths = {
  /** The iTerm2 settings: ~/Library/Preferences/com.googlecode.iterm2.plist. */
  prefs: string;
  /** The Dynamic Profiles folder. */
  profilesDir: string;
  /** The folder of the copy of an old profile file. */
  backupDir: string;
};

/** The settings of a profile of the person that the statusline profile needs. */
export type ParentProfile = {
  guid: string;
  name: string;
  isDefault: boolean;
  /** "Normal Font", such as "Menlo-Regular 13". */
  normalFont: string | null;
  /** "Use Non-ASCII Font". */
  useNonAsciiFont: boolean;
  /** "Non Ascii Font". */
  nonAsciiFont: string | null;
  /** "Special Font Config", the JSON of the Special Exceptions. */
  specialFontConfig: string | null;
};

/** One Special Exception of iTerm2 (FontTable.Entry). */
export type FontTableEntry = {
  start: number;
  count: number;
  destination?: number;
  fontName: string;
  pointSize?: number;
};

export type ProfileResult = {
  result: "written" | "unchanged" | "would-write";
  file: string;
  backup: string | null;
  profile: { guid: string; name: string };
  parent: { guid: string; name: string };
};

export const PROFILE_FILE = "brain-statusline.json";
/** The start of the Guid of a statusline profile; the Guid of its parent follows. */
const GUID_PREFIX = "brain-statusline-";
/** The version of FontTable.Config that iTerm2 writes (FontTable.swift, latestKnownVersion). */
const FONT_CONFIG_VERSION = 2;

/** The code ranges of the statusline font (R11.7, DEC-159): first code and count. */
const BRAIN_RANGES = STATUSLINE_RANGES.map(([first, last]): [number, number] => [
  first,
  last - first + 1,
]);

/** The font name of a Special Exception of an old statusline font (DEC-158). */
const OLD_FONT_NAME = new RegExp(`^${OLD_FONT}`, "u");

/** A file that the script does not read or change, or a profile that does not exist. */
export class ItermConfigError extends Error {
  override name = "ItermConfigError";
}

/** The default places on macOS. */
export function defaultPaths(home: string = homedir()): ItermPaths {
  const support = path.join(home, "Library", "Application Support", "iTerm2");
  return {
    prefs: path.join(home, "Library", "Preferences", "com.googlecode.iterm2.plist"),
    profilesDir: path.join(support, "DynamicProfiles"),
    backupDir: support,
  };
}

/** One value of the settings as plutil prints it in raw form, or null when the key is absent. */
function plistValue(prefs: string, keyPath: string): string | null {
  const read = Bun.spawnSync(["/usr/bin/plutil", "-extract", keyPath, "raw", "-o", "-", prefs]);
  return read.success ? read.stdout.toString().replace(/\n$/u, "") : null;
}

/** Each profile of the iTerm2 settings, in their order. It reads the file only, with plutil. */
export function readProfiles(prefs: string): ParentProfile[] {
  if (!Bun.spawnSync(["/usr/bin/plutil", "-lint", prefs]).success) {
    throw new ItermConfigError(`${prefs}: absent, or not a property list that plutil reads`);
  }
  const count = Number(plistValue(prefs, "New Bookmarks") ?? 0);
  const defaultGuid = plistValue(prefs, "Default Bookmark Guid");
  const profiles: ParentProfile[] = [];
  for (let index = 0; index < count; index += 1) {
    const value = (key: string) => plistValue(prefs, `New Bookmarks.${index}.${key}`);
    const guid = value("Guid");
    if (guid === null) {
      continue;
    }
    profiles.push({
      guid,
      name: value("Name") ?? guid,
      // The statusline profile of this profile as the default counts as this profile.
      isDefault: defaultGuid === guid || defaultGuid === `${GUID_PREFIX}${guid}`,
      normalFont: value("Normal Font"),
      useNonAsciiFont: ["true", "1"].includes(value("Use Non-ASCII Font") ?? ""),
      nonAsciiFont: value("Non Ascii Font"),
      specialFontConfig: value("Special Font Config"),
    });
  }
  return profiles;
}

/** The codes that an entry maps: from its destination when it has one (FontTable.Entry.range). */
function codesOf(entry: FontTableEntry): [number, number] {
  const first = entry.destination ?? entry.start;
  return [first, first + entry.count];
}

/** The entry for the codes first..<end of `entry`, with the font codes that go with them. */
function entryForCodes(entry: FontTableEntry, first: number, end: number): FontTableEntry {
  const shift = first - codesOf(entry)[0];
  return {
    start: entry.start + shift,
    count: end - first,
    ...(entry.destination === undefined ? {} : { destination: entry.destination + shift }),
    fontName: entry.fontName,
    ...(entry.pointSize === undefined ? {} : { pointSize: entry.pointSize }),
  };
}

/** The entries for the codes of `entry` outside the codes of Brain: none, one or two for each range. */
function outsideBrain(entry: FontTableEntry): FontTableEntry[] {
  let ranges: [number, number][] = [codesOf(entry)];
  for (const [brainFirst, brainCount] of BRAIN_RANGES) {
    const brainEnd = brainFirst + brainCount;
    const next: [number, number][] = [];
    for (const [first, end] of ranges) {
      if (first < Math.min(end, brainFirst)) {
        next.push([first, Math.min(end, brainFirst)]);
      }
      if (Math.max(first, brainEnd) < end) {
        next.push([Math.max(first, brainEnd), end]);
      }
    }
    ranges = next;
  }
  return ranges.map(([first, end]) => entryForCodes(entry, first, end));
}

function isCount(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= 0;
}

/** An entry with the fields and types of FontTable.Entry. */
function isFontTableEntry(value: unknown): value is FontTableEntry {
  const entry = value as Partial<FontTableEntry> | null;
  return (
    typeof entry === "object" &&
    entry !== null &&
    isCount(entry.start) &&
    isCount(entry.count) &&
    (entry.destination === undefined || isCount(entry.destination)) &&
    typeof entry.fontName === "string" &&
    (entry.pointSize === undefined || typeof entry.pointSize === "number")
  );
}

/**
 * The entries of a Special Exceptions JSON, or none when iTerm2 would not read it either. An entry
 * that iTerm2 cannot decode is left out.
 */
function parentEntries(config: string | null): FontTableEntry[] {
  try {
    const parsed = JSON.parse(config ?? "") as { entries?: unknown } | null;
    return Array.isArray(parsed?.entries) ? parsed.entries.filter(isFontTableEntry) : [];
  } catch {
    return [];
  }
}

/**
 * The Special Exceptions of the statusline profile: those of the parent when its non-ASCII font is
 * on, without each old statusline font and cut at the codes of Brain, and the map to Brain. They
 * are sorted by their first code, as iTerm2 sorts them.
 */
export function specialFontConfig(parent: ParentProfile): string {
  const kept = parent.useNonAsciiFont
    ? parentEntries(parent.specialFontConfig)
        .filter((entry) => !OLD_FONT_NAME.test(entry.fontName))
        .flatMap(outsideBrain)
    : [];
  const brain = BRAIN_RANGES.map(([start, count]) => ({ start, count, fontName: FAMILY }));
  const entries = [...kept, ...brain].toSorted((a, b) => codesOf(a)[0] - codesOf(b)[0]);
  return JSON.stringify({ entries, version: FONT_CONFIG_VERSION });
}

/** The Dynamic Profile of the statusline for one profile of the person. */
export function statuslineProfile(parent: ParentProfile): Record<string, unknown> {
  if (!parent.useNonAsciiFont && parent.normalFont === null) {
    throw new ItermConfigError(
      `the profile ${parent.name} has no Normal Font, so the non-ASCII font cannot stay as it is`,
    );
  }
  return {
    Name: `${parent.name} (Brain statusline)`,
    Guid: `${GUID_PREFIX}${parent.guid}`,
    "Dynamic Profile Parent Name": parent.name,
    "Dynamic Profile Parent GUID": parent.guid,
    "Use Non-ASCII Font": true,
    // With the non-ASCII font off, the profile draws each code with its normal font. The same font
    // as the non-ASCII font keeps each other code as it was.
    ...(parent.useNonAsciiFont ? {} : { "Non Ascii Font": parent.normalFont }),
    "Special Font Config": specialFontConfig(parent),
  };
}

/** The profiles of the profile file, or none when it is absent. */
async function readProfileFile(
  file: string,
): Promise<{ text: string | null; profiles: Record<string, unknown>[] }> {
  const text = await readIfPresent(file);
  if (text === null) {
    return { text: null, profiles: [] };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new ItermConfigError(`${file}: not valid JSON (${(error as Error).message})`);
  }
  const profiles = (parsed as { Profiles?: unknown } | null)?.Profiles;
  if (!Array.isArray(profiles)) {
    throw new ItermConfigError(`${file}: has no Profiles list`);
  }
  return { text, profiles: profiles as Record<string, unknown>[] };
}

/**
 * Writes the statusline profile of `parent` into the profile file. A profile of an earlier write for
 * the same parent is replaced in its place; each other profile of the file stays.
 */
export async function writeStatuslineProfile(
  paths: ItermPaths,
  parent: ParentProfile,
  options: { dryRun?: boolean; now?: Date } = {},
): Promise<ProfileResult> {
  const file = path.join(paths.profilesDir, PROFILE_FILE);
  const { text, profiles } = await readProfileFile(file);
  const profile = statuslineProfile(parent);
  const index = profiles.findIndex((found) => found.Guid === profile.Guid);
  const next = index === -1 ? [...profiles, profile] : profiles.with(index, profile);
  const nextText = `${JSON.stringify({ Profiles: next }, null, 2)}\n`;
  const answer = {
    file,
    backup: null,
    profile: { guid: String(profile.Guid), name: String(profile.Name) },
    parent: { guid: parent.guid, name: parent.name },
  };
  if (nextText === text) {
    return { ...answer, result: "unchanged" };
  }
  if (options.dryRun) {
    return { ...answer, result: "would-write" };
  }
  const time = stamp(options.now ?? new Date());
  // The copy and the temporary file stay out of the Dynamic Profiles folder: iTerm2 loads each
  // file there, and a malformed or second file stops the load of the folder.
  const backup = await writeWithBackup(file, nextText, {
    backupOf: () => path.join(paths.backupDir, `${PROFILE_FILE}.before-brain-${time}`),
    temporaryDir: paths.backupDir,
  });
  return { ...answer, result: "written", backup };
}

const USAGE =
  "bun scripts/statusline/setup/iterm2.ts profiles|write [--profile <guid>] [--dry-run] [--prefs <plist>] [--profiles-dir <dir>] [--backup-dir <dir>]";

type Flags = { paths: ItermPaths; profile: string | null; dryRun: boolean };

/** The flags of the command line, or an error message. */
function parseFlags(args: string[], defaults: ItermPaths): Flags | string {
  const flags: Flags = { paths: { ...defaults }, profile: null, dryRun: false };
  const places: Record<string, keyof ItermPaths> = {
    "--prefs": "prefs",
    "--profiles-dir": "profilesDir",
    "--backup-dir": "backupDir",
  };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index] ?? "";
    const value = args[index + 1];
    if (flag === "--dry-run") {
      flags.dryRun = true;
    } else if (value === undefined) {
      return `unknown flag or flag with no value: ${flag}`;
    } else if (flag === "--profile") {
      flags.profile = value;
      index += 1;
    } else if (Object.hasOwn(places, flag)) {
      flags.paths[places[flag] as keyof ItermPaths] = path.resolve(value);
      index += 1;
    } else {
      return `unknown flag: ${flag}`;
    }
  }
  return flags;
}

type ProfileList = { profiles: { guid: string; name: string; isDefault: boolean }[] };

/** The answer of one command; a write answers through a promise. */
function run(command: string, flags: Flags): ProfileList | Promise<ProfileResult> {
  const profiles = readProfiles(flags.paths.prefs);
  if (command === "profiles") {
    return { profiles: profiles.map(({ guid, name, isDefault }) => ({ guid, name, isDefault })) };
  }
  const parent = profiles.find((found) =>
    flags.profile === null ? found.isDefault : found.guid === flags.profile,
  );
  if (!parent) {
    throw new ItermConfigError(
      `no profile ${flags.profile ?? "marked as the default"} in ${flags.paths.prefs}`,
    );
  }
  return writeStatuslineProfile(flags.paths, parent, { dryRun: flags.dryRun });
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[], defaults: ItermPaths = defaultPaths()): Promise<number> {
  const [command = "", ...args] = argv;
  const flags = parseFlags(args, defaults);
  if (!["profiles", "write"].includes(command) || typeof flags === "string") {
    const message = typeof flags === "string" ? flags : `unknown command: ${command}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  try {
    console.log(JSON.stringify(await run(command, flags), null, 2));
    return 0;
  } catch (error) {
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
