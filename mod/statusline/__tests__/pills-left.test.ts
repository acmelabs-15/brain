import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { pillColors } from "../pill";
import { directoryPill } from "../pills-left";
import type { LeftGroupInput } from "../pills-left";

// The expected values come from `~/.claude/statusline.ts` (the parts of each pill and the order of
// its segments), from the defaults of DEC-165, from DEC-122, DEC-151, DEC-157, DEC-166 and
// SPEC-010 R2, from the Nerd Fonts cheat sheet (nf-md-folder_outline is U+F0256) and from the
// copy codes of R5.3 (U+F0256 copies to U+104256), not from the rules of the code.

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

const folderIcon = { kind: "icon", source: 0xf_02_56, copy: 0x10_42_56 } as const;
const gitIcon = { kind: "icon", source: 0xe7_02, copy: 0x10_e7_02 } as const;

/** A session in `/Users/peter/Dev/brain` with each option at its default. */
function input(change: Partial<LeftGroupInput> = {}): LeftGroupInput {
  return {
    directory: "/Users/peter/Dev/brain",
    options: {},
    names,
    ...change,
  };
}

describe("the directory pill", () => {
  test("with the defaults it is the folder icon and the name of the directory", () => {
    expect(directoryPill(input())).toEqual({
      id: "directory",
      colors: pillColors.good,
      parts: [folderIcon, { kind: "text", text: "brain", cut: "directory" }],
      segments: [],
    });
  });

  test("the name is the last part of the path", () => {
    expect(directoryPill(input({ directory: "/a/b/" }))?.parts[1]).toEqual({
      kind: "text",
      text: "b",
      cut: "directory",
    });
    expect(directoryPill(input({ directory: "/" }))?.parts[1]).toEqual({
      kind: "text",
      text: "/",
      cut: "directory",
    });
  });

  test("with no directory there is no pill", () => {
    expect(directoryPill(input({ directory: "" }))).toBeUndefined();
  });

  test("the switch off hides the pill; a wrong value gives the default on", () => {
    expect(directoryPill(input({ options: { statuslineDirectory: "off" } }))).toBeUndefined();
    expect(directoryPill(input({ options: { statuslineDirectory: "yes" } }))?.id).toBe("directory");
    expect(directoryPill(input({ options: { statuslineDirectory: true } }))?.id).toBe("directory");
  });

  test("the icon option sets the icon, and none leaves it out", () => {
    expect(
      directoryPill(input({ options: { statuslineDirectoryIcon: "nf-dev-git" } }))?.parts[0],
    ).toEqual(gitIcon);
    expect(directoryPill(input({ options: { statuslineDirectoryIcon: "none" } }))?.parts).toEqual([
      { kind: "text", text: "brain", cut: "directory" },
    ]);
  });

  test("the label option puts a label after the icon", () => {
    expect(directoryPill(input({ options: { statuslineDirectoryLabel: " dir " } }))?.parts).toEqual(
      [
        folderIcon,
        { kind: "label", text: "dir" },
        { kind: "text", text: "brain", cut: "directory" },
      ],
    );
  });

  test("a label of none, an empty text or no text gives no label", () => {
    for (const statuslineDirectoryLabel of ["none", "", "  ", 3, null]) {
      expect(directoryPill(input({ options: { statuslineDirectoryLabel } }))?.parts).toEqual([
        folderIcon,
        { kind: "text", text: "brain", cut: "directory" },
      ]);
    }
  });
});
