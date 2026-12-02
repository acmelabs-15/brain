import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import {
  archiveMembers,
  downloadNerdFont,
  findNerdFont,
  NERD_FONTS_DOWNLOAD,
  NerdFontDownloadError,
  nerdFontFolders,
} from "../nerd-font";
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

/** The error with which `promise` stops. */
async function failure(promise: Promise<unknown>): Promise<Error> {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error("the promise did not stop with an error");
}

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

describe("archiveMembers: the safe members of the archive", () => {
  test("keeps the Mono and normal fonts and the license files, skips the rest", () => {
    expect(
      archiveMembers([
        "GoogleSansCodeNerdFont-Regular.ttf",
        "GoogleSansCodeNerdFontMono-SemiBoldItalic.ttf",
        "GoogleSansCodeNerdFontPropo-Regular.ttf",
        "OFL.txt",
        "README.md",
        "other.txt",
        "",
      ]),
    ).toEqual([
      "GoogleSansCodeNerdFont-Regular.ttf",
      "GoogleSansCodeNerdFontMono-SemiBoldItalic.ttf",
      "OFL.txt",
      "README.md",
    ]);
  });

  test("refuses an absolute name, a parent folder and a member in a subfolder", () => {
    for (const name of ["/etc/passwd", "../OFL.txt", "a/../../OFL.txt", "fonts/OFL.txt"]) {
      expect(() => archiveMembers(["OFL.txt", name])).toThrow(NerdFontDownloadError);
    }
  });

  test("refuses a member that occurs two times", () => {
    const name = "GoogleSansCodeNerdFont-Regular.ttf";
    expect(() => archiveMembers([name, "OFL.txt", name])).toThrow("two times");
  });

  test("refuses an archive with no font", () => {
    expect(() => archiveMembers(["OFL.txt"])).toThrow("no font file");
  });
});

describe("downloadNerdFont (R11.5)", () => {
  let server: ReturnType<typeof Bun.serve>;
  let requests: number;
  let archive: Uint8Array;
  let archiveStatus: number;

  beforeEach(() => {
    requests = 0;
    archiveStatus = 200;
    server = Bun.serve({
      port: 0,
      hostname: "127.0.0.1",
      fetch() {
        requests += 1;
        return new Response(archive, { status: archiveStatus });
      },
    });
  });

  afterEach(async () => {
    await server.stop(true);
  });

  /** A .tar.xz of the given members, made with the tar of the system. */
  async function makeArchive(build: (folder: string) => Promise<string[]>): Promise<Uint8Array> {
    const members = path.join(work, "archive-source");
    await mkdir(members, { recursive: true });
    const names = await build(members);
    const file = path.join(work, "GoogleSansCode.tar.xz");
    const tar = Bun.spawnSync(["tar", "-cJf", file, "-C", members, ...names]);
    expect(tar.exitCode).toBe(0);
    const bytes = await Bun.file(file).bytes();
    await rm(members, { recursive: true });
    await rm(file);
    return bytes;
  }

  /** The archive of Nerd Fonts in small: two styles of each variant and the license. */
  function release(): Promise<Uint8Array> {
    return makeArchive(async (folder) => {
      const names: string[] = [];
      for (const variant of ["normal", "mono", "propo"] as const) {
        for (const style of ["Regular", "SemiBold"]) {
          const name = nerdFontFileName(variant, style);
          await writeFile(path.join(folder, name), nerdFontBytes(variant, style, "3.5.1"));
          names.push(name);
        }
      }
      await writeFile(path.join(folder, "OFL.txt"), "SIL Open Font License 1.1");
      return [...names, "OFL.txt"];
    });
  }

  function source(sha256?: string) {
    return {
      release: "3.5.1",
      url: `http://127.0.0.1:${server.port}/GoogleSansCode.tar.xz`,
      sha256: sha256 ?? new Bun.CryptoHasher("sha256").update(archive).digest("hex"),
    };
  }

  test("pins release 3.5.1 and the SHA-256 of its archive (RES-274 part 5)", () => {
    expect(NERD_FONTS_DOWNLOAD).toEqual({
      release: "3.5.1",
      url: "https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/GoogleSansCode.tar.xz",
      sha256: "b5a2a79b6ac0f021049c63b67bb42a1dcf81d5bc4e447fc6205c79d969605f42",
    });
  });

  test("downloads, checks the SHA-256, extracts the Mono and normal fonts", async () => {
    archive = await release();
    const folder = path.join(work, "data", "nerd-fonts", "3.5.1");
    const answer = await downloadNerdFont(folder, { source: source() });
    expect(answer.result).toBe("downloaded");
    expect(answer.styles.map((style) => [style.style, style.terminal])).toEqual([
      ["Regular", path.join(folder, "GoogleSansCodeNerdFontMono-Regular.ttf")],
      ["SemiBold", path.join(folder, "GoogleSansCodeNerdFontMono-SemiBold.ttf")],
    ]);
    const extracted = await readdir(folder);
    expect(extracted.toSorted()).toEqual([
      "GoogleSansCodeNerdFont-Regular.ttf",
      "GoogleSansCodeNerdFont-SemiBold.ttf",
      "GoogleSansCodeNerdFontMono-Regular.ttf",
      "GoogleSansCodeNerdFontMono-SemiBold.ttf",
      "OFL.txt",
    ]);
    // No archive and no temporary folder stay beside the folder.
    expect(await readdir(path.dirname(folder))).toEqual(["3.5.1"]);
  });

  test("a second run finds the fonts and downloads nothing", async () => {
    archive = await release();
    const folder = path.join(work, "fonts-3.5.1");
    await downloadNerdFont(folder, { source: source() });
    const again = await downloadNerdFont(folder, { source: source() });
    expect(again.result).toBe("present");
    expect(requests).toBe(1);
  });

  test("--dry-run makes no request and writes nothing", async () => {
    archive = await release();
    const before = await readdir(work);
    const folder = path.join(work, "data", "nerd-fonts");
    const answer = await downloadNerdFont(folder, { source: source(), dryRun: true });
    expect(answer).toMatchObject({ result: "would-download", folder, styles: [] });
    expect(requests).toBe(0);
    expect(await readdir(work)).toEqual(before);
  });

  test("a wrong SHA-256 stops before the extract and leaves nothing", async () => {
    archive = await release();
    const folder = path.join(work, "data", "fonts");
    const wrong = "0".repeat(64);
    const error = await failure(downloadNerdFont(folder, { source: source(wrong) }));
    expect(error).toBeInstanceOf(NerdFontDownloadError);
    expect(error.message).toContain(`SHA-256 is not ${wrong}`);
    expect(await readdir(path.join(work, "data"))).toEqual([]);
  });

  test("an archive larger than the limit stops the download", async () => {
    archive = new Uint8Array(4096);
    const folder = path.join(work, "fonts");
    const error = await failure(downloadNerdFont(folder, { source: source(), maxBytes: 1024 }));
    expect(error).toBeInstanceOf(NerdFontDownloadError);
    expect(error.message).toContain("larger than");
    expect(await readdir(work)).toEqual([]);
  });

  test("an HTTP error stops the download", async () => {
    archive = new Uint8Array(0);
    archiveStatus = 404;
    const error = await failure(downloadNerdFont(path.join(work, "f"), { source: source() }));
    expect(error.message).toContain("HTTP 404");
  });

  test("a symlink in the archive stops the extract", async () => {
    archive = await makeArchive(async (folder) => {
      const name = nerdFontFileName("mono", "Regular");
      await symlink("/etc/hosts", path.join(folder, name));
      return [name];
    });
    const folder = path.join(work, "data", "fonts");
    const error = await failure(downloadNerdFont(folder, { source: source() }));
    expect(error).toBeInstanceOf(NerdFontDownloadError);
    expect(error.message).toContain("not a plain file");
    expect(await readdir(path.join(work, "data"))).toEqual([]);
  });

  test("a folder with other files stops the download", async () => {
    archive = await release();
    const folder = path.join(work, "taken");
    await mkdir(folder);
    await writeFile(path.join(folder, "notes.txt"), "mine");
    const error = await failure(downloadNerdFont(folder, { source: source() }));
    expect(error.message).toContain("is not empty");
    expect(await readdir(folder)).toEqual(["notes.txt"]);
    expect(requests).toBe(0);
  });
});

describe("the command", () => {
  const SCRIPT = path.join(import.meta.dir, "..", "nerd-font.ts");

  /** Runs the script with a throwaway home; the cache of the Bun transpiler is off. */
  function run(args: string[]) {
    return Bun.spawnSync(["bun", SCRIPT, ...args], {
      env: { PATH: process.env.PATH ?? "", HOME: work, BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0" },
    });
  }

  test("find with --dir answers in JSON and exits 0", async () => {
    const fonts = path.join(work, "extra");
    const mono = await put(fonts, "mono", "Regular");
    await put(fonts, "normal", "Regular");
    const found = run(["find", "--dir", fonts, "--dry-run"]);
    expect(found.exitCode).toBe(0);
    expect(JSON.parse(found.stdout.toString()).styles).toContainEqual(
      expect.objectContaining({ terminal: mono }),
    );
  });

  test("a file system error gives a JSON answer and exit 1, a usage error exit 2", async () => {
    // The parent of the folder is a file, so the folder cannot be made.
    await writeFile(path.join(work, "file"), "");
    const stopped = run(["download", path.join(work, "file", "fonts")]);
    expect(stopped.exitCode).toBe(1);
    expect(JSON.parse(stopped.stdout.toString()).result).toBe("error");
    for (const args of [["download"], ["find", "--what"], ["copy"]]) {
      expect(run(args).exitCode).toBe(2);
    }
  });
});
