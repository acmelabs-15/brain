import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { FAMILY } from "../../font/build";
import { familyOf, FONT_INFO } from "../../font/output";
import { writeFont } from "../../font/tables";
import { installFont, systemFontFiles, waitForFont } from "../install-font";
import type { FontFinder } from "../install-font";
import { nerdFontBytes, nerdFontFileName } from "./nerd-font-fixtures";

// Each test has a throwaway home: the font folder and the data folder are in it. No test writes
// into a font folder of the machine.
let work: string;
let terminal: string;
let icons: string;
let fontFolder: string;
let dataFolder: string;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-install-")));
  const source = path.join(work, "nerd-fonts");
  await mkdir(source);
  terminal = path.join(source, nerdFontFileName("mono", "Regular"));
  icons = path.join(source, nerdFontFileName("normal", "Regular"));
  await writeFile(terminal, nerdFontBytes("mono", "Regular"));
  await writeFile(icons, nerdFontBytes("normal", "Regular"));
  fontFolder = path.join(work, "home", "Library", "Fonts");
  dataFolder = path.join(work, "data");
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

/** A stand-in for the font system that finds each file of `found`, after `misses` asks. */
function finder(found: () => string[], misses = 0) {
  let asks = 0;
  const find = (family: string) => {
    asks += 1;
    expect(family).toBe(FAMILY);
    return Promise.resolve(asks > misses ? found() : []);
  };
  return { find, asks: () => asks };
}

const FAST = { timeoutMs: 400, intervalMs: 5 };

/** The names in a folder, sorted. */
async function sortedNames(folder: string): Promise<string[]> {
  const names = await readdir(folder);
  return names.toSorted();
}

describe("installFont (R11.6)", () => {
  test("builds Brain into the font folder, writes the info file and waits for the system", async () => {
    const file = path.join(fontFolder, "Brain.ttf");
    const system = finder(() => [file], 2);
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: system.find,
      ...FAST,
    });
    expect(answer).toMatchObject({
      result: "installed",
      file,
      infoFile: path.join(dataFolder, FONT_INFO),
      removed: [],
      seen: [file],
      nerdFonts: "3.5.1",
    });
    expect(system.asks()).toBe(3);
    expect(await familyOf(file)).toBe(FAMILY);
    expect(await readdir(fontFolder)).toEqual(["Brain.ttf"]);
  });

  test("a font of another file under the name Brain is not the new font: timeout", async () => {
    const other = path.join(work, "elsewhere", "Brain.ttf");
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: () => Promise.resolve([other]),
      ...FAST,
    });
    expect(answer.result).toBe("timeout");
    expect(answer.seen).toEqual([other]);
    expect(answer.message).toContain("does not change a terminal config");
  });

  test("removes an older file of the family Brain (DEC-158)", async () => {
    await mkdir(fontFolder, { recursive: true });
    const old = path.join(fontFolder, "Brain-old.ttf");
    const notdef = { cp: null, contours: [], advance: 1200 };
    const metrics = {
      unitsPerEm: 2000,
      ascent: 1932,
      descent: -572,
      lineGap: 0,
      capHeight: 1432,
      xHeight: 1047,
      underlinePosition: -200,
      underlineThickness: 100,
    };
    await writeFile(old, writeFont([notdef], metrics, new Map([[1, FAMILY]])));
    await writeFile(path.join(fontFolder, "Other.ttf"), "keep");
    const file = path.join(fontFolder, "Brain.ttf");

    const dry = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: () => Promise.resolve([file]),
      dryRun: true,
      ...FAST,
    });
    expect(dry).toMatchObject({ result: "would-install", file, removed: [old], seen: [] });
    expect(await sortedNames(fontFolder)).toEqual(["Brain-old.ttf", "Other.ttf"]);

    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: () => Promise.resolve([file]),
      ...FAST,
    });
    expect(answer.removed).toEqual([old]);
    expect(await sortedNames(fontFolder)).toEqual(["Brain.ttf", "Other.ttf"]);
  });

  test("--dry-run builds in memory and writes nothing", async () => {
    const before = await readdir(work);
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: () => Promise.resolve([]),
      dryRun: true,
      ...FAST,
    });
    expect(answer.result).toBe("would-install");
    expect(await readdir(work)).toEqual(before);
  });

  test("a source font that the build cannot use stops before any write", async () => {
    // The Mono file in the place of the icons is fine; a file that is not a font is not.
    await writeFile(icons, "not a font");
    const stopped = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: () => Promise.resolve([]),
      ...FAST,
    }).catch((error: unknown) => error);
    expect(stopped).toBeInstanceOf(Error);
    expect(await readdir(work)).toEqual(["nerd-fonts"]);
  });
});

/** A stand-in for the font system that knows each font file of `folders`, by its family. */
function fontSystem(...folders: string[]): FontFinder {
  return async (family) => {
    const files: string[] = [];
    for (const folder of folders) {
      for (const name of await readdir(folder).catch(() => [])) {
        const file = path.join(folder, name);
        if ((await familyOf(file)) === family) {
          files.push(file);
        }
      }
    }
    return files;
  };
}

describe("the Nerd Font file for iTerm2 (R11.5, DEC-219)", () => {
  // The `terminal` file of beforeEach is in no font folder, as after a download.
  test("with a download and iTerm2 picked, the terminal file goes into the font folder", async () => {
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: fontSystem(fontFolder),
      iterm2: true,
      ...FAST,
    });

    const file = path.join(fontFolder, path.basename(terminal));
    expect(answer.nerdFont).toEqual({ result: "installed", file });
    expect(await sortedNames(fontFolder)).toEqual(["Brain.ttf", path.basename(terminal)]);
    expect(await Bun.file(file).bytes()).toEqual(await Bun.file(terminal).bytes());
  });

  test("with Ghostty only, no Nerd Font file goes into the font folder", async () => {
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      find: fontSystem(fontFolder),
      ...FAST,
    });

    expect(answer.nerdFont).toBeNull();
    expect(await readdir(fontFolder)).toEqual(["Brain.ttf"]);
  });

  test("when the font system has the font, the setup installs no file", async () => {
    const answer = await installFont({
      terminal,
      icons,
      fontFolder,
      dataFolder,
      // The folder of the terminal file counts as a font folder of the machine.
      find: fontSystem(fontFolder, path.dirname(terminal)),
      iterm2: true,
      ...FAST,
    });

    expect(answer.nerdFont).toEqual({ result: "present", file: terminal });
    expect(await readdir(fontFolder)).toEqual(["Brain.ttf"]);
  });
});

describe("waitForFont", () => {
  test("compares real paths, so a symlinked folder still matches", async () => {
    const real = path.join(work, "real");
    await mkdir(real);
    const file = path.join(real, "Brain.ttf");
    await writeFile(file, "");
    const linked = path.join(work, "linked");
    await Bun.$`ln -s ${real} ${linked}`.quiet();
    const answer = await waitForFont(path.join(linked, "Brain.ttf"), () => Promise.resolve([file]));
    expect(answer.found).toBe(true);
  });
});

describe("systemFontFiles: the font system of the machine, read only", () => {
  test.if(process.platform === "darwin")(
    "macOS: Core Text gives the file of a family",
    async () => {
      expect(await systemFontFiles("Menlo")).toContain("/System/Library/Fonts/Menlo.ttc");
      expect(await systemFontFiles("No Such Family Brain Test")).toEqual([]);
    },
  );
});

const SCRIPT = path.join(import.meta.dir, "..", "install-font.ts");

describe("the command", () => {
  /** Runs the script with a throwaway home; the cache of the Bun transpiler is off. */
  function run(args: string[], env: Record<string, string> = {}) {
    const home = path.join(work, "home");
    return Bun.spawnSync(["bun", SCRIPT, ...args], {
      env: {
        PATH: process.env.PATH ?? "",
        HOME: home,
        BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0",
        ...env,
      },
    });
  }

  test("exits 2 for a usage error", () => {
    for (const args of [[], ["install", terminal], ["wait", "--timeout", "x"], ["copy"]]) {
      const usage = run(args);
      expect(usage.exitCode).toBe(2);
      expect(JSON.parse(usage.stdout.toString()).result).toBe("usage");
    }
    // install needs a data folder: --data-dir or CLAUDE_PLUGIN_DATA.
    expect(run(["install", terminal, icons]).exitCode).toBe(2);
  });

  test("wait accepts --dry-run and answers found or timeout", () => {
    const wait = run(["wait", "--timeout", "0", "--dry-run"]);
    expect(["found", "timeout"]).toContain(JSON.parse(wait.stdout.toString()).result);
    expect(wait.exitCode).not.toBe(2);
  });

  test("install --dry-run writes nothing in the throwaway home", async () => {
    await mkdir(path.join(work, "home"));
    const dry = run(["install", terminal, icons, "--data-dir", dataFolder, "--dry-run"]);
    expect(dry.exitCode).toBe(0);
    const answer = JSON.parse(dry.stdout.toString());
    expect(answer.result).toBe("would-install");
    expect(answer.file).toStartWith(path.join(work, "home"));
    expect(await readdir(path.join(work, "home"))).toEqual([]);
    expect(await readdir(work)).not.toContain("data");
  });
});
