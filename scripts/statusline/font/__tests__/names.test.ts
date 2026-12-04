import { describe, expect, test } from "bun:test";
import path from "node:path";

import { checkedGlyphnames, NAME_LIST, nameList, nameListCodes } from "../names";

const LICENSE = path.join(import.meta.dir, "../../../../licenses/nerd-fonts.LICENSE");

describe("the name list made from glyphnames.json", () => {
  test("has one `nf-` name and its code on each line, after a line that names the source", () => {
    const glyphnames = {
      METADATA: { version: "3.5.1", website: "https://www.nerdfonts.com" },
      "cod-worktree_small": { char: "", code: "ec7d" },
      "md-circle_small": { char: "\u{F0256}", code: "f0256" },
    };
    expect(nameList(glyphnames)).toBe(
      [
        "# Nerd Fonts 3.5.1 glyphnames.json, MIT License: licenses/nerd-fonts.LICENSE. Written by scripts/statusline/font/names.ts.",
        "nf-cod-worktree_small ec7d",
        "nf-md-circle_small f0256",
        "",
      ].join("\n"),
    );
  });

  test("refuses a release other than 3.5.1", () => {
    expect(() => nameList({ METADATA: { version: "3.4.0" } })).toThrow(
      "glyphnames.json is of Nerd Fonts 3.4.0, not 3.5.1",
    );
  });

  test("refuses a code that is not 4 or 5 hex digits", () => {
    expect(() =>
      nameList({ METADATA: { version: "3.5.1" }, "cod-add": { char: "", code: "U+EA60" } }),
    ).toThrow("cod-add has the code U+EA60, not 4 or 5 hex digits");
  });

  test("refuses a name that does not fit on a `name code` line", () => {
    expect(() =>
      nameList({ METADATA: { version: "3.5.1" }, "cod add": { char: "", code: "ea60" } }),
    ).toThrow("the name cod add has a character other than a-z, 0-9, _ and -");
  });

  test("refuses an entry with no code", () => {
    expect(() => nameList({ METADATA: { version: "3.5.1" }, "cod-add": null })).toThrow(
      "cod-add has the code undefined, not 4 or 5 hex digits",
    );
  });
});

describe("the pinned glyphnames.json", () => {
  test("refuses a file whose SHA-256 is not the one of RES-291", () => {
    const bytes = new TextEncoder().encode('{"METADATA":{"version":"3.5.1"}}');
    expect(() => checkedGlyphnames(bytes)).toThrow(
      "not d2fa6615a38eb527462cb71ff17aa44b1d6453d437ed263ab8d5b458393669e8 of Nerd Fonts 3.5.1",
    );
  });
});

describe("the name list that Brain ships", async () => {
  const text = await Bun.file(NAME_LIST).text();

  test("has the 10,995 names of Nerd Fonts 3.5.1 for 10,617 codes, in about 280 KB", () => {
    const lines = text.split("\n").filter((line) => line !== "" && !line.startsWith("#"));
    const names = new Set(lines.map((line) => line.split(" ")[0]));
    const codes = new Set(lines.map((line) => line.split(" ")[1]));
    expect(lines).toHaveLength(10_995);
    expect(names.size).toBe(10_995);
    expect(codes.size).toBe(10_617);
    expect(lines.every((line) => /^nf-[a-z0-9_-]+ [0-9a-f]{4,5}$/u.test(line))).toBe(true);
    expect(new TextEncoder().encode(text).length).toBeWithin(250_000, 300_000);
  });

  test("holds the names of the icons of today, also second names of one code", () => {
    expect(text).toContain("\nnf-dev-git_compare e728\n");
    expect(text).toContain("\nnf-fa-check_circle f058\n");
    expect(text).toContain("\nnf-custom-folder_git e5fb\n");
    expect(text).toContain("\nnf-cod-worktree_small ec7d\n");
  });
});

describe("the licence of Nerd Fonts that ships with the list", () => {
  test("is the LICENSE file of Nerd Fonts 3.5.1, byte for byte", async () => {
    const bytes = await Bun.file(LICENSE).bytes();
    expect(new Bun.CryptoHasher("sha256").update(bytes).digest("hex")).toBe(
      "1f6ad4edae6479aaace3112ede5279a23284ae54b2a34db66357aef5f64df160",
    );
  });
});

describe("nameListCodes", () => {
  test("gives each code of the name list one time, in the order of the list", () => {
    const text = "# a header\nnf-cod-add ea60\nnf-md-circle_small f0256\nnf-cod-plus ea60\n";
    expect(nameListCodes(text)).toEqual([0xea_60, 0xf_02_56]);
  });

  test("reads the 10617 codes of the shipped name list (RES-291 B1)", async () => {
    expect(nameListCodes(await Bun.file(NAME_LIST).text())).toHaveLength(10_617);
  });
});
