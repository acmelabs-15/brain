import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { answerOf } from "../apple-terminal";
import type { System } from "../apple-terminal";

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
