// The cells of the shared components (DEC-184, SPEC-010 R15.8): a component is a plain function
// that takes props and returns a tree of `Box` and `Text`. It makes its row as cells first, so
// that a caller can also pad or cut the row. The elements come in as an argument: the feature
// gives the ones of `$.ui.resolve(e)`, a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** A color as `#rrggbb`, lower case. */
export type Color = `#${string}`;

// The colors of the reference (RES-303, "The colors").

/** The labels, the key outlines, the key letters, the hint words, the mid dot, a disabled value. */
export const DIM_GRAY: Color = "#7f848e";

/** The fill of the dialog panel. */
export const PANEL_FILL: Color = "#2f3239";

/** One cell of a row: one character with its colors. */
export type UiCell = {
  readonly char: string;
  readonly fg?: Color;
  readonly bg?: Color;
};

/** The two elements of a tree, as `$.ui.resolve(e)` gives them. */
export type Elements<Tree> = {
  readonly Box: (props: {
    readonly flexDirection: "row" | "column";
    readonly children: readonly Tree[];
  }) => Tree;
  readonly Text: (props: {
    readonly color?: Color;
    readonly backgroundColor?: Color;
    readonly children: string;
  }) => Tree;
};

/** A row of cells as a tree: a row `Box` with one `Text` for each run of cells with the same colors. */
export function rowTree<Tree>(cells: readonly UiCell[], elements: Elements<Tree>): Tree {
  const { Box, Text } = elements;
  const runs: UiCell[][] = [];
  for (const cell of cells) {
    const run = runs.at(-1);
    const first = run?.[0];
    if (run !== undefined && first !== undefined && first.fg === cell.fg && first.bg === cell.bg) {
      run.push(cell);
    } else {
      runs.push([cell]);
    }
  }
  return Box({
    flexDirection: "row",
    children: runs.map((run) =>
      Text({
        ...(run[0]?.fg === undefined ? {} : { color: run[0].fg }),
        ...(run[0]?.bg === undefined ? {} : { backgroundColor: run[0].bg }),
        children: run.map((cell) => cell.char).join(""),
      }),
    ),
  });
}
