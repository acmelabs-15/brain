import { describe, expect, test } from "bun:test";

import type { Cell } from "../layout";
import { statuslineTree } from "../tree";
import type { TreeElements } from "../tree";

// SPEC-010 R1.1: the mod returns its own tree of `Box` and `Text`, with hex colors and the glyphs
// as code points in the text. The stand-in elements give plain data, as `$.ui.resolve(e)` does.

type Node =
  | { readonly type: "Box"; readonly props: Record<string, unknown> }
  | { readonly type: "Text"; readonly props: Record<string, unknown> };

const elements: TreeElements<Node> = {
  Box: (props) => ({ type: "Box", props }),
  Text: (props) => ({ type: "Text", props }),
};

const FILL = "#ff6b80";
const TEXT = "#ffe8ee";

describe("the tree of the rows (R1.1)", () => {
  test("a row is a row Box of Text runs: one run for each change of the colors", () => {
    const row: Cell[] = [
      { char: "\u{E0B6}", fg: FILL },
      { char: " ", fg: TEXT, bg: FILL },
      { char: "a", fg: TEXT, bg: FILL },
      { char: "\u{E0B4}", fg: FILL },
      { char: " " },
      { char: " " },
      { char: "#", fg: "#dcb464", dim: true },
      { char: "7", fg: "#dcb464", dim: true },
    ];
    expect(statuslineTree([row], elements)).toEqual({
      type: "Box",
      props: {
        flexDirection: "column",
        children: [
          {
            type: "Box",
            props: {
              flexDirection: "row",
              children: [
                { type: "Text", props: { color: FILL, children: "\u{E0B6}" } },
                { type: "Text", props: { color: TEXT, backgroundColor: FILL, children: " a" } },
                { type: "Text", props: { color: FILL, children: "\u{E0B4}" } },
                { type: "Text", props: { children: "  " } },
                { type: "Text", props: { color: "#dcb464", dimColor: true, children: "#7" } },
              ],
            },
          },
        ],
      },
    });
  });

  test("an icon cell keeps its copy code as a code point in the text", () => {
    const icon: Cell = {
      char: String.fromCodePoint(0x10_00_10),
      fg: TEXT,
      bg: FILL,
      icon: { source: 0xf0_10, copy: 0x10_00_10 },
    };
    const tree = statuslineTree([[icon]], elements);
    expect(JSON.stringify(tree)).toContain(String.fromCodePoint(0x10_00_10));
  });

  test("each row is a row Box in the column, in the order of the rows", () => {
    const tree = statuslineTree([[{ char: "a" }], [{ char: "\u{2800}" }]], elements);
    expect(tree).toEqual({
      type: "Box",
      props: {
        flexDirection: "column",
        children: [
          {
            type: "Box",
            props: { flexDirection: "row", children: [{ type: "Text", props: { children: "a" } }] },
          },
          {
            type: "Box",
            props: {
              flexDirection: "row",
              children: [{ type: "Text", props: { children: "\u{2800}" } }],
            },
          },
        ],
      },
    });
  });

  test("no rows give an empty Box, which hides the row of the site", () => {
    expect(statuslineTree([], elements)).toEqual({
      type: "Box",
      props: { flexDirection: "column", children: [] },
    });
  });
});
