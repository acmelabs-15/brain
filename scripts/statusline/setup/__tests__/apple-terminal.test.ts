import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { mkdtemp, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { familyOf } from "../../font/output";
import { answerOf } from "../apple-terminal";
import type { System } from "../apple-terminal";
import { nerdFontBytes, nerdFontFileName } from "./nerd-font-fixtures";

// Each test has a throwaway settings file, font folder and data folder. No test reads or writes
// the settings of Apple Terminal (the domain com.apple.Terminal), starts Apple Terminal or writes
// into a font folder of the machine.
let work: string;
let prefs: string;

/**
 * A copy of the settings of Apple Terminal with three profiles. The default one is the statusline
 * profile of "Pro v1.2", from an earlier setup. "Wide" has the East Asian setting on.
 */
const SETTINGS = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Default Window Settings</key>
  <string>Pro v1.2 (Brain statusline)</string>
  <key>Window Settings</key>
  <dict>
    <key>Pro v1.2</key>
    <dict>
      <key>name</key><string>Pro v1.2</string>
      <key>type</key><string>Window Settings</string>
      <key>ProfileCurrentVersion</key><real>2.09</real>
      <key>Font</key><data>AQID</data>
      <key>FontHeightSpacing</key><real>1</real>
      <key>columnCount</key><integer>120</integer>
    </dict>
    <key>Pro v1.2 (Brain statusline)</key>
    <dict>
      <key>name</key><string>Pro v1.2 (Brain statusline)</string>
    </dict>
    <key>Wide</key>
    <dict>
      <key>name</key><string>Wide</string>
      <key>EastAsianAmbiguousWide</key><true/>
    </dict>
  </dict>
</dict>
</plist>
`;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-apple-terminal-")));
  prefs = path.join(work, "com.apple.Terminal.plist");
  await writeFile(prefs, SETTINGS);
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

/** The machine of a test: its macOS version, and only throwaway places. */
function system(macos: string | null): System {
  return {
    macos,
    prefs,
    fontFolder: path.join(work, "home", "Library", "Fonts"),
    dataFolder: path.join(work, "data"),
    find: () => Promise.resolve([]),
  };
}

describe("the gate of macOS 26 (R11.4)", () => {
  test("before macOS 26 the setup does not offer Apple Terminal", async () => {
    const { code, answer } = await answerOf(["profiles"], system("15.7.2"));

    expect(code).toBe(1);
    expect(answer).toMatchObject({ result: "not-offered", macos: "15.7.2" });
  });
});

describe("the full font Brain Mono (R10.5)", () => {
  test("the font command builds Brain Mono into the font folder and waits for the system", async () => {
    // The Mono file with the two pill caps and the spacer, which the full font copies.
    const terminal = path.join(work, nerdFontFileName("mono", "Regular"));
    const icons = path.join(work, nerdFontFileName("normal", "Regular"));
    await writeFile(
      terminal,
      nerdFontBytes("mono", "Regular", "3.5.1", [0xe0_b4, 0xe0_b6, 0x28_00]),
    );
    await writeFile(icons, nerdFontBytes("normal", "Regular"));
    const machine = system("27.2.1");
    const file = path.join(machine.fontFolder, "BrainMono.ttf");
    const asked: string[] = [];
    machine.find = (family) => {
      asked.push(family);
      return Promise.resolve([file]);
    };

    const dryRun = await answerOf(["font", terminal, icons, "--dry-run"], machine);
    expect(dryRun.answer).toMatchObject({ result: "would-install", file, removed: [] });
    expect(existsSync(machine.fontFolder)).toBe(false);

    const { code, answer } = await answerOf(["font", terminal, icons], machine);
    expect(code).toBe(0);
    expect(answer).toMatchObject({ result: "installed", file, removed: [], seen: [file] });
    expect(asked).toEqual(["Brain Mono"]);
    expect(await familyOf(file)).toBe("Brain Mono");
    expect(await readdir(machine.fontFolder)).toEqual(["BrainMono.ttf"]);
  });
});

// The script reads a settings file through `osascript`, which only macOS has.
describe.skipIf(process.platform !== "darwin")("the profiles of the person", () => {
  test("from macOS 26 the setup offers Apple Terminal with the profiles of the person", async () => {
    const { code, answer } = await answerOf(["profiles", "--prefs", prefs], system("26.0"));

    expect(code).toBe(0);
    expect(answer).toMatchObject({
      result: "offered",
      macos: "26.0",
      // The statusline profile of an earlier setup is not a profile of the person, and as the
      // default profile it counts as the profile that it came from.
      profiles: [
        { name: "Pro v1.2", isDefault: true, eastAsianAmbiguousWide: false },
        { name: "Wide", isDefault: false, eastAsianAmbiguousWide: true },
      ],
    });
  });
});

describe.skipIf(process.platform !== "darwin")("the statusline profile (R11.7)", () => {
  const write = (...flags: string[]) => answerOf(["write", ...flags], system("27.2.1"));

  /** What `plutil -p` prints for the font value of a profile file: a keyed archive of a font. */
  async function fontArchive(file: string): Promise<string> {
    const font = Bun.spawnSync(["plutil", "-extract", "Font", "raw", "-o", "-", file]);
    const archive = path.join(work, "font.plist");
    await writeFile(archive, Buffer.from(font.stdout.toString(), "base64"));
    return Bun.spawnSync(["plutil", "-p", archive]).stdout.toString();
  }

  test("a write sets a throwaway profile, and a second write changes nothing", async () => {
    const file = path.join(work, "data", "apple-terminal", "Pro v1.2 (Brain statusline).terminal");

    const dryRun = await write("--dry-run");
    expect(dryRun.answer.result).toBe("would-write");
    expect(await Bun.file(file).exists()).toBe(false);

    const first = await write();
    expect(first).toEqual({
      code: 0,
      answer: {
        result: "written",
        file,
        backup: null,
        profile: "Pro v1.2 (Brain statusline)",
        parent: "Pro v1.2",
        font: "BrainMono-Regular",
        fontSize: 16,
        lineSpacing: 0.8333,
      },
    });
    const text = await Bun.file(file).text();
    expect(text).toContain("<key>name</key>\n\t<string>Pro v1.2 (Brain statusline)</string>");
    expect(text).toContain("<key>FontHeightSpacing</key>\n\t<real>0.83330000000000004</real>");
    expect(text).toContain("<key>FontWidthSpacing</key>\n\t<real>1</real>");
    // Each other setting of the person's profile stays.
    expect(text).toContain("<key>columnCount</key>\n\t<integer>120</integer>");
    expect(text).toEndWith("</plist>\n");
    const archive = await fontArchive(file);
    expect(archive).toContain('"BrainMono-Regular"');
    expect(archive).toContain('"NSSize" => 16');
    expect(archive).toContain('"NSName" => <CFKeyedArchiverUID');

    const second = await write();
    expect(second.answer.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(text);
    // The script reads the settings file and never writes it.
    expect(await Bun.file(prefs).text()).toBe(SETTINGS);
  });

  test("a profile with the East Asian setting on stops the setup, and no file is written", async () => {
    const { code, answer } = await write("--profile", "Wide");

    expect(code).toBe(1);
    expect(answer).toMatchObject({ result: "stop", parent: "Wide" });
    expect(answer.message).toContain("Unicode East Asian Ambiguous characters are wide");
    expect(existsSync(path.join(work, "data"))).toBe(false);
  });
});
