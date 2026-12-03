/**
 * The setup of the statusline for Apple Terminal (SPEC-010 R11.4, R11.7, DEC-160), on macOS 26 or
 * newer. The setup in skills/setup-brain starts this script.
 *
 *   bun scripts/statusline/setup/apple-terminal.ts profiles [--prefs <plist>]
 *
 * The gate: Apple Terminal shows 24-bit colors from macOS 26 (RES-287 part 2), so on an older
 * macOS, and on another platform, each command answers "not-offered" and does nothing more. The
 * macOS version comes from `sw_vers -productVersion`, such as "27.2.1".
 *
 * Each command prints one JSON answer. profiles: { result: "offered", macos, profiles: [{ name,
 * isDefault, eastAsianAmbiguousWide }] }; a profile that an earlier setup made is not in the list.
 * Exit 0 for it; exit 1 with result "not-offered" on a machine that the gate stops, and with result
 * "error" for a settings file that the script cannot read; exit 2 for a usage error.
 */
import { homedir } from "node:os";
import path from "node:path";

import { readIfPresent } from "../../lib/files";
import { compareVersions } from "./checks";
import { commandOutput } from "./command";
import { systemFontFiles } from "./install-font";
import type { FontFinder } from "./install-font";
import { fontInstallFolder } from "./nerd-font";
import { stamp, writeWithBackup } from "./write";

/** The first macOS on which Apple Terminal shows 24-bit colors (RES-287 part 2). */
export const MINIMUM_MACOS = "26";

/** The machine that the script runs on. The tests give throwaway places. */
export type System = {
  /** The macOS version, such as "27.2.1"; null on another platform. */
  macos: string | null;
  /** The settings of Apple Terminal: ~/Library/Preferences/com.apple.Terminal.plist. */
  prefs: string;
  /** The font folder of the person: ~/Library/Fonts. */
  fontFolder: string;
  /** The data folder of the plugin (CLAUDE_PLUGIN_DATA), when the host gives it. */
  dataFolder: string | undefined;
  find: FontFinder;
};

type Answer = { code: number; answer: Record<string, unknown> };

/** The macOS version that `sw_vers` gives, or null on another platform. */
async function macosVersion(): Promise<string | null> {
  const output = await commandOutput(["/usr/bin/sw_vers", "-productVersion"]);
  return output?.trim() || null;
}

/** The machine of the person. */
export async function thisSystem(home: string = homedir()): Promise<System> {
  return {
    macos: await macosVersion(),
    prefs: path.join(home, "Library", "Preferences", "com.apple.Terminal.plist"),
    fontFolder: fontInstallFolder("darwin", process.env, home),
    dataFolder: process.env.CLAUDE_PLUGIN_DATA,
    find: systemFontFiles("darwin"),
  };
}

/** The answer of the gate for a machine that it stops, or null. */
function gate(macos: string | null): Answer | null {
  if (macos !== null && compareVersions(macos, MINIMUM_MACOS) >= 0) {
    return null;
  }
  const machine = macos === null ? "is not a Mac" : `has macOS ${macos}`;
  return {
    code: 1,
    answer: {
      result: "not-offered",
      macos,
      message: `Apple Terminal shows the colors of the statusline from macOS ${MINIMUM_MACOS}. This machine ${machine}, so the setup does not set up Apple Terminal.`,
    },
  };
}

/** A profile of the person in the settings of Apple Terminal. */
export type TerminalProfile = {
  name: string;
  /** The profile of new windows ("Default Window Settings"). */
  isDefault: boolean;
  /** The setting "Unicode East Asian Ambiguous characters are wide" of the profile. */
  eastAsianAmbiguousWide: boolean;
};

/** The end of the name of a profile that the setup makes: "<name> (Brain statusline)". */
const STATUSLINE_PROFILE = " (Brain statusline)";
/** The folder of the profile files in the data folder of the plugin. */
const PROFILE_FOLDER = "apple-terminal";

/** A settings file that the script cannot read, or a profile that does not exist. */
export class AppleTerminalError extends Error {
  override name = "AppleTerminalError";
}

/**
 * JavaScript for Automation with Foundation, which macOS has built in: the names of the profiles
 * in a settings file, the East Asian setting of each, and the default profile. The file is an
 * argument of run(), never a part of the script text. A profile is an entry of the dictionary
 * "Window Settings" (RES-287 part 4). The script reads the file only; it starts no program.
 */
const READ_PROFILES = `
ObjC.import("Foundation");
function run(argv) {
  const prefs = $.NSDictionary.dictionaryWithContentsOfFile(argv[0]);
  const settings = prefs.isNil() ? prefs : prefs.objectForKey("Window Settings");
  if (settings.isNil()) {
    return "null";
  }
  const defaultName = prefs.objectForKey("Default Window Settings");
  const profiles = ObjC.deepUnwrap(settings.allKeys).map((name) => {
    const wide = settings.objectForKey(name).objectForKey("EastAsianAmbiguousWide");
    return { name, eastAsianAmbiguousWide: !wide.isNil() && Boolean(wide.boolValue) };
  });
  return JSON.stringify({ defaultName: defaultName.isNil() ? null : defaultName.js, profiles });
}
`;

/** The answer of a script of JavaScript for Automation, or null when it does not run. */
async function automation(script: string, ...args: string[]): Promise<string | null> {
  const output = await commandOutput(["osascript", "-l", "JavaScript", "-e", script, ...args]);
  return output === null ? null : output.replace(/\n$/u, "");
}

/**
 * The profiles of the person in a settings file of Apple Terminal, sorted by name. A profile that
 * an earlier setup made is not in the list; as the default profile it counts as the profile that
 * it came from.
 */
export async function readProfiles(prefs: string): Promise<TerminalProfile[]> {
  const read = JSON.parse((await automation(READ_PROFILES, prefs)) ?? "null") as {
    defaultName: string | null;
    profiles: { name: string; eastAsianAmbiguousWide: boolean }[];
  } | null;
  if (read === null) {
    throw new AppleTerminalError(
      `${prefs}: absent, or it has no profile. Open Apple Terminal one time, then start the setup again.`,
    );
  }
  return read.profiles
    .filter(({ name }) => !name.endsWith(STATUSLINE_PROFILE))
    .map((profile) => ({
      ...profile,
      isDefault: [profile.name, `${profile.name}${STATUSLINE_PROFILE}`].includes(
        read.defaultName ?? "",
      ),
    }))
    .toSorted((a, b) => a.name.localeCompare(b.name));
}

/**
 * The font of the statusline profile: the full font Brain Mono (R10.5, DEC-169) by its PostScript
 * name, at the one size and line spacing that the Apple Terminal test passed (RES-296, test D).
 */
export const FONT = { postScriptName: "BrainMono-Regular", size: 16 };
export const LINE_SPACING = 0.8333;

/**
 * The font value of a profile: a keyed archive of a font, here as an XML property list. It has
 * the form of the archive that the profiles of the Apple Terminal test held (RES-296): the
 * PostScript name, the size and the flags 16. An entry { CF$UID: n } points to object n.
 */
const FONT_ARCHIVE = `<plist version="1.0"><dict>
<key>$archiver</key><string>NSKeyedArchiver</string>
<key>$version</key><integer>100000</integer>
<key>$top</key><dict><key>root</key><dict><key>CF$UID</key><integer>1</integer></dict></dict>
<key>$objects</key><array>
  <string>$null</string>
  <dict>
    <key>$class</key><dict><key>CF$UID</key><integer>3</integer></dict>
    <key>NSName</key><dict><key>CF$UID</key><integer>2</integer></dict>
    <key>NSSize</key><real>${FONT.size}</real>
    <key>NSfFlags</key><integer>16</integer>
  </dict>
  <string>${FONT.postScriptName}</string>
  <dict>
    <key>$classname</key><string>NSFont</string>
    <key>$classes</key><array><string>NSFont</string><string>NSObject</string></array>
  </dict>
</array>
</dict></plist>`;

/**
 * JavaScript for Automation with Foundation: the text of a profile file (.terminal, an XML
 * property list with the keys of one profile, RES-287 part 4). It is a copy of one profile of a
 * settings file with a new name, the font archive in binary form, the line spacing, and the
 * character spacing 1. run() gets the settings file, the profile, the new name, the font archive
 * and the line spacing. The script reads the file only; it starts no program.
 */
const BUILD_PROFILE = `
ObjC.import("Foundation");
function run(argv) {
  const [prefs, parent, name, fontArchive, lineSpacing] = argv;
  const lists = $.NSPropertyListSerialization;
  const settings = $.NSDictionary.dictionaryWithContentsOfFile(prefs).objectForKey("Window Settings");
  const profile = $.NSMutableDictionary.dictionaryWithDictionary(settings.objectForKey(parent));
  const archive = lists.propertyListWithDataOptionsFormatError(
    $(fontArchive).dataUsingEncoding($.NSUTF8StringEncoding), 0, null, null);
  const font = lists.dataWithPropertyListFormatOptionsError(
    archive, $.NSPropertyListBinaryFormat_v1_0, 0, null);
  profile.setObjectForKey($(name), "name");
  profile.setObjectForKey($("Window Settings"), "type");
  profile.setObjectForKey(font, "Font");
  profile.setObjectForKey($.NSNumber.numberWithDouble(Number(lineSpacing)), "FontHeightSpacing");
  profile.setObjectForKey($.NSNumber.numberWithDouble(1), "FontWidthSpacing");
  const text = lists.dataWithPropertyListFormatOptionsError(
    profile, $.NSPropertyListXMLFormat_v1_0, 0, null);
  return $.NSString.alloc.initWithDataEncoding(text, $.NSUTF8StringEncoding).js;
}
`;

export type ProfileResult = {
  result: "written" | "unchanged" | "would-write";
  /** The profile file that Apple Terminal opens. */
  file: string;
  backup: string | null;
  /** The name of the statusline profile. */
  profile: string;
  /** The profile of the person that it is a copy of. */
  parent: string;
  font: string;
  fontSize: number;
  lineSpacing: number;
};

/**
 * Writes the profile file of the statusline profile of `parent` into `folder`. Apple Terminal adds
 * the profile to its settings when it opens the file; this script changes no setting.
 */
export async function writeStatuslineProfile(
  prefs: string,
  parent: TerminalProfile,
  folder: string,
  options: { dryRun?: boolean; now?: Date } = {},
): Promise<ProfileResult> {
  const profile = `${parent.name}${STATUSLINE_PROFILE}`;
  const file = path.join(folder, `${profile.replaceAll("/", "-")}.terminal`);
  const text = await automation(
    BUILD_PROFILE,
    prefs,
    parent.name,
    profile,
    FONT_ARCHIVE,
    String(LINE_SPACING),
  );
  if (text === null) {
    throw new AppleTerminalError(`${prefs}: the setup cannot copy the profile ${parent.name}`);
  }
  const answer = {
    file,
    backup: null,
    profile,
    parent: parent.name,
    font: FONT.postScriptName,
    fontSize: FONT.size,
    lineSpacing: LINE_SPACING,
  };
  if (`${text}\n` === (await readIfPresent(file))) {
    return { ...answer, result: "unchanged" };
  }
  if (options.dryRun) {
    return { ...answer, result: "would-write" };
  }
  const time = stamp(options.now ?? new Date());
  const backup = await writeWithBackup(file, `${text}\n`, {
    backupOf: (target) => `${target}.before-brain-${time}`,
  });
  return { ...answer, result: "written", backup };
}

const USAGE =
  "bun scripts/statusline/setup/apple-terminal.ts profiles [--prefs <plist>] | write [--profile <name>] [--data-dir <dir>] [--prefs <plist>] [--dry-run]";

type Flags = {
  prefs: string;
  profile: string | null;
  dataFolder: string | undefined;
  dryRun: boolean;
};

/** The flags of the command line, or an error message. */
function parseFlags(args: string[], system: System): Flags | string {
  const flags: Flags = {
    prefs: system.prefs,
    profile: null,
    dataFolder: system.dataFolder,
    dryRun: false,
  };
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index] ?? "";
    const value = args[index + 1];
    if (flag === "--dry-run") {
      flags.dryRun = true;
      continue;
    }
    if (value === undefined) {
      return `unknown flag or flag with no value: ${flag}`;
    }
    if (flag === "--profile") {
      flags.profile = value;
    } else if (flag === "--prefs") {
      flags.prefs = path.resolve(value);
    } else if (flag === "--data-dir") {
      flags.dataFolder = path.resolve(value);
    } else {
      return `unknown flag: ${flag}`;
    }
    index += 1;
  }
  return flags;
}

/** The answer of one command on a machine that the gate lets pass. */
async function run(command: string, flags: Flags, system: System): Promise<Answer> {
  const profiles = await readProfiles(flags.prefs);
  if (command === "profiles") {
    return { code: 0, answer: { result: "offered", macos: system.macos, profiles } };
  }
  const parent = profiles.find((found) =>
    flags.profile === null ? found.isDefault : found.name === flags.profile,
  );
  if (!parent) {
    throw new AppleTerminalError(
      `no profile ${flags.profile ?? "marked as the default"} of the person in ${flags.prefs}`,
    );
  }
  if (parent.eastAsianAmbiguousWide) {
    // Unicode gives each private-use code the width "Ambiguous", so with this setting each pill
    // cap, divider and icon of the statusline is two cells wide (RES-287 part 3).
    return {
      code: 1,
      answer: {
        result: "stop",
        parent: parent.name,
        message: `The profile ${parent.name} of Apple Terminal has the setting "Unicode East Asian Ambiguous characters are wide" on. With it, each round end, divider and icon of the statusline is two cells wide, so the setup does not use this profile. Turn the setting off in Terminal > Settings > Profiles > Advanced, or name another profile. Then start the setup again.`,
      },
    };
  }
  if (!flags.dataFolder) {
    throw new AppleTerminalError("write needs --data-dir or CLAUDE_PLUGIN_DATA");
  }
  const folder = path.join(flags.dataFolder, PROFILE_FOLDER);
  const answer = await writeStatuslineProfile(flags.prefs, parent, folder, flags);
  return { code: 0, answer };
}

/** The answer of one command and its exit code. */
export async function answerOf(argv: string[], system: System): Promise<Answer> {
  const [command = "", ...args] = argv;
  const flags = parseFlags(args, system);
  if (!["profiles", "write"].includes(command) || typeof flags === "string") {
    const message = typeof flags === "string" ? flags : `unknown command: ${command}`;
    return { code: 2, answer: { result: "usage", message, usage: USAGE } };
  }
  const stopped = gate(system.macos);
  if (stopped) {
    return stopped;
  }
  try {
    return await run(command, flags, system);
  } catch (error) {
    if (!(error instanceof AppleTerminalError)) {
      throw error;
    }
    return { code: 1, answer: { result: "error", message: error.message } };
  }
}

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[], system?: System): Promise<number> {
  const { code, answer } = await answerOf(argv, system ?? (await thisSystem()));
  console.log(JSON.stringify(answer, null, 2));
  return code;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
