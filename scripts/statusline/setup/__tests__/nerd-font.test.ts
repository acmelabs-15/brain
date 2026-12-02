import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { findNerdFont, nerdFontFolders } from "../nerd-font";
import { nerdFontBytes, nerdFontFileName } from "./nerd-font-fixtures";
import type { Variant } from "./nerd-font-fixtures";

// Each test has a throwaway folder. No test reads a font folder of the machine.
let work: string;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-nerd-font-")));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

/** Writes one stand-in file of the Nerd Font into `folder` and gives its path. */
async function put(folder: string, variant: Variant, style: string, release = "3.5.1") {
  await mkdir(folder, { recursive: true });
  const file = path.join(folder, nerdFontFileName(variant, style));
  await writeFile(file, nerdFontBytes(variant, style, release));
  return file;
}

describe("nerdFontFolders (R11.5)", () => {
  test("macOS: the font folder of the person and of the system", () => {
    expect(nerdFontFolders("darwin", {}, "/Users/a")).toEqual([
      "/Users/a/Library/Fonts",
      "/Library/Fonts",
    ]);
  });

  test("Linux: the XDG data folder, else ~/.local/share, and the old ~/.fonts", () => {
    expect(nerdFontFolders("linux", {}, "/home/a")).toEqual([
      "/home/a/.local/share/fonts",
      "/home/a/.fonts",
    ]);
    expect(nerdFontFolders("linux", { XDG_DATA_HOME: "/data" }, "/home/a")).toEqual([
      "/data/fonts",
      "/home/a/.fonts",
    ]);
    // A relative XDG_DATA_HOME is not valid: the XDG Base Directory spec says to ignore it.
    expect(nerdFontFolders("linux", { XDG_DATA_HOME: "data" }, "/home/a")[0]).toBe(
      "/home/a/.local/share/fonts",
    );
  });
});

describe("findNerdFont (R11.5)", () => {
  test("finds a style with its Mono file for the metrics and its normal file for the icons", async () => {
    const fonts = path.join(work, "fonts");
    const mono = await put(fonts, "mono", "SemiBold");
    const normal = await put(fonts, "normal", "SemiBold");
    await put(fonts, "propo", "SemiBold");
    const answer = await findNerdFont({ folders: [fonts] });
    expect(answer).toEqual({
      result: "found",
      styles: [{ style: "SemiBold", release: "3.5.1", terminal: mono, icons: normal }],
      older: [],
    });
  });

  test("finds files in a subfolder, gives each complete style once, Regular first", async () => {
    const fonts = path.join(work, "fonts");
    const nested = path.join(fonts, "GoogleSansCodeNF");
    await put(nested, "mono", "Bold");
    await put(nested, "normal", "Bold");
    await put(nested, "mono", "Regular");
    await put(nested, "normal", "Regular");
    // A Mono file without its normal file is not a complete style.
    await put(nested, "mono", "Light");
    const answer = await findNerdFont({ folders: [fonts, fonts, path.join(work, "absent")] });
    expect(answer.styles.map((style) => style.style)).toEqual(["Regular", "Bold"]);
  });

  test("lists an older release apart and takes the newest release of a style", async () => {
    const old = path.join(work, "old");
    const recent = path.join(work, "recent");
    const oldMono = await put(old, "mono", "Regular", "3.4.0");
    await put(old, "normal", "Regular", "3.4.0");
    await put(recent, "mono", "Medium", "3.5.0");
    await put(recent, "normal", "Medium", "3.5.0");
    const newer = path.join(work, "newer");
    const newMono = await put(newer, "mono", "Medium", "3.6.0");
    await put(newer, "normal", "Medium", "3.6.0");
    const answer = await findNerdFont({ folders: [old, recent, newer] });
    expect(answer.styles).toEqual([
      {
        style: "Medium",
        release: "3.6.0",
        terminal: newMono,
        icons: path.join(newer, nerdFontFileName("normal", "Medium")),
      },
    ]);
    expect(answer.older).toContainEqual({ file: oldMono, release: "3.4.0" });
    expect(answer.older).toHaveLength(2);
  });

  test("answers none for no font, an older font only, or a file that is not a font", async () => {
    const fonts = path.join(work, "fonts");
    await mkdir(fonts);
    await writeFile(path.join(fonts, "GoogleSansCodeNerdFontMono-Regular.ttf"), "not a font");
    expect(await findNerdFont({ folders: [fonts] })).toEqual({
      result: "none",
      styles: [],
      older: [],
    });
    await put(fonts, "normal", "Regular", "3.4.0");
    const answer = await findNerdFont({ folders: [fonts] });
    expect(answer.result).toBe("none");
    expect(answer.older).toHaveLength(1);
  });

  test("adds the files that fc-list gives (Linux)", async () => {
    const elsewhere = path.join(work, "usr", "share", "fonts");
    const mono = await put(elsewhere, "mono", "Regular");
    const normal = await put(elsewhere, "normal", "Regular");
    const answer = await findNerdFont({
      folders: [],
      fcList: () => Promise.resolve([mono, normal, path.join(work, "gone.ttf")]),
    });
    expect(answer.styles).toEqual([
      { style: "Regular", release: "3.5.1", terminal: mono, icons: normal },
    ]);
  });

  test("reads only and writes nothing", async () => {
    const fonts = path.join(work, "fonts");
    await put(fonts, "mono", "Regular");
    const before = await readdir(fonts);
    await findNerdFont({ folders: [fonts] });
    expect(await readdir(fonts)).toEqual(before);
  });
});
