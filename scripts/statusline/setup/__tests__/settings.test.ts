import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmod, lstat, mkdir, mkdtemp, rm, stat, symlink } from "node:fs/promises";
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

describe("no statusLine command is lost", () => {
  test("move-out refuses while a previous entry exists, and writes nothing", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    const previousFile = path.join(paths.configDir, "brain-statusline-previous.json");
    await Bun.write(settingsFile, userSettingsText);
    const previousText = `{"file":"${settingsFile}","position":0,"statusLine":{"type":"command","command":"old"}}`;
    await Bun.write(previousFile, previousText);

    expect(await moveOut(paths)).toEqual({ result: "previous-exists", file: previousFile });
    expect(await Bun.file(settingsFile).text()).toBe(userSettingsText);
    expect(await Bun.file(previousFile).text()).toBe(previousText);
  });

  test("move-back refuses when the user settings have a new statusLine entry", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);
    await moveOut(paths);
    const newText = '{\n  "statusLine": {\n    "type": "command",\n    "command": "new"\n  }\n}\n';
    await Bun.write(settingsFile, newText);

    expect(await moveBack(paths)).toEqual({ result: "conflict", file: settingsFile });
    expect(await Bun.file(settingsFile).text()).toBe(newText);
    expect(
      await Bun.file(path.join(paths.configDir, "brain-statusline-previous.json")).exists(),
    ).toBe(true);
  });

  test("move-back writes only the user settings file of the config folder", async () => {
    const elsewhere = path.join(work, "elsewhere.json");
    await Bun.write(
      path.join(paths.configDir, "brain-statusline-previous.json"),
      JSON.stringify({ file: elsewhere, position: 0, statusLine: { type: "command" } }),
    );

    await expect(moveBack(paths)).rejects.toThrow("is not the user settings file");
    expect(await Bun.file(elsewhere).exists()).toBe(false);
  });

  test("move-back does not need the project settings to be valid", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    await moveOut(paths);
    await Bun.write(path.join(paths.projectDir, ".claude", "settings.json"), "{ broken");

    const back = await moveBack(paths);

    expect(back.result).toBe("moved");
  });
});

describe("a write of the user settings", () => {
  test("keeps the mode of the file", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);
    await chmod(settingsFile, 0o600);

    await moveOut(paths);
    await setStatusline(paths, "on");

    const settingsStat = await stat(settingsFile);
    const previousStat = await stat(path.join(paths.configDir, "brain-statusline-previous.json"));
    expect(settingsStat.mode % 0o1000).toBe(0o600);
    expect(previousStat.mode % 0o1000).toBe(0o600);
  });

  test("writes into the target of a symlinked settings file and keeps the link", async () => {
    const target = path.join(work, "dotfiles-settings.json");
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(target, userSettingsText);
    await symlink(target, settingsFile);

    await moveOut(paths);
    await moveBack(paths);

    const link = await lstat(settingsFile);
    expect(link.isSymbolicLink()).toBe(true);
    expect(await Bun.file(target).text()).toBe(userSettingsText);
  });
});

describe("a project folder that is the home folder", () => {
  test("does not report the user settings again as project settings", async () => {
    const home = path.join(work, "home");
    const homePaths = { ...paths, configDir: path.join(home, ".claude"), projectDir: home };
    await Bun.write(path.join(home, ".claude", "settings.json"), userSettingsText);

    const report = await readStatusLine(homePaths);

    expect(report.entries.map((entry) => entry.scope)).toEqual(["user"]);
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
    const out = await run("move-out");
    const enable = await run("enable");
    const disable = await run("disable");
    const back = await run("move-back");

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
        previous: null,
      },
    });
    expect(out).toEqual({
      code: 0,
      answer: { result: "moved", file: settingsFile, reformatted: false, stillSet: [] },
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
    expect(back.code).toBe(0);
    const end = JSON.parse(await Bun.file(settingsFile).text());
    expect(end.statusLine).toEqual(JSON.parse(userSettingsText).statusLine);
    expect(end.pluginConfigs["brain@acmelabs"]).toEqual({ options: { statusline: "off" } });
  });

  test("exits 1 and moves nothing for a managed statusLine command", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    const managedFile = path.join(managedDir, "managed-settings.json");
    await Bun.write(managedFile, '{"statusLine":{"type":"command","command":"org"}}');

    expect(await run("move-out")).toEqual({
      code: 1,
      answer: { result: "managed", file: managedFile },
    });
    expect(await Bun.file(path.join(paths.configDir, "settings.json")).text()).toBe(
      userSettingsText,
    );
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
