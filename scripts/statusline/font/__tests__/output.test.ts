import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { FAMILY } from "../build";
import { familyOf, FONT_INFO, saveFontFile, saveStatuslineFont } from "../output";
import { writeFont } from "../tables";
import type { FontMetrics, Glyph } from "../tables";

const METRICS: FontMetrics = {
  unitsPerEm: 2000,
  ascent: 1932,
  descent: -572,
  lineGap: 0,
  capHeight: 1432,
  xHeight: 1047,
  underlinePosition: -200,
  underlineThickness: 100,
};
const NOTDEF: Glyph = { cp: null, contours: [], advance: 1200 };

/** A small font file. `names` gives its name records by name ID. */
function font(names: [number, string][], advance = 1200): Uint8Array {
  return writeFont([NOTDEF, { cp: 0x41, contours: [], advance }], METRICS, new Map(names));
}

let work: string;
let fonts: string;
let data: string;

beforeEach(async () => {
  work = await mkdtemp(`${tmpdir()}/brain-font-output-`);
  fonts = path.join(work, "fonts");
  data = path.join(work, "data");
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

function save(bytes: Uint8Array, sourceCodes = [0xe7_25]) {
  return saveStatuslineFont({
    family: FAMILY,
    bytes,
    fontFolder: fonts,
    dataFolder: data,
    nerdFonts: "3.5.1",
    sourceCodes,
  });
}

describe("saveStatuslineFont (R10.6)", () => {
  test("writes Brain.ttf into the font folder and leaves no temporary file", async () => {
    const bytes = font([[1, "Brain"]]);
    const result = await save(bytes);
    expect(result.file).toBe(path.join(fonts, "Brain.ttf"));
    expect(await readdir(fonts)).toEqual(["Brain.ttf"]);
    expect(await Bun.file(result.file).bytes()).toEqual(new Uint8Array(bytes));
  });

  test("writes statusline-font.json with the family, the release and the copied codes", async () => {
    await save(font([[1, "Brain"]]), [0xe7_25, 0xf_00_01]);
    expect(FONT_INFO).toBe("statusline-font.json");
    expect(await readdir(data)).toEqual([FONT_INFO]);
    expect(await Bun.file(path.join(data, FONT_INFO)).json()).toEqual({
      family: "Brain",
      nerdFonts: "3.5.1",
      sourceCodes: [59_173, 983_041],
    });
  });

  test("removes each older file of the family Brain and keeps each other file", async () => {
    await Bun.write(path.join(fonts, "BrainOld.ttf"), font([[1, "Brain"]]));
    await Bun.write(
      path.join(fonts, "Brain-2.OTF"),
      font([
        [16, "Brain"],
        [1, "Brain Bold"],
      ]),
    );
    await Bun.write(path.join(fonts, "BrainMono.ttf"), font([[1, "Brain Mono"]]));
    await Bun.write(path.join(fonts, "StatuslineBar18.ttf"), font([[1, "Statusline Bar 18"]]));
    await Bun.write(path.join(fonts, "broken.ttf"), "not a font");
    await Bun.write(path.join(fonts, "notes.txt"), "Brain");
    const result = await save(font([[1, "Brain"]]));
    expect(result.removed.toSorted()).toEqual([
      path.join(fonts, "Brain-2.OTF"),
      path.join(fonts, "BrainOld.ttf"),
    ]);
    const kept = await readdir(fonts);
    expect(kept.toSorted()).toEqual([
      "Brain.ttf",
      "BrainMono.ttf",
      "StatuslineBar18.ttf",
      "broken.ttf",
      "notes.txt",
    ]);
  });

  test("a second build replaces the file and leaves one file of the family Brain", async () => {
    await save(font([[1, "Brain"]], 1000));
    await Bun.write(path.join(fonts, "BrainOld.ttf"), font([[1, "Brain"]]));
    const second = font([[1, "Brain"]], 1100);
    await save(second);
    const files = await readdir(fonts);
    const families = await Promise.all(files.map((f) => familyOf(path.join(fonts, f))));
    expect(families.filter((f) => f === "Brain")).toHaveLength(1);
    expect(await Bun.file(path.join(fonts, "Brain.ttf")).bytes()).toEqual(new Uint8Array(second));
  });
});

test("keeps the new file when an older file has the same name in other letter case", async () => {
  // On a disk that ignores letter case, as macOS has by default, Brain.ttf replaces brain.ttf.
  await Bun.write(path.join(fonts, "brain.ttf"), font([[1, "Brain"]], 1000));
  const bytes = font([[1, "Brain"]], 1100);
  await save(bytes);
  const files = await readdir(fonts);
  const families = await Promise.all(files.map((f) => familyOf(path.join(fonts, f))));
  expect(families).toEqual(["Brain"]);
  const [kept = ""] = files;
  expect(await Bun.file(path.join(fonts, kept)).bytes()).toEqual(new Uint8Array(bytes));
});

describe("saveFontFile (R10.6)", () => {
  test("writes the full font as BrainMono.ttf and removes only older files of its family", async () => {
    await save(font([[1, "Brain"]]));
    await Bun.write(path.join(fonts, "Brain Mono Old.ttf"), font([[1, "Brain Mono"]]));
    const bytes = font([[1, "Brain Mono"]], 1100);
    const result = await saveFontFile({ bytes, fontFolder: fonts, family: "Brain Mono" });
    expect(result).toEqual({
      file: path.join(fonts, "BrainMono.ttf"),
      removed: [path.join(fonts, "Brain Mono Old.ttf")],
    });
    const files = await readdir(fonts);
    expect(files.toSorted()).toEqual(["Brain.ttf", "BrainMono.ttf"]);
    expect(await Bun.file(result.file).bytes()).toEqual(new Uint8Array(bytes));
  });

  test("a later save of Brain keeps the file of Brain Mono", async () => {
    await saveFontFile({
      bytes: font([[1, "Brain Mono"]]),
      fontFolder: fonts,
      family: "Brain Mono",
    });
    const result = await save(font([[1, "Brain"]]));
    expect(result.removed).toEqual([]);
    const files = await readdir(fonts);
    expect(files.toSorted()).toEqual(["Brain.ttf", "BrainMono.ttf"]);
  });
});

describe("familyOf", () => {
  test("reads the typographic family first, then the family", async () => {
    const file = path.join(work, "a.ttf");
    await Bun.write(
      file,
      font([
        [16, "Brain"],
        [1, "Brain Bold"],
      ]),
    );
    expect(await familyOf(file)).toBe("Brain");
    await Bun.write(file, font([[1, "Brain Mono"]]));
    expect(await familyOf(file)).toBe("Brain Mono");
  });

  test("gives null for a name table that lies past the end of the file", async () => {
    const bytes = font([[1, "Brain"]]);
    const view = new DataView(bytes.buffer);
    for (let at = 12; at < 12 + view.getUint16(4) * 16; at += 16) {
      if (new TextDecoder().decode(bytes.subarray(at, at + 4)) === "name") {
        view.setUint32(at + 8, 0xff_ff_ff_00);
      }
    }
    const file = path.join(work, "a.ttf");
    await Bun.write(file, bytes);
    expect(await familyOf(file)).toBeNull();
  });

  test("gives null for a file that is not a TrueType font", async () => {
    const file = path.join(work, "a.ttf");
    await Bun.write(file, "not a font");
    expect(await familyOf(file)).toBeNull();
    await Bun.write(file, "");
    expect(await familyOf(file)).toBeNull();
  });
});
