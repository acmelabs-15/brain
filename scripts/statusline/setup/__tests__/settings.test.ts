import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmod, lstat, mkdir, mkdtemp, readdir, rm, stat, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { setStatusline, statusLineEntries } from "../settings";
import type { Install, SettingsPaths } from "../settings";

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

const script = path.join(import.meta.dir, "..", "settings.ts");

/** One install of Brain in the answer of `claude plugin list --json` (Claude Code 2.1.335). */
function install(scope: string, projectPath?: string): Record<string, unknown> {
  return {
    id: "brain@acmelabs",
    version: "0.13.0",
    scope,
    enabled: true,
    ...(projectPath === undefined ? {} : { projectPath }),
  };
}

function userInstall(): Install {
  return { scope: "user", file: path.join(paths.configDir, "settings.json") };
}

/** A settings file that sets only the switch of the statusline. */
const on = '{"pluginConfigs":{"brain@acmelabs":{"options":{"statusline":"on"}}}}';
const off = '{"pluginConfigs":{"brain@acmelabs":{"options":{"statusline":"off"}}}}';

/**
 * Runs the script with `plugins` as the answer of `claude plugin list --json`, given as a file. No
 * test runs `claude`.
 */
async function run(
  plugins: unknown[] | string,
  ...args: string[]
): Promise<{ code: number; answer: unknown }> {
  const pluginList = path.join(work, "plugin-list.json");
  await Bun.write(pluginList, typeof plugins === "string" ? plugins : JSON.stringify(plugins));
  const child = Bun.spawn(
    [
      process.execPath,
      script,
      ...args,
      "--plugin-list",
      pluginList,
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

    await setStatusline(paths, userInstall(), "on");

    const settingsStat = await stat(settingsFile);
    expect(settingsStat.mode % 0o1000).toBe(0o600);
  });

  test("writes into the target of a symlinked settings file and keeps the link", async () => {
    const target = path.join(work, "dotfiles-settings.json");
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(target, userSettingsText);
    await symlink(target, settingsFile);

    await setStatusline(paths, userInstall(), "on");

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

    const answer = await setStatusline(paths, userInstall(), "on");

    expect(answer).toEqual({
      result: "set",
      scope: "user",
      file: settingsFile,
      value: "on",
      reformatted: false,
      switch: { value: "on", file: settingsFile },
    });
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

    await setStatusline(paths, userInstall(), "off");

    expect(await Bun.file(settingsFile).text()).toBe(
      '{\n    "pluginConfigs": {\n        "brain@acmelabs": {\n            "options": {\n                "statusline": "off",\n                "statuslineAllOptions": "on"\n            }\n        }\n    }\n}\n',
    );
  });

  test("creates the user settings file when there is none", async () => {
    const answer = await setStatusline(paths, userInstall(), "on");

    expect(answer.result).toBe("set");
    expect(await Bun.file(path.join(paths.configDir, "settings.json")).text()).toBe(
      '{\n  "pluginConfigs": {\n    "brain@acmelabs": {\n      "options": {\n        "statusline": "on"\n      }\n    }\n  }\n}\n',
    );
  });

  test("writes nothing when the switch already has the value", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    const text = '{"pluginConfigs":{"brain@acmelabs":{"options":{"statusline":"off"}}}}';
    await Bun.write(settingsFile, text);

    const answer = await setStatusline(paths, userInstall(), "off");

    expect(answer.result).toBe("unchanged");
    expect(await Bun.file(settingsFile).text()).toBe(text);
  });
});

describe("read: the install scope of the plugin and its settings file", () => {
  // Each row: the name, the installs of `claude plugin list --json` for a project folder, the
  // scope that decides, and its settings file below the work folder.
  const installs: [string, (project: string) => unknown[], string, string][] = [
    ["a user install", () => [install("user")], "user", "config/settings.json"],
    [
      "a project install of this project",
      (project) => [install("project", project)],
      "project",
      "project/.claude/settings.json",
    ],
    [
      "a project install of another project, which does not count",
      () => [install("project", "/another/project"), install("user")],
      "user",
      "config/settings.json",
    ],
    [
      "a local and a project install, where local decides",
      (project) => [install("project", project), install("local", project)],
      "local",
      "project/.claude/settings.local.json",
    ],
    [
      "a managed install, which gives the user settings",
      () => [install("managed")],
      "managed",
      "config/settings.json",
    ],
  ];

  test.each(installs)("%s", async (_name, plugins, scope, file) => {
    const read = await run(plugins(paths.projectDir), "read");

    expect(read.code).toBe(0);
    expect(read.answer).toMatchObject({ install: { scope, file: path.join(work, file) } });
  });

  test("no install stops the setup", async () => {
    const read = await run([{ id: "other@market", scope: "user", enabled: true }], "read");

    expect(read.code).toBe(1);
    expect(read.answer).toMatchObject({ result: "no-install" });
  });
});

describe("the statusline switch of a project install", () => {
  test("goes into .claude/settings.json of the project, and no file of the config folder changes", async () => {
    await Bun.write(path.join(paths.configDir, "settings.json"), userSettingsText);
    paths.projectDir = path.join(work, "new-project");
    const projectFile = path.join(paths.projectDir, ".claude", "settings.json");

    const enable = await run([install("project", paths.projectDir)], "enable");

    expect(enable).toMatchObject({
      code: 0,
      answer: { result: "set", scope: "project", file: projectFile },
    });
    expect(await Bun.file(projectFile).text()).toBe(
      '{\n  "pluginConfigs": {\n    "brain@acmelabs": {\n      "options": {\n        "statusline": "on"\n      }\n    }\n  }\n}\n',
    );
    expect(await readdir(paths.configDir)).toEqual(["settings.json"]);
    expect(await Bun.file(path.join(paths.configDir, "settings.json")).text()).toBe(
      userSettingsText,
    );
  });

  test("disable names a higher file that still sets on", async () => {
    const projectFile = path.join(paths.projectDir, ".claude", "settings.json");
    const localFile = path.join(paths.projectDir, ".claude", "settings.local.json");
    await Bun.write(projectFile, on);
    await Bun.write(localFile, on);

    const disable = await run([install("project", paths.projectDir)], "disable");

    expect(disable.answer).toMatchObject({
      result: "set",
      file: projectFile,
      value: "off",
      switch: { value: "on", file: localFile },
    });
    expect(JSON.parse(await Bun.file(projectFile).text())).toEqual(JSON.parse(off));
    expect(await Bun.file(localFile).text()).toBe(on);
  });
});

describe("read: the switch and the font", () => {
  test("gives the value of the switch at the scope, with the highest file that sets it", async () => {
    const localFile = path.join(paths.projectDir, ".claude", "settings.local.json");
    await Bun.write(path.join(paths.configDir, "settings.json"), on);
    await Bun.write(path.join(paths.projectDir, ".claude", "settings.json"), on);
    await Bun.write(localFile, off);

    const read = await run([install("project", paths.projectDir)], "read");

    expect(read.answer).toMatchObject({ switch: { value: "off", file: localFile } });
  });

  test("says if the record of the font build is in the plugin data folder", async () => {
    const dataDir = path.join(work, "data");

    const before = await run([install("user")], "read", "--data-dir", dataDir);
    await Bun.write(path.join(dataDir, "statusline-font.json"), "{}");
    const after = await run([install("user")], "read", "--data-dir", dataDir);

    expect(before.answer).toMatchObject({ fontSetUp: false });
    expect(after.answer).toMatchObject({ fontSetUp: true });
  });
});

describe("the command of the setup", () => {
  test("answers in JSON for each step and uses CLAUDE_CONFIG_DIR", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, userSettingsText);

    const read = await run([install("user")], "read");
    const enable = await run([install("user")], "enable");
    const disable = await run([install("user")], "disable");

    expect(read).toEqual({
      code: 0,
      answer: {
        result: "ok",
        install: { scope: "user", file: settingsFile },
        switch: { value: "off", file: null },
        entries: [
          {
            scope: "user",
            file: settingsFile,
            statusLine: JSON.parse(userSettingsText).statusLine,
          },
        ],
        fontSetUp: null,
      },
    });
    expect(enable.answer).toEqual({
      result: "set",
      scope: "user",
      file: settingsFile,
      value: "on",
      reformatted: false,
      switch: { value: "on", file: settingsFile },
    });
    expect(disable.answer).toEqual({
      result: "set",
      scope: "user",
      file: settingsFile,
      value: "off",
      reformatted: false,
      switch: { value: "off", file: settingsFile },
    });
    const end = JSON.parse(await Bun.file(settingsFile).text());
    expect(end.statusLine).toEqual(JSON.parse(userSettingsText).statusLine);
    expect(end.pluginConfigs["brain@acmelabs"]).toEqual({ options: { statusline: "off" } });
  });

  test("exits 1 with the file name for a settings file that is not JSON", async () => {
    const settingsFile = path.join(paths.configDir, "settings.json");
    await Bun.write(settingsFile, "{ not json");

    const result = await run([install("user")], "enable");

    expect(result.code).toBe(1);
    expect(result.answer).toMatchObject({ result: "error", file: settingsFile });
    expect(await Bun.file(settingsFile).text()).toBe("{ not json");
  });

  test("exits 1 with result error when the answer of the plugin list is not JSON", async () => {
    const result = await run("claude: command not found", "read");

    expect(result.code).toBe(1);
    expect(result.answer).toMatchObject({ result: "error" });
  });

  test("exits 2 for an unknown command", async () => {
    const result = await run([install("user")], "remove-all");

    expect(result.code).toBe(2);
    expect(result.answer).toMatchObject({ result: "usage" });
  });
});
