import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { moveBack, moveOut, readStatusLine, setStatusline } from "../settings";
import type { SettingsPaths } from "../settings";

// Each test has a throwaway config folder, project folder and managed folder. No test reads or
// writes the real ~/.claude.
let work: string;
let paths: SettingsPaths;
let managedDir: string;

beforeEach(async () => {
  work = await mkdtemp(path.join(tmpdir(), "brain-statusline-settings-"));
  managedDir = path.join(work, "managed");
  paths = {
    configDir: path.join(work, "config"),
    projectDir: path.join(work, "project"),
    managedDir,
    managedPlist: null,
  };
  await mkdir(paths.configDir, { recursive: true });
  await mkdir(path.join(paths.projectDir, ".claude"), { recursive: true });
  await mkdir(managedDir, { recursive: true });
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const userSettingsText = `{
  "$schema": "https://json.schemastore.org/claude-code-settings.json",
  "model": "opus",
  "statusLine": {
    "type": "command",
    "command": "bun ~/.claude/statusline.ts",
    "padding": 0
  },
  "pluginConfigs": {
    "flightdeck@claude-flightdeck": {
      "options": {
        "motion": "on"
      }
    }
  }
}
`;

describe("the statusLine command of the user settings", () => {
  test("moves out to the previous file and back, and the settings file is equal to the start", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);

    const out = await moveOut(paths);
    expect(out.result).toBe("moved");
    const between = JSON.parse(await Bun.file(settingsFile).text());
    expect(between.statusLine).toBeUndefined();
    expect(between.model).toBe("opus");
    const previous = JSON.parse(
      await Bun.file(path.join(paths.configDir, "brain-statusline-previous.json")).text(),
    );
    expect(previous.statusLine).toEqual({
      type: "command",
      command: "bun ~/.claude/statusline.ts",
      padding: 0,
    });

    const back = await moveBack(paths);
    expect(back.result).toBe("moved");
    const end = await Bun.file(settingsFile).text();
    expect(JSON.parse(end)).toEqual(JSON.parse(userSettingsText));
    expect(Object.keys(JSON.parse(end))).toEqual([
      "$schema",
      "model",
      "statusLine",
      "pluginConfigs",
    ]);
    expect(end).toBe(userSettingsText);
    expect(
      await Bun.file(path.join(paths.configDir, "brain-statusline-previous.json")).exists(),
    ).toBe(false);
  });

  test("reads the scope of each statusLine entry, the highest scope first", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    await Bun.write(
      path.join(paths.projectDir, ".claude", "settings.local.json"),
      JSON.stringify({ statusLine: { type: "command", command: "echo local" } }),
    );

    const report = await readStatusLine(paths);

    expect(report.entries.map((entry) => entry.scope)).toEqual(["local", "user"]);
    expect(report.entries[0]?.statusLine).toEqual({ type: "command", command: "echo local" });
    expect(report.previous).toBeNull();
  });
});

describe("a statusLine command from managed settings", () => {
  test("is reported and not moved", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);
    const managedFile = path.join(managedDir, "managed-settings.json");
    await Bun.write(
      managedFile,
      JSON.stringify({ statusLine: { type: "command", command: "/opt/org/statusline" } }),
    );

    const out = await moveOut(paths);

    expect(out).toEqual({ result: "managed", file: managedFile });
    expect(await Bun.file(settingsFile).text()).toBe(userSettingsText);
    expect(
      await Bun.file(path.join(paths.configDir, "brain-statusline-previous.json")).exists(),
    ).toBe(false);
  });

  test("is found in a drop-in file of managed-settings.d", async () => {
    const dropIn = path.join(managedDir, "managed-settings.d", "20-ui.json");
    await Bun.write(dropIn, JSON.stringify({ statusLine: { type: "command", command: "org" } }));

    const report = await readStatusLine(paths);

    expect(report.entries).toEqual([
      { scope: "managed", file: dropIn, statusLine: { type: "command", command: "org" } },
    ]);
  });

  test("is found in the cache of server-managed settings in the config folder", async () => {
    const cache = path.join(paths.configDir, "remote-settings.json");
    await Bun.write(cache, JSON.stringify({ statusLine: { type: "command", command: "remote" } }));

    const report = await readStatusLine(paths);

    expect(report.entries[0]).toEqual({
      scope: "managed",
      file: cache,
      statusLine: { type: "command", command: "remote" },
    });
  });
});

describe("the statusline switch of the user settings", () => {
  test("sets only options.statusline of brain@acmelabs and keeps each other key", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);

    const answer = await setStatusline(paths, "on");

    expect(answer).toEqual({ result: "set", file: settingsFile, value: "on", reformatted: false });
    const after = JSON.parse(await Bun.file(settingsFile).text());
    expect(after.pluginConfigs).toEqual({
      "flightdeck@claude-flightdeck": { options: { motion: "on" } },
      "brain@acmelabs": { options: { statusline: "on" } },
    });
    expect(after.statusLine).toEqual(JSON.parse(userSettingsText).statusLine);
    expect(after.model).toBe("opus");
  });

  test("turns off and keeps the other options of brain@acmelabs and the indent", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(
      settingsFile,
      '{\n    "pluginConfigs": {\n        "brain@acmelabs": {\n            "options": {\n                "statusline": "on",\n                "statuslineAllOptions": "on"\n            }\n        }\n    }\n}\n',
    );

    await setStatusline(paths, "off");

    expect(await Bun.file(settingsFile).text()).toBe(
      '{\n    "pluginConfigs": {\n        "brain@acmelabs": {\n            "options": {\n                "statusline": "off",\n                "statuslineAllOptions": "on"\n            }\n        }\n    }\n}\n',
    );
  });

  test("creates the user settings file when there is none", async () => {
    const answer = await setStatusline(paths, "on");

    expect(answer.result).toBe("set");
    expect(await Bun.file(path.join(paths.configDir, "settings.json")).text()).toBe(
      '{\n  "pluginConfigs": {\n    "brain@acmelabs": {\n      "options": {\n        "statusline": "on"\n      }\n    }\n  }\n}\n',
    );
  });

  test("writes nothing when the switch already has the value", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    const text = '{"pluginConfigs":{"brain@acmelabs":{"options":{"statusline":"off"}}}}';
    await Bun.write(settingsFile, text);

    const answer = await setStatusline(paths, "off");

    expect(answer.result).toBe("unchanged");
    expect(await Bun.file(settingsFile).text()).toBe(text);
  });
});
