import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmod, lstat, mkdir, mkdtemp, rm, stat, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { setStatusline, statusLineEntries } from "../settings";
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

describe("the statusLine command of the person", () => {
  test("reads the scope of each statusLine entry, the highest scope first", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    await Bun.write(
      path.join(paths.projectDir, ".claude", "settings.local.json"),
      JSON.stringify({ statusLine: { type: "command", command: "echo local" } }),
    );

    const entries = await statusLineEntries(paths);

    expect(entries.map((entry) => entry.scope)).toEqual(["local", "user"]);
    expect(entries[0]?.statusLine).toEqual({ type: "command", command: "echo local" });
  });
});

describe("a statusLine command from managed settings", () => {
  test("is found in managed-settings.json, before the entry of the user settings", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    const managedFile = path.join(managedDir, "managed-settings.json");
    await Bun.write(
      managedFile,
      JSON.stringify({ statusLine: { type: "command", command: "/opt/org/statusline" } }),
    );

    const entries = await statusLineEntries(paths);

    expect(entries.map((entry) => [entry.scope, entry.file])).toEqual([
      ["managed", managedFile],
      ["user", path.join(paths.configDir, "settings.json")],
    ]);
  });

  test("is found in a drop-in file of managed-settings.d", async () => {
    const dropIn = path.join(managedDir, "managed-settings.d", "20-ui.json");
    await Bun.write(dropIn, JSON.stringify({ statusLine: { type: "command", command: "org" } }));

    const entries = await statusLineEntries(paths);

    expect(entries).toEqual([
      { scope: "managed", file: dropIn, statusLine: { type: "command", command: "org" } },
    ]);
  });

  test("is found in the cache of server-managed settings in the config folder", async () => {
    const cache = path.join(paths.configDir, "remote-settings.json");
    await Bun.write(cache, JSON.stringify({ statusLine: { type: "command", command: "remote" } }));

    const entries = await statusLineEntries(paths);

    expect(entries[0]).toEqual({
      scope: "managed",
      file: cache,
      statusLine: { type: "command", command: "remote" },
    });
  });
});

describe("a write of the user settings", () => {
  test("keeps the mode of the file", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);
    await chmod(settingsFile, 0o600);

    await setStatusline(paths, "on");

    const settingsStat = await stat(settingsFile);
    expect(settingsStat.mode % 0o1000).toBe(0o600);
  });

  test("writes into the target of a symlinked settings file and keeps the link", async () => {
    const target = path.join(work, "dotfiles-settings.json");
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(target, userSettingsText);
    await symlink(target, settingsFile);

    await setStatusline(paths, "on");

    const link = await lstat(settingsFile);
    expect(link.isSymbolicLink()).toBe(true);
    const written = JSON.parse(await Bun.file(target).text());
    expect(written.pluginConfigs["brain@acmelabs"]).toEqual({ options: { statusline: "on" } });
  });
});

describe("a project folder that is the home folder", () => {
  test("does not report the user settings again as project settings", async () => {
    const home = path.join(work, "home");
    const homePaths = { ...paths, configDir: path.join(home, ".claude"), projectDir: home };
    await Bun.write(path.join(home, ".claude", "settings.json"), userSettingsText);

    const entries = await statusLineEntries(homePaths);

    expect(entries.map((entry) => entry.scope)).toEqual(["user"]);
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

describe("the command of the setup", () => {
  const script = path.join(import.meta.dir, "..", "settings.ts");

  async function run(...args: string[]): Promise<{ code: number; answer: unknown }> {
    const child = Bun.spawn(
      [
        process.execPath,
        script,
        ...args,
        "--project",
        paths.projectDir,
        "--managed-dir",
        managedDir,
        "--managed-plist",
        path.join(work, "no.plist"),
      ],
      { env: { PATH: process.env.PATH, HOME: work, CLAUDE_CONFIG_DIR: paths.configDir } },
    );
    const text = await new Response(child.stdout).text();
    return { code: await child.exited, answer: JSON.parse(text) };
  }

  test("answers in JSON for each step and uses CLAUDE_CONFIG_DIR", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);

    const read = await run("read");
    const enable = await run("enable");
    const disable = await run("disable");

    expect(read).toEqual({
      code: 0,
      answer: {
        entries: [
          {
            scope: "user",
            file: settingsFile,
            statusLine: JSON.parse(userSettingsText).statusLine,
          },
        ],
      },
    });
    expect(enable.answer).toEqual({
      result: "set",
      file: settingsFile,
      value: "on",
      reformatted: false,
    });
    expect(disable.answer).toEqual({
      result: "set",
      file: settingsFile,
      value: "off",
      reformatted: false,
    });
    const end = JSON.parse(await Bun.file(settingsFile).text());
    expect(end.statusLine).toEqual(JSON.parse(userSettingsText).statusLine);
    expect(end.pluginConfigs["brain@acmelabs"]).toEqual({ options: { statusline: "off" } });
  });

  test("exits 1 with the file name for a settings file that is not JSON", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, "{ not json");

    const result = await run("enable");

    expect(result.code).toBe(1);
    expect(result.answer).toMatchObject({ result: "error", file: settingsFile });
    expect(await Bun.file(settingsFile).text()).toBe("{ not json");
  });

  test("exits 2 for an unknown command", async () => {
    const result = await run("remove-all");

    expect(result.code).toBe(2);
    expect(result.answer).toMatchObject({ result: "usage" });
  });
});
