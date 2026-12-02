import { describe, expect, test } from "bun:test";
import path from "node:path";

import { iconSource, parseFontRecord, parseNameList } from "../icons";

// The expected codes come from the Nerd Fonts cheat sheet (3.5.1) and from SPEC-010 R5.1, not
// from the code: nf-dev-git_branch is U+E725, nf-dev-git_compare is U+E728, nf-md-folder_outline
// is U+F0256.

const shippedList = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

describe("the name list", () => {
  test("reads each name with its code and skips the first # line", () => {
    const names = parseNameList("# Nerd Fonts 3.5.1\nnf-dev-git_branch e725\nnf-md-robot f06a9\n");
    expect(iconSource("nf-dev-git_branch", names)).toBe(0xe7_25);
    expect(iconSource("nf-md-robot", names)).toBe(0xf_06_a9);
    expect(iconSource("# Nerd Fonts 3.5.1", names)).toBeUndefined();
  });

  test("skips an empty line and a line that is not a name and a code", () => {
    const names = parseNameList("\nnf-dev-git_branch e725\nnf-broken\nnf-bad zzzz\n\n");
    expect(iconSource("nf-dev-git_branch", names)).toBe(0xe7_25);
    expect(iconSource("nf-broken", names)).toBeUndefined();
    expect(iconSource("nf-bad", names)).toBeUndefined();
  });

  test("the shipped list gives the cheat-sheet code of each default icon", () => {
    expect(iconSource("nf-md-folder_outline", shippedList)).toBe(0xf_02_56);
    expect(iconSource("nf-dev-git_branch", shippedList)).toBe(0xe7_25);
    expect(iconSource("nf-cod-worktree_small", shippedList)).toBe(0xec_7d);
    expect(iconSource("nf-dev-git_commit", shippedList)).toBe(0xe7_29);
    expect(iconSource("nf-dev-git_merge", shippedList)).toBe(0xe7_27);
    expect(iconSource("nf-dev-git_compare", shippedList)).toBe(0xe7_28);
  });
});

describe("the source code of an icon value (R5.1, R5.2)", () => {
  test("a code of 4 or 5 hex digits, with or without U+ or 0x, in upper or lower case", () => {
    for (const value of ["e725", "E725", "U+E725", "u+e725", "0xe725", "0XE725"]) {
      expect(iconSource(value, shippedList)).toBe(0xe7_25);
    }
    expect(iconSource("f0256", shippedList)).toBe(0xf_02_56);
    expect(iconSource("U+F0256", shippedList)).toBe(0xf_02_56);
  });

  test("a code must be a code of the list", () => {
    // U+E100 and U+F8FF are private-use codes with no Nerd Font icon.
    expect(iconSource("e100", shippedList)).toBeUndefined();
    expect(iconSource("U+E100", shippedList)).toBeUndefined();
    expect(iconSource("0xf8ff", shippedList)).toBeUndefined();
  });

  test("a text of another form gives no code", () => {
    for (const value of [
      "e72",
      "e72500",
      "U+",
      "0x",
      "U+0xe725",
      "nf-no-such_icon",
      "dev-git_branch",
      "",
    ]) {
      expect(iconSource(value, shippedList)).toBeUndefined();
    }
  });
});

describe("the record of the statusline font (R5.4, R10.6)", () => {
  test("gives the source codes that the build copied", () => {
    const codes = parseFontRecord(
      '{ "family": "Brain", "nerdFonts": "3.5.1", "sourceCodes": [59173, 983041] }',
    );
    expect(codes?.has(0xe7_25)).toBe(true);
    expect(codes?.has(0xf_00_01)).toBe(true);
    expect(codes?.has(0xe7_28)).toBe(false);
  });

  test("gives no codes when there is no record, so the mod takes each code as present", () => {
    expect(parseFontRecord()).toBeUndefined();
  });

  test("gives no codes for a record that it cannot read", () => {
    expect(parseFontRecord("")).toBeUndefined();
    expect(parseFontRecord('{ "family": "Brain"')).toBeUndefined();
    expect(parseFontRecord('{ "family": "Brain" }')).toBeUndefined();
    expect(parseFontRecord('{ "sourceCodes": "e725" }')).toBeUndefined();
    expect(parseFontRecord('{ "sourceCodes": [59173, "e728"] }')).toBeUndefined();
    expect(parseFontRecord("null")).toBeUndefined();
  });
});
