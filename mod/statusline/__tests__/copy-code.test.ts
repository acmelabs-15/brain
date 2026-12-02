import { describe, expect, test } from "bun:test";
import path from "node:path";

import { CopyCodeError, copyCode, copyCodes } from "../copy-code";

// The expected codes come from SPEC-010 R5.3 and RES-291 (part B), not from the rule itself.

describe("the copy code of an icon of the md set", () => {
  test("puts the first md icon, U+F0001, at U+104001", () => {
    expect(copyCode(0xf_00_01)).toBe(0x10_40_01);
  });

  test("puts the last md icon of Nerd Fonts 3.5.1, U+F1AF0, at U+105AF0", () => {
    expect(copyCode(0xf_1a_f0)).toBe(0x10_5a_f0);
  });

  test("puts md-circle_small, U+F0256, at U+104256", () => {
    expect(copyCode(0xf_02_56)).toBe(0x10_42_56);
  });

  test("gives no copy code for a value that is not a code", () => {
    expect(() => copyCode(-1)).toThrow("-1 is not a code");
    expect(() => copyCode(0xe7_25 + 0.5)).toThrow("59173.5 is not a code");
    expect(() => copyCode(Number.NaN)).toThrow("NaN is not a code");
    expect(() => copyCode(0x20_e7_25)).toThrow("2156325 is not a code");
  });

  test("gives no copy code past U+10FFFF: U+FC000 would get U+110000", () => {
    expect(() => copyCode(0xf_c0_00)).toThrow(
      "U+FC000 gets no copy code: U+10FFFF is the last code",
    );
  });
});

describe("the copy code of each other icon", () => {
  test("keeps the last 4 hex digits in plane 16: dev-git_branch U+E725 at U+10E725", () => {
    expect(copyCode(0xe7_25)).toBe(0x10_e7_25);
  });

  test("puts the icons that are not at private-use codes at U+1023FB to U+102B58", () => {
    expect(copyCode(0x23_fb)).toBe(0x10_23_fb);
    expect(copyCode(0x2b_58)).toBe(0x10_2b_58);
  });

  test("puts the other icons at U+10E000 to U+10F533", () => {
    expect(copyCode(0xe0_00)).toBe(0x10_e0_00);
    expect(copyCode(0xf5_33)).toBe(0x10_f5_33);
  });
});

describe("the copy codes of a set of icons", () => {
  test("gives each source code its copy code, and a code with two names one copy", () => {
    const copies = copyCodes([0xe7_25, 0xf_00_01, 0xe7_25], []);
    expect([...copies]).toEqual([
      [0xe7_25, 0x10_e7_25],
      [0xf_00_01, 0x10_40_01],
    ]);
  });

  test("stops when two icons get the same copy code", () => {
    expect(() => copyCodes([0xe7_25, 0x1_e7_25], [])).toThrow(
      new CopyCodeError("U+E725 and U+1E725 both get the copy code U+10E725"),
    );
  });

  test("stops when a copy gets the code of a shape of the statusline font", () => {
    expect(() => copyCodes([0xe7_25], [0x10_e7_25])).toThrow(
      new CopyCodeError("U+E725 gets the copy code U+10E725, which is the code of a shape"),
    );
  });
});

// The shapes of the statusline font (R10.3) and the shapes that Brain Mono adds (R10.5).
function range(first: number, last: number): number[] {
  return Array.from({ length: last - first + 1 }, (_, index) => first + index);
}
const SHAPE_CODES = [
  0xe0_d6,
  0xe0_d7,
  ...range(0x16_d8, 0x16_db),
  ...range(0x16_a1, 0x16_b4),
  ...range(0x16_c0, 0x16_d3),
  0xe0_b4,
  0xe0_b6,
  0x28_00,
];

function inOtherCopyRanges(copy: number): boolean {
  return (copy >= 0x10_23_fb && copy <= 0x10_2b_58) || (copy >= 0x10_e0_00 && copy <= 0x10_f5_33);
}

describe("the copy codes of each icon of the name list", async () => {
  const list = await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text();
  const sources = list
    .split("\n")
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => Number.parseInt(line.split(" ")[1] ?? "", 16));

  test("puts each md icon at U+104001 to U+105AF0", () => {
    const md = sources.filter((source) => source >= 0xf_00_00);
    expect(new Set(md).size).toBe(6896);
    expect(md.every((source) => copyCode(source) >= 0x10_40_01)).toBe(true);
    expect(md.every((source) => copyCode(source) <= 0x10_5a_f0)).toBe(true);
  });

  test("puts each other icon at U+1023FB to U+102B58 or U+10E000 to U+10F533", () => {
    const others = sources.filter((source) => source < 0xf_00_00);
    expect(new Set(others).size).toBe(3721);
    expect(others.every((source) => inOtherCopyRanges(copyCode(source)))).toBe(true);
  });

  test("gives the 10,617 codes 10,617 copy codes, none on a shape of the statusline font", () => {
    const copies = new Set(copyCodes(sources, SHAPE_CODES).values());
    expect(copies.size).toBe(10_617);
    expect(SHAPE_CODES.some((shape) => copies.has(shape))).toBe(false);
  });
});
