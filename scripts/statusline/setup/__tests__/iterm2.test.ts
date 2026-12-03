import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { readProfiles, writeStatuslineProfile } from "../iterm2";
import type { ItermPaths, ParentProfile } from "../iterm2";
import { nerdFontBytes, nerdFontFileName } from "./nerd-font-fixtures";

// Each test has a throwaway settings file, Dynamic Profiles folder and copy folder. No test reads
// or writes the real iTerm2 settings or ~/Library.
let work: string;
let paths: ItermPaths;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-iterm2-")));
  paths = {
    prefs: path.join(work, "com.googlecode.iterm2.plist"),
    profilesDir: path.join(work, "iTerm2", "DynamicProfiles"),
    backupDir: path.join(work, "iTerm2"),
  };
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const firstWrite = new Date("2026-12-01T10:00:00.000Z");
const secondWrite = new Date("2026-12-01T11:00:00.000Z");

/** A profile with the non-ASCII font off: its old Special Exceptions have no effect. */
const defaultProfile: ParentProfile = {
  guid: "AAAA-1",
  name: "Default",
  isDefault: true,
  normalFont: "GoogleSansCodeNFM 16",
  useNonAsciiFont: false,
  nonAsciiFont: "Monaco 12",
  specialFontConfig: JSON.stringify({
    entries: [{ start: 0x26_00, count: 0x1_00, fontName: "Apple Symbols" }],
    version: 2,
  }),
};

/** A profile with the non-ASCII font on and Special Exceptions of its own. */
const workProfile: ParentProfile = {
  guid: "BBBB-2",
  name: "Work",
  isDefault: false,
  normalFont: "Menlo-Regular 13",
  useNonAsciiFont: true,
  nonAsciiFont: "SymbolsNFM 13",
  specialFontConfig: JSON.stringify({
    entries: [
      { start: 0xe0_00, count: 0x19_00, fontName: "Symbols Nerd Font Mono" },
      { start: 0x16_a0, count: 0x40, fontName: "Statusline Bar 18" },
      { start: 0x10_00_00, count: 0x20, fontName: "Statusline Bar 18" },
      { start: 0xf_00_01, count: 0x20, destination: 0xf_ff_f0, fontName: "Remap Font" },
      { start: 0x25_00, count: 0x80, fontName: "Fira Code", pointSize: 14 },
    ],
    version: 2,
  }),
};

/** The Special Exceptions of the font Brain alone, in the form of iTerm2 (FontTable.Config). */
const brainEntries = [
  { start: 0x14_00, count: 0x2_80, fontName: "Brain" },
  { start: 0x16_a0, count: 0x40, fontName: "Brain" },
  { start: 0x2c_00, count: 0x60, fontName: "Brain" },
  { start: 0x2c_80, count: 6, fontName: "Brain" },
  { start: 0xa6_40, count: 0x27, fontName: "Brain" },
  { start: 0xe0_d6, count: 2, fontName: "Brain" },
  { start: 0x10_00_00, count: 0x1_00_00, fontName: "Brain" },
];

const defaultStatuslineProfile = {
  Name: "Default (Brain statusline)",
  Guid: "brain-statusline-AAAA-1",
  "Dynamic Profile Parent Name": "Default",
  "Dynamic Profile Parent GUID": "AAAA-1",
  "Use Non-ASCII Font": true,
  "Non Ascii Font": "GoogleSansCodeNFM 16",
  "Special Font Config": JSON.stringify({ entries: brainEntries, version: 2 }),
};

const workStatuslineProfile = {
  Name: "Work (Brain statusline)",
  Guid: "brain-statusline-BBBB-2",
  "Dynamic Profile Parent Name": "Work",
  "Dynamic Profile Parent GUID": "BBBB-2",
  "Use Non-ASCII Font": true,
  "Special Font Config": JSON.stringify({
    entries: [
      { start: 0x14_00, count: 0x2_80, fontName: "Brain" },
      { start: 0x16_a0, count: 0x40, fontName: "Brain" },
      { start: 0x25_00, count: 0x80, fontName: "Fira Code", pointSize: 14 },
      { start: 0x2c_00, count: 0x60, fontName: "Brain" },
      { start: 0x2c_80, count: 6, fontName: "Brain" },
      { start: 0xa6_40, count: 0x27, fontName: "Brain" },
      { start: 0xe0_00, count: 0xd6, fontName: "Symbols Nerd Font Mono" },
      { start: 0xe0_d6, count: 2, fontName: "Brain" },
      { start: 0xe0_d8, count: 0x18_28, fontName: "Symbols Nerd Font Mono" },
      { start: 0xf_00_01, count: 0x10, destination: 0xf_ff_f0, fontName: "Remap Font" },
      { start: 0x10_00_00, count: 0x1_00_00, fontName: "Brain" },
    ],
    version: 2,
  }),
};

async function profileFile(): Promise<unknown> {
  return JSON.parse(await Bun.file(path.join(paths.profilesDir, "brain-statusline.json")).text());
}

/** The Special Exceptions of the first profile of the profile file. */
async function specialExceptions(): Promise<unknown> {
  const { Profiles } = (await profileFile()) as { Profiles: Record<string, string>[] };
  return JSON.parse(Profiles[0]?.["Special Font Config"] ?? "{}").entries;
}

describe("the Dynamic Profile of the statusline", () => {
  test("a profile with the non-ASCII font off gets it on with its own font, and only the map to Brain", async () => {
    const answer = await writeStatuslineProfile(paths, defaultProfile, { now: firstWrite });

    expect(answer.result).toBe("written");
    expect(answer.backup).toBeNull();
    expect(await profileFile()).toEqual({ Profiles: [defaultStatuslineProfile] });
  });

  test("keeps the Special Exceptions of the profile, cuts them at the codes of Brain, and removes Statusline Bar", async () => {
    await writeStatuslineProfile(paths, workProfile, { now: firstWrite });

    expect(await profileFile()).toEqual({ Profiles: [workStatuslineProfile] });
  });

  test("maps the two round ends of a pill, U+E0B4 and U+E0B6, to the font of the ends", async () => {
    await writeStatuslineProfile(paths, defaultProfile, {
      now: firstWrite,
      endsFont: "GoogleSansCodeNFM",
    });

    expect(await specialExceptions()).toEqual([
      ...brainEntries.slice(0, 5),
      { start: 0xe0_b4, count: 1, fontName: "GoogleSansCodeNFM" },
      { start: 0xe0_b6, count: 1, fontName: "GoogleSansCodeNFM" },
      ...brainEntries.slice(5),
    ]);
  });

  test("a write twice for two profiles gives the same file, with a copy outside the Dynamic Profiles folder", async () => {
    await writeStatuslineProfile(paths, defaultProfile, { now: firstWrite });
    const second = await writeStatuslineProfile(paths, workProfile, { now: secondWrite });
    const file = path.join(paths.profilesDir, "brain-statusline.json");
    const after = await Bun.file(file).text();

    const again = [
      await writeStatuslineProfile(paths, defaultProfile, { now: secondWrite }),
      await writeStatuslineProfile(paths, workProfile, { now: secondWrite }),
    ];

    expect(again.map((answer) => answer.result)).toEqual(["unchanged", "unchanged"]);
    expect(await Bun.file(file).text()).toBe(after);
    expect(await profileFile()).toEqual({
      Profiles: [defaultStatuslineProfile, workStatuslineProfile],
    });
    expect(second.backup).toBe(
      path.join(paths.backupDir, "brain-statusline.json.before-brain-2026-12-01T11-00-00-000Z"),
    );
    expect(await readdir(paths.profilesDir)).toEqual(["brain-statusline.json"]);
  });

  test("the profile of an earlier setup with three ranges is replaced by the one with seven ranges", async () => {
    const file = path.join(paths.profilesDir, "brain-statusline.json");
    const earlier = {
      ...defaultStatuslineProfile,
      "Special Font Config": JSON.stringify({
        entries: [
          { start: 0x16_a0, count: 0x40, fontName: "Brain" },
          { start: 0xe0_d6, count: 2, fontName: "Brain" },
          { start: 0x10_00_00, count: 0x1_00_00, fontName: "Brain" },
        ],
        version: 2,
      }),
    };
    await mkdir(paths.profilesDir, { recursive: true });
    await Bun.write(file, `${JSON.stringify({ Profiles: [earlier] }, null, 2)}\n`);

    const first = await writeStatuslineProfile(paths, defaultProfile, { now: firstWrite });
    const second = await writeStatuslineProfile(paths, defaultProfile, { now: secondWrite });

    expect([first.result, second.result]).toEqual(["written", "unchanged"]);
    expect(await profileFile()).toEqual({ Profiles: [defaultStatuslineProfile] });
  });

  test("cuts a Special Exception of the profile at the codes of a script block that Brain takes", async () => {
    const cyrillic = {
      ...workProfile,
      specialFontConfig: JSON.stringify({
        entries: [{ start: 0xa6_40, count: 0x60, fontName: "Old Cyrillic" }],
        version: 2,
      }),
    };

    await writeStatuslineProfile(paths, cyrillic, { now: firstWrite });

    const [profile] = ((await profileFile()) as { Profiles: Record<string, string>[] }).Profiles;
    expect(JSON.parse(profile?.["Special Font Config"] ?? "").entries).toEqual([
      { start: 0x14_00, count: 0x2_80, fontName: "Brain" },
      { start: 0x16_a0, count: 0x40, fontName: "Brain" },
      { start: 0x2c_00, count: 0x60, fontName: "Brain" },
      { start: 0x2c_80, count: 6, fontName: "Brain" },
      { start: 0xa6_40, count: 0x27, fontName: "Brain" },
      { start: 0xa6_67, count: 0x39, fontName: "Old Cyrillic" },
      { start: 0xe0_d6, count: 2, fontName: "Brain" },
      { start: 0x10_00_00, count: 0x1_00_00, fontName: "Brain" },
    ]);
  });

  test("refuses a profile with no normal font, because the non-ASCII font would change", async () => {
    const bare = { ...defaultProfile, normalFont: null };

    await expect(writeStatuslineProfile(paths, bare, { now: firstWrite })).rejects.toThrow(
      "Normal Font",
    );
    expect(await readdir(work)).toEqual([]);
  });

  test("a dry run writes nothing", async () => {
    const answer = await writeStatuslineProfile(paths, workProfile, {
      dryRun: true,
      now: firstWrite,
    });

    expect(answer.result).toBe("would-write");
    expect(answer.profile).toEqual({
      guid: "brain-statusline-BBBB-2",
      name: "Work (Brain statusline)",
    });
    expect(await readdir(work)).toEqual([]);
  });

  test("refuses a profile file that is not a JSON object with Profiles, and writes nothing", async () => {
    const file = path.join(paths.profilesDir, "brain-statusline.json");
    await mkdir(paths.profilesDir, { recursive: true });
    await Bun.write(file, "not json");

    await expect(writeStatuslineProfile(paths, workProfile, { now: firstWrite })).rejects.toThrow(
      "brain-statusline.json",
    );
    expect(await Bun.file(file).text()).toBe("not json");
    expect(await readdir(paths.backupDir)).toEqual(["DynamicProfiles"]);
  });
});

/** The iTerm2 settings of two profiles, as a binary property list like the real file. */
async function writePrefs(defaultGuid = "AAAA-1"): Promise<void> {
  const settings = {
    "Default Bookmark Guid": defaultGuid,
    "New Bookmarks": [
      {
        Guid: "AAAA-1",
        Name: "Default",
        "Normal Font": "GoogleSansCodeNFM 16",
        "Use Non-ASCII Font": false,
        "Non Ascii Font": "Monaco 12",
        "Special Font Config": defaultProfile.specialFontConfig,
      },
      {
        Guid: "BBBB-2",
        Name: "Work",
        "Normal Font": "Menlo-Regular 13",
        "Use Non-ASCII Font": true,
        "Non Ascii Font": "SymbolsNFM 13",
        "Special Font Config": workProfile.specialFontConfig,
      },
      { Guid: "CCCC-3", Name: "Bare" },
    ],
  };
  const json = path.join(work, "settings.json");
  await Bun.write(json, JSON.stringify(settings));
  const converted = Bun.spawnSync(["plutil", "-convert", "binary1", "-o", paths.prefs, json]);
  expect(converted.success).toBe(true);
}

describe.skipIf(process.platform !== "darwin")("the iTerm2 settings, with plutil of macOS", () => {
  test("reads each profile with its fonts and Special Exceptions", async () => {
    await writePrefs();

    expect(readProfiles(paths.prefs)).toEqual([
      defaultProfile,
      workProfile,
      {
        guid: "CCCC-3",
        name: "Bare",
        isDefault: false,
        normalFont: null,
        useNonAsciiFont: false,
        nonAsciiFont: null,
        specialFontConfig: null,
      },
    ]);
  });

  test("the command writes a Dynamic Profile that plutil reads as a property list", async () => {
    await writePrefs();
    const script = path.join(import.meta.dir, "..", "iterm2.ts");
    const child = Bun.spawn(
      [
        process.execPath,
        script,
        "write",
        "--profile",
        "BBBB-2",
        "--prefs",
        paths.prefs,
        "--profiles-dir",
        paths.profilesDir,
        "--backup-dir",
        paths.backupDir,
      ],
      { env: { PATH: process.env.PATH, HOME: path.join(work, "home") } },
    );
    const answer = JSON.parse(await new Response(child.stdout).text());
    const file = path.join(paths.profilesDir, "brain-statusline.json");
    const plist = Bun.spawnSync(["plutil", "-convert", "xml1", "-o", "-", file]);

    expect(await child.exited).toBe(0);
    expect(answer.result).toBe("written");
    expect(plist.success).toBe(true);
    expect(plist.stdout.toString()).toContain("<key>Use Non-ASCII Font</key>\n\t\t\t<true/>");
    expect(await profileFile()).toEqual({ Profiles: [workStatuslineProfile] });
  });

  test("the command lists the profiles with the default one marked", async () => {
    await writePrefs();
    const script = path.join(import.meta.dir, "..", "iterm2.ts");
    const child = Bun.spawn([process.execPath, script, "profiles", "--prefs", paths.prefs], {
      env: { PATH: process.env.PATH, HOME: path.join(work, "home") },
    });
    const answer = JSON.parse(await new Response(child.stdout).text());

    expect(await child.exited).toBe(0);
    expect(answer).toEqual({
      profiles: [
        { guid: "AAAA-1", name: "Default", isDefault: true },
        { guid: "BBBB-2", name: "Work", isDefault: false },
        { guid: "CCCC-3", name: "Bare", isDefault: false },
      ],
    });
  });

  async function write(...flags: string[]): Promise<{ code: number; answer: { result?: string } }> {
    const script = path.join(import.meta.dir, "..", "iterm2.ts");
    const child = Bun.spawn(
      [
        process.execPath,
        script,
        "write",
        ...flags,
        "--prefs",
        paths.prefs,
        "--profiles-dir",
        paths.profilesDir,
        "--backup-dir",
        paths.backupDir,
      ],
      { env: { PATH: process.env.PATH, HOME: path.join(work, "home") } },
    );
    const answer = JSON.parse(await new Response(child.stdout).text());
    return { code: await child.exited, answer };
  }

  test("the command with no --profile writes the profile for the default profile", async () => {
    await writePrefs();

    const { code, answer } = await write();

    expect(code).toBe(0);
    expect(answer.result).toBe("written");
    expect(await profileFile()).toEqual({ Profiles: [defaultStatuslineProfile] });
  });

  test("with the statusline profile as the default, the command with no --profile uses its parent", async () => {
    await writePrefs("brain-statusline-BBBB-2");

    const { code, answer } = await write();

    expect(code).toBe(0);
    expect(answer.result).toBe("written");
    expect(await profileFile()).toEqual({ Profiles: [workStatuslineProfile] });
  });

  test("the command with --nerd-font takes the font of the ends from the PostScript name of that file", async () => {
    await writePrefs();
    const terminal = path.join(work, nerdFontFileName("mono", "SemiBold"));
    await Bun.write(terminal, nerdFontBytes("mono", "SemiBold"));

    const { code } = await write("--nerd-font", terminal);

    expect(code).toBe(0);
    expect(await specialExceptions()).toContainEqual({
      start: 0xe0_b4,
      count: 1,
      fontName: "GoogleSansCodeNFM-SemiBold",
    });
  });

  test("the command exits 1 for a profile that does not exist, and writes nothing", async () => {
    await writePrefs();

    const { code, answer } = await write("--profile", "ZZZZ-9");

    expect(code).toBe(1);
    expect(answer.result).toBe("error");
    expect(await Bun.file(path.join(paths.profilesDir, "brain-statusline.json")).exists()).toBe(
      false,
    );
  });
});
