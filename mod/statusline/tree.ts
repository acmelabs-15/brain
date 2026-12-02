// The tree of the statusline (SPEC-010 R1.1): the rows of cells of `layout.ts` as `Box` and
// `Text`, with hex colors and the glyphs as code points in the text (RES-270). The elements come
// in as an argument: `api.ts` gives the ones of `$.ui.resolve(e)`, a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Cell } from "./layout";
import type { Color } from "./pill";

/** The style of one run of cells: the props of `Text` that the statusline uses. */
type RunStyle = {
  readonly color?: Color;
  readonly backgroundColor?: Color;
  readonly dimColor?: true;
};

/** The two elements of the tree, as `$.ui.resolve(e)` gives them. */
export type TreeElements<Tree> = {
  readonly Box: (props: {
    readonly flexDirection: "row" | "column";
    readonly children: readonly Tree[];
  }) => Tree;
  readonly Text: (props: RunStyle & { readonly children: string }) => Tree;
};

function styleOf(cell: Cell): RunStyle {
  return {
    ...(cell.fg === undefined ? {} : { color: cell.fg }),
    ...(cell.bg === undefined ? {} : { backgroundColor: cell.bg }),
    ...(cell.dim === undefined ? {} : { dimColor: cell.dim }),
  };
}

function sameStyle(a: Cell, b: Cell): boolean {
  return a.fg === b.fg && a.bg === b.bg && a.dim === b.dim;
}

/** The cells of a row in runs: each run holds the cells up to the next change of the colors. */
function runs(row: readonly Cell[]): Cell[][] {
  const list: Cell[][] = [];
  for (const cell of row) {
    const run = list.at(-1);
    const first = run?.[0];
    if (run !== undefined && first !== undefined && sameStyle(first, cell)) {
      run.push(cell);
    } else {
      list.push([cell]);
    }
  }
  return list;
}

/**
 * The tree of the rows: a column `Box` with a row `Box` for each row, and a `Text` for each run
 * of cells with the same colors. No rows give an empty `Box`, which hides the row of the site.
 */
export function statuslineTree<Tree>(
  rows: readonly (readonly Cell[])[],
  elements: TreeElements<Tree>,
): Tree {
  const { Box, Text } = elements;
  return Box({
    flexDirection: "column",
    children: rows.map((row) =>
      Box({
        flexDirection: "row",
        children: runs(row).map((run) =>
          Text({
            ...styleOf(run[0] as Cell),
            children: run.map((cell) => cell.char).join(""),
          }),
        ),
      }),
    ),
  });
}
