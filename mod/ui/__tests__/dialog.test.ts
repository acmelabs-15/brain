import { describe, expect, test } from "bun:test";

import { Dialog, dialogLayout } from "../dialog";
import type { DialogProps, DialogSegmentControl } from "../dialog";
import {
  cellsOf,
  dialogCellsOf,
  elements,
  goldenDialogCells,
  picturesOf,
  rowNodes,
} from "./stand-in";
import type { Node } from "./stand-in";

// SPEC-010 R15.5, R15.8 and RES-303, "Dialog". The two dialogs of the golden states are built
// here from the components, with the inputs of each state. `mod/statusline/dialogs.ts` (tasks 50
// and 51) builds them in the mod.
//
// The size of the band in each screen of the golden states, as the prototype got it from Claude
// Code (the result of task 42): `bodyColumns` and `maxRows` of `AbovePrompt`.
const BAND = {
  "full-210x60": { columns: 205, maxRows: 23 },
  "full-160x44": { columns: 155, maxRows: 15 },
  "classic-210x60": { columns: 205, maxRows: 60 },
} as const;

type Screen = keyof typeof BAND;

/** The items of the Directory dialog of the golden states. */
const DIRECTORY_ITEMS = [
  { title: "Open in Finder", description: "Shows the directory in a new Finder window." },
  { title: "Open in Cursor", description: "Opens the directory as a project in Cursor." },
  { title: "Copy path", description: "Puts the full path of the directory on the clipboard." },
];

/** The Directory dialog of the golden states: one single select, with no label. */
function directoryDialog(screen: Screen, chosen: number, directory = "proj"): DialogProps {
  return {
    title: "Directory",
    description: `The directory ${directory} of this session: open it or copy its path.`,
    hints: ["move", "apply", "close"],
    ...BAND[screen],
    children: [{ type: "select", form: "single", chosen, items: DIRECTORY_ITEMS }],
  };
}

/**
 * The test dialog of the multi select as it opens (agent's choice 44): the items of the Directory
 * dialog in a multi select. Its title has no 1.5x cells, so it is one row.
 */
function multiSelectTestDialog(screen: Screen): DialogProps {
  return {
    title: "Test: multi select",
    description: "A test of the multi select: Enter runs no action.",
    hints: ["move", "select", "apply", "close"],
    ...BAND[screen],
    children: [
      { type: "select", form: "multi", chosen: [0, 2], cursor: 0, items: DIRECTORY_ITEMS },
    ],
  };
}

/**
 * The Model dialog of the golden states as it opens in the run `main`: Opus 5.5, the effort
 * level medium, fast mode off, and the focus on the first control.
 */
function modelDialog(screen: Screen): DialogProps {
  return {
    title: "Model",
    description: "The model, its effort and fast mode, from the next turn on.",
    hints: ["move", "change", "apply", "close"],
    ...BAND[screen],
    children: [
      {
        type: "segmentControl",
        label: "Model",
        values: ["Haiku 5.5", "Sonnet 5.5", "Opus 5.5", "Fable 5.2"],
        chosen: 2,
        focused: true,
      },
      {
        type: "sideBySide",
        children: [
          {
            type: "segmentControl",
            label: "Effort",
            values: ["low", "medium", "high", "xhigh", "max"],
            chosen: 1,
          },
          { type: "segmentControl", label: "Fast mode", values: ["on", "off"], chosen: 1 },
        ],
      },
    ],
  };
}

describe("a dialog in the form with blank rows and the 1.5x title (R15.8)", () => {
  // The first child is an item box, so the description sits 9 px higher (the raised letters), and
  // the last child is one, so the hint row sits 9 px lower: 69 px at each end of the items.
  test.each([
    ["full-210x60", "main-full-210x60-23-directory-dialog", "proj"],
    ["classic-210x60", "main-classic-210x60-23-directory-dialog", "proj"],
    [
      "full-210x60",
      "longname-full-210x60-04-directory-dialog-longname",
      "a-directory-with-a-long-name",
    ],
  ] as const)(
    "the Directory dialog at %p draws the cells and the corner pictures of the golden state %p",
    (screen, id, directory) => {
      const rows = dialogCellsOf(Dialog(directoryDialog(screen, 0, directory), elements));
      expect(rows).toHaveLength(20);
      expect(rows).toEqual(goldenDialogCells(id, "band"));
    },
  );
});

describe("a line of the description with a character that has no raised glyph (R15.5, DEC-198)", () => {
  test('the Directory dialog shows the name "café" in full: that line is plain text, in the row of the raised line', () => {
    const text = "The directory café of this session: open it or copy its path.";
    const withAccent = dialogLayout(directoryDialog("full-210x60", 0, "café"));
    const withAscii = dialogLayout(directoryDialog("full-210x60", 0, "cafe"));

    // Row 3 is the description: after the top edge of the panel and the two rows of the title.
    // The line of the panel and 2 cells of padding come before its text. Plain text sits 9 px
    // lower than the raised glyphs, so the line is 60 px above the first item, not 69 px.
    expect(withAccent.rows[3]?.slice(3, 3 + text.length)).toEqual(
      [...text].map((char) => ({ char, fg: "#abb2bf", bg: "#2f3239" })),
    );
    // The form and each other row are those of a name with raised glyphs only.
    expect(withAccent.form).toEqual(withAscii.form);
    expect(withAccent.rows.toSpliced(3, 1)).toEqual(withAscii.rows.toSpliced(3, 1));
  });
});

describe('the form of a dialog that fits the band, roomiest first (R15.5; RES-303, "Fitting the band")', () => {
  test("the Model dialog in a band of 60 rows has each control under the one before: the golden state of the classic renderer", () => {
    const rows = dialogCellsOf(Dialog(modelDialog("classic-210x60"), elements));
    expect(rows).toHaveLength(26);
    expect(rows).toEqual(goldenDialogCells("main-classic-210x60-06-model-dialog", "band"));
  });

  test("the Model dialog in a band of 23 rows has EFFORT and FAST MODE side by side, 3 cells apart: the golden state at 210 by 60", () => {
    const rows = dialogCellsOf(Dialog(modelDialog("full-210x60"), elements));
    expect(rows).toHaveLength(20);
    expect(rows).toEqual(goldenDialogCells("main-full-210x60-06-model-dialog", "band"));
  });

  // A band of 15 rows: one row for each control and each item, no blank row, a plain bold title.
  test.each([
    ["Model", modelDialog("full-160x44"), "main-full-160x44-06-model-dialog"],
    ["Directory", directoryDialog("full-160x44", 0), "main-full-160x44-23-directory-dialog"],
  ])(
    "the %s dialog in a band of 15 rows is in the one-row form: the golden state at 160 by 44",
    (_title, props, id) => {
      const rows = dialogCellsOf(Dialog(props, elements));
      expect(rows).toHaveLength(8);
      expect(rows).toEqual(goldenDialogCells(id, "band"));
    },
  );

  // The rows of the Directory dialog: the panel takes 2, the title 2 or 1, the description 1, the
  // items 12, the hint row 1, and the two blank rows 2.
  test.each([
    [20, 20, { blankRows: true, largeTitle: true }],
    [19, 19, { blankRows: true, largeTitle: false }],
    [18, 18, { blankRows: false, largeTitle: true }],
    [17, 17, { blankRows: false, largeTitle: false }],
    [16, 8, { blankRows: false, largeTitle: false, oneRow: true }],
  ])(
    "the Directory dialog in a site of %p rows takes %p rows: first the 1.5x title goes, then the blank rows, then each item is one row",
    (maxRows, rows, form) => {
      const layout = dialogLayout({ ...directoryDialog("full-210x60", 0), maxRows });
      expect(layout.rows).toHaveLength(rows);
      expect(layout.form).toEqual({ sideBySide: false, oneRow: false, ...form });
      expect(layout.fits).toBe(true);
    },
  );

  test("the Model dialog keeps its blank rows in a site of fewer than 25 rows: the two controls go side by side first", () => {
    const stacked = dialogLayout({ ...modelDialog("full-210x60"), maxRows: 25 });
    expect(stacked.rows).toHaveLength(25);
    expect(stacked.form).toEqual({
      blankRows: true,
      largeTitle: false,
      sideBySide: false,
      oneRow: false,
    });
    const sideBySide = dialogLayout({ ...modelDialog("full-210x60"), maxRows: 24 });
    expect(sideBySide.rows).toHaveLength(20);
    expect(sideBySide.form).toEqual({
      blankRows: true,
      largeTitle: true,
      sideBySide: true,
      oneRow: false,
    });
  });

  test("a site with fewer rows than the one-row form gets that form, and the layout says that it does not fit", () => {
    const layout = dialogLayout({ ...directoryDialog("full-210x60", 0), maxRows: 7 });
    expect(layout.rows).toHaveLength(8);
    expect(layout.form.oneRow).toBe(true);
    expect(layout.fits).toBe(false);
  });
});

describe("a dialog that fits the band in fullscreen rendering (R15.5, DEC-209)", () => {
  test.each([
    ["Model", modelDialog("full-210x60"), "main-full-210x60-06-model-dialog"],
    ["Directory", directoryDialog("full-210x60", 0), "main-full-210x60-23-directory-dialog"],
  ])(
    "the %s dialog in a band of 23 rows draws its full form whole, with no other row: the golden state at 210 by 60",
    (_title, props, id) => {
      const rows = dialogCellsOf(Dialog({ ...props, fullscreenBand: true }, elements));
      expect(rows).toHaveLength(20);
      expect(rows).toEqual(goldenDialogCells(id, "band"));
    },
  );

  test("the Model dialog keeps EFFORT beside FAST MODE in a band of 60 rows, where the reference has each control under the one before", () => {
    const props = { ...modelDialog("full-210x60"), fullscreenBand: true, maxRows: 60 };
    const rows = dialogCellsOf(Dialog(props, elements));
    expect(rows).toEqual(goldenDialogCells("main-full-210x60-06-model-dialog", "band"));
  });
});

/** The cells of a dialog in the band in fullscreen rendering, in a band of `maxRows` rows. */
function drawnInBand(props: DialogProps, maxRows: number, bodyRow = 0) {
  return dialogCellsOf(Dialog({ ...props, fullscreenBand: true, maxRows, bodyRow }, elements));
}

/** A row with no last cell of its content: the cell of a mark. The panel ends 4 cells after it. */
function withoutMarkCell<Cell>(row: readonly Cell[]): Cell[] {
  return row.toSpliced(-5, 1);
}

describe("a dialog that does not fit the band in fullscreen rendering (R15.5, DEC-209)", () => {
  // The Model dialog is 20 rows: a header of 5 rows, 12 rows of controls and a footer of 3 rows.
  // A band of 15 rows gives it 14 rows, so its body shows 6 rows of the controls.
  test.each([
    [0, 0],
    [3, 3],
    [6, 6],
    [9, 6],
  ])(
    "the Model dialog in a band of 15 rows with the first body row %p: 14 rows and one blank row, the header and the footer of the whole dialog, and 6 rows of its controls from row %p on",
    (bodyRow, first) => {
      const whole = drawnInBand(modelDialog("full-160x44"), 20);
      const rows = drawnInBand(modelDialog("full-160x44"), 15, bodyRow);

      expect(rows).toHaveLength(15);
      expect(rows.slice(0, 5)).toEqual(whole.slice(0, 5));
      expect(rows.slice(5, 11).map((row) => withoutMarkCell(row))).toEqual(
        whole.slice(5 + first, 11 + first).map((row) => withoutMarkCell(row)),
      );
      expect(rows.slice(11, 14)).toEqual(whole.slice(17, 20));
      expect(rows[14]).toEqual([{ char: "\u{2800}" }]);
    },
  );

  // The marks (agent's choice 118): U+2191 and U+2193 in the gray of the hints, on the panel.
  const up = { char: "\u{2191}", fg: "#7f848e", bg: "#2f3239" };
  const down = { char: "\u{2193}", fg: "#7f848e", bg: "#2f3239" };

  test.each([
    ["no row above the body: only the mark \u{2193}, in its last row", 0, undefined, down],
    ["rows above and below the body: the two marks", 3, up, down],
    ["no row below the body: only the mark \u{2191}, in its first row", 6, up, undefined],
  ])(
    "the Model dialog in a band of 15 rows, %s, each in the last cell of the content",
    (_case, bodyRow, first, last) => {
      const whole = drawnInBand(modelDialog("full-160x44"), 20);
      const rows = drawnInBand(modelDialog("full-160x44"), 15, bodyRow);

      const expected = whole.slice(5 + bodyRow, 11 + bodyRow).map((row) => row.at(-5));
      expected[0] = first ?? expected[0];
      expected[5] = last ?? expected[5];
      expect(rows.slice(5, 11).map((row) => row.at(-5))).toEqual(expected);
    },
  );

  test("the Directory dialog in a band of 15 rows: each item leaves the last 3 cells of the content free, and is the item of a dialog that is 3 columns less wide", () => {
    const props = directoryDialog("full-160x44", 1);
    const lessWide = drawnInBand({ ...props, columns: props.columns - 3 }, 20);
    const rows = drawnInBand(props, 15, 2);

    // An item starts after the line of the panel and 2 cells of padding. The content ends 4
    // cells before the end of its row, and the item ends 3 cells before that.
    const itemEnd = props.columns - 7;
    expect(rows.slice(5, 11).map((row) => row.slice(0, itemEnd))).toEqual(
      lessWide.slice(7, 13).map((row) => row.slice(0, itemEnd)),
    );
    // The rows 6 to 9 of the dialog have no mark. A blank cell after a shape is U+2800 (R15.9).
    const freeCells = rows
      .slice(6, 10)
      .flatMap((row) => row.slice(itemEnd, itemEnd + 3))
      .map((cell) =>
        "char" in cell ? { ...cell, char: cell.char.replace("\u{2800}", " ") } : cell,
      );
    expect(freeCells).toEqual(Array.from({ length: 12 }, () => ({ char: " ", bg: "#2f3239" })));
  });
});

describe("the minimum height of a dialog in the band in fullscreen rendering (R15.5, DEC-209)", () => {
  // The minimum height is the header, the footer and the tallest control or item (agent's choice
  // 123). The Model dialog: 5, 3 and a segment control of 6 rows. The Directory dialog: 5, 3 and
  // an item box of 4 rows. The test dialog: a header of 4 rows. At 60 columns the description of
  // the Model dialog takes 2 lines.
  test.each([
    ["the Model dialog", 14, modelDialog("full-160x44")],
    ["the Directory dialog", 12, directoryDialog("full-160x44", 0)],
    ["the test dialog", 11, multiSelectTestDialog("full-160x44")],
    [
      "the Model dialog with a description of 2 lines",
      15,
      { ...modelDialog("full-160x44"), columns: 60 },
    ],
  ])(
    "%s has a minimum height of %p rows: in a band of that height it takes each row with no blank row; in a band with fewer rows it keeps that height, and the layout says that it is taller than the band",
    (_title, minimum, props) => {
      const inBand = (maxRows: number) => dialogLayout({ ...props, fullscreenBand: true, maxRows });
      const exact = inBand(minimum);
      const low = inBand(minimum - 1);

      expect(exact.rows).toHaveLength(minimum);
      expect(exact.rows.at(-1)).toEqual(inBand(21).rows.at(-1));
      expect(exact.tallerThanBand).toBe(false);
      // One row more for the band: the dialog keeps its rows, and the blank row follows it.
      expect(inBand(minimum + 1).rows).toEqual([...exact.rows, [{ char: "\u{2800}" }]]);
      expect(low.rows).toEqual(exact.rows);
      expect(low.tallerThanBand).toBe(true);
    },
  );
});

describe("the row of the pointer of a dialog whose body scrolls (R15.5, DEC-209)", () => {
  // Claude Code raises `ui.scroll` only for a tree that is taller than the band. So the tree is
  // 1 row taller than the band only while the pointer is over the dialog (RES-310).
  /** The tree of the Model dialog in a band of `maxRows` rows in fullscreen rendering. */
  const treeIn = (maxRows: number) =>
    Dialog({ ...modelDialog("full-160x44"), fullscreenBand: true, maxRows }, elements);
  const blankRow = [{ char: "\u{2800}" }];

  test("in a band of 15 rows the tree is a hover scope, and after the blank row it has one more blank row that shows only with the pointer over the dialog", () => {
    const tree = treeIn(15);
    const children = tree.props.children as Node[];

    // A `Box` with a key is a hover scope: the pointer over it applies each `hover` beneath it.
    expect(tree.props.key).toBe("dialog");
    expect(children).toHaveLength(16);
    expect(children.slice(14).map((row) => cellsOf(row))).toEqual([blankRow, blankRow]);
    expect(children.map(({ props }) => ({ display: props.display, hover: props.hover }))).toEqual([
      ...Array.from({ length: 15 }, () => ({ display: undefined, hover: undefined })),
      { display: "none", hover: { display: "flex" } },
    ]);
    // With no pointer over the dialog, 15 rows show: the tree fits the band.
    expect(rowNodes(tree)).toHaveLength(15);
  });

  test.each([
    ["at its exact minimum height, in a band of 14 rows", 14, 14],
    ["that is taller than the band, in a band of 13 rows", 13, 14],
    ["that fits the band, in a band of 20 rows", 20, 20],
  ])(
    "a dialog %s has no such row, and its tree is no hover scope",
    (_case, maxRows, rowsOfTheDialog) => {
      const tree = treeIn(maxRows);
      const children = tree.props.children as Node[];

      expect(tree.props.key).toBeUndefined();
      expect(children).toHaveLength(rowsOfTheDialog);
      expect(children.some(({ props }) => props.display !== undefined)).toBe(false);
    },
  );
});

/** The Model dialog of the golden states with the focus on the control with a label. */
function modelDialogWithFocus(label: "Model" | "Effort" | "Fast mode"): DialogProps {
  const props = modelDialog("full-160x44");
  const withFocus = (control: DialogSegmentControl): DialogSegmentControl => ({
    ...control,
    focused: control.label === label,
  });
  return {
    ...props,
    children: props.children.map((child) => {
      if (child.type === "sideBySide") {
        const [left, right] = child.children;
        return { ...child, children: [withFocus(left), withFocus(right)] };
      }
      return child.type === "segmentControl" ? withFocus(child) : child;
    }),
  };
}

/** The body of a dialog in the band in fullscreen rendering. */
function bodyOf(props: DialogProps) {
  return dialogLayout({ ...props, fullscreenBand: true }).body;
}

// Each dialog is in the band of 160 by 44, 15 rows, so its body scrolls.
describe("the rows of the control or the item that a key shows whole (R15.5, R15.8)", () => {
  test.each([
    ["Model", { first: 0, rows: 6 }],
    ["Effort", { first: 6, rows: 6 }],
    ["Fast mode", { first: 6, rows: 6 }],
  ] as const)(
    "the Model dialog with the focus on %p: EFFORT and FAST MODE are in the same 6 rows",
    (label, focus) => {
      expect(bodyOf(modelDialogWithFocus(label))).toEqual({ rows: 12, shown: 6, focus });
    },
  );

  test("the Directory dialog: the 4 rows of the chosen item", () => {
    expect(bodyOf(directoryDialog("full-160x44", 1)).focus).toEqual({ first: 4, rows: 4 });
  });

  test("the test dialog: the 4 rows of the item at the cursor, which is not a chosen item", () => {
    const props: DialogProps = {
      ...multiSelectTestDialog("full-160x44"),
      children: [
        { type: "select", form: "multi", chosen: [0, 2], cursor: 1, items: DIRECTORY_ITEMS },
      ],
    };
    expect(bodyOf(props).focus).toEqual({ first: 4, rows: 4 });
  });

  test.each([
    [0, { first: 0, rows: 5 }],
    [1, { first: 5, rows: 4 }],
  ])(
    "a select with a label, with the item %p chosen: the label counts with the first item",
    (chosen, focus) => {
      const props: DialogProps = {
        ...directoryDialog("full-160x44", 0),
        children: [
          { type: "select", form: "single", label: "Action", chosen, items: DIRECTORY_ITEMS },
        ],
      };
      expect(bodyOf(props).focus).toEqual(focus);
    },
  );
});

/** The bytes of the pixels of each picture of the tree of a dialog. */
function imageBytes(props: DialogProps): number[] {
  return rowNodes(Dialog(props, elements))
    .flatMap((row) => picturesOf(row))
    .map((picture) => Buffer.from((picture.source as { rgba: string }).rgba, "base64").length);
}

describe("the bytes of `Image` source of a dialog (R15.13)", () => {
  test("a dialog of the golden states holds its four corner pictures: 24,320 bytes", () => {
    expect(imageBytes(directoryDialog("full-210x60", 0))).toEqual([6080, 6080, 6080, 6080]);
  });

  test("a dialog never holds more than 2,097,152 bytes: only the first select with a cursor draws its cursor", () => {
    // An item of 246 cells is the widest one whose two cursor pictures fit their budget:
    // 1,495,680 bytes. Two such items take more than Claude Code accepts in one tree.
    const select = {
      type: "select",
      form: "multi",
      items: [{ title: "One" }, { title: "Two" }],
      chosen: [0],
      cursor: 0,
    } as const;
    const props: DialogProps = {
      title: "Test",
      description: "Two groups, each with a cursor.",
      hints: ["move", "select", "apply", "close"],
      columns: 253,
      maxRows: 60,
      children: [
        { ...select, label: "First" },
        { ...select, label: "Second" },
      ],
    };
    const total = imageBytes(props).reduce((sum, count) => sum + count, 0);
    expect(total).toBe(24_320 + 1_495_680);
    expect(total).toBeLessThanOrEqual(2_097_152);
    const keys = rowNodes(Dialog(props, elements))
      .flatMap((row) => picturesOf(row))
      .map((picture) => picture.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
