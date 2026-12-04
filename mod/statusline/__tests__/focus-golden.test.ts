import { describe, expect, test } from "bun:test";
import { isDeepStrictEqual } from "node:util";

import { focusStateIds, loadReferenceState } from "../../../scripts/statusline/golden/focus-file";
import type {
  FocusCell,
  FocusRowCell,
  FocusSite,
  FocusState,
} from "../../../scripts/statusline/golden/focus-file";
import type { RecordedCall } from "../../../scripts/statusline/golden/focus-stand-in";
import type { PictureCell } from "../../ui/__tests__/stand-in";
import { hintCells } from "../../ui/hints";
import { drawnAfter, reference as rowsOfState, stepsOf } from "./focus-reference";
import type { Run } from "./focus-reference";

// SPEC-010 R15.11, the reference test (DEC-185): the replay of the 174 golden states of the
// frozen focus prototype, version 5.0. For each state the test starts a session of its run at its
// screen, with the stand-in for the mods API (Testing Strategy, seam 2), and replays each key
// from the start of the run. Then it compares:
//
//   - each cell of the mod at the three sites: the rows of the statusline, of the dialog in the
//     band and of the dialog in the pane, with the character, both colors and the attributes.
//     Each cell is one column wide. A site where the reference has no rows must have no rows;
//   - each picture: a cell under a picture has the corner whose pixels the picture has, byte for
//     byte, and its column in the picture. The id of a picture changes with each run and is not
//     compared;
//   - each call that an action made, in the order of the calls, with the calls of the prototype;
//   - the text of the prompt: the keys that the mod did not take went on to the prompt.
//
// The data holds no cell of Claude Code: the import marks each one as not compared, and it
// removed the log text of the prototype from the hint row (R15.11, agent's choice 35). The three
// cut switches are `off`, and the site props of each screen are constants (agent's choices 35 and
// 53); `focus-reference.ts` holds both.
//
// A difference between the build and a state fails the test, unless an entry of `EXCEPTIONS`
// names it with its rule. An entry that names no difference in one of its states fails the test
// too.

/** A cell of the mod: a character with its look, or a cell under a corner picture. */
type Cell = FocusCell | PictureCell;

type Rows = readonly (readonly Cell[])[];

/** One difference between the build and a state of the reference. */
type Difference = {
  /** Where the two differ: at a site, in the calls, or in the text of the prompt. */
  readonly at: FocusSite | "calls" | "prompt";
  /** The row of the site, from 0. */
  readonly row?: number;
  /** The column of the site, from 0. A difference with a row only is a row at one side only. */
  readonly column?: number;
  /** What the build gives; `undefined` where it gives nothing. */
  readonly drawn: unknown;
  /** What the reference has; `undefined` where it has nothing. */
  readonly reference: unknown;
};

/** A difference that a rule names: a rule of the spec, an agent's choice or a decision record. */
type Exception = {
  /** The states that have the difference: a pattern of their ids. */
  readonly states: RegExp;
  /** The cells or the call that differ. */
  readonly what: string;
  /** The rule that names the difference. */
  readonly rule: string;
  /** True for a difference of a state that the rule names. */
  readonly names: (difference: Difference, state: FocusState) => boolean;
};

const COPY_PATH: RecordedCall = { call: "ui.copy", args: [{ text: "/work/proj" }] };
const FAST_ON: RecordedCall = { call: "config.set", args: [{ key: "fast", value: true }] };
const MODEL_OPUS: RecordedCall = { call: "config.set", args: [{ key: "model", value: "opus" }] };
const EFFORT_MAX: RecordedCall = {
  call: "command.run",
  args: [{ command: "effort", args: "max" }],
};
const FAST_OFF: RecordedCall = { call: "config.set", args: [{ key: "fast", value: false }] };
const OPEN_IN_CURSOR: RecordedCall = {
  call: "process.run",
  args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]],
};
/** The pane of a dialog while the band is collapsed, with the fields of R15.5. */
const PANE_ID = "brain-statusline-dialog";
/** The rows that the pane of the prototype asked for: its inline pane shows no more. */
const REFERENCE_PANE_ROWS = 24;
/** The rows of the Model dialog in the pane, which the pane of the build asks for (DEC-199). */
const MODEL_DIALOG_ROWS = 26;
/** The call that opens the pane of the Model dialog, with the rows that it asks for. */
function openPane(rows: number): RecordedCall {
  return {
    call: "ui.open",
    args: [
      { id: PANE_ID, title: "Model", rows, focus: true, closeOnEscape: true, holdToasts: true },
    ],
  };
}
const OPEN_PANE = openPane(REFERENCE_PANE_ROWS);
const CLOSE_PANE: RecordedCall = { call: "ui.close", args: [{ id: PANE_ID }] };
const CUT_OFF: RecordedCall = {
  call: "state.set",
  args: [{ plugin: "brain", key: "statuslineSessionDirectoryCut" }, "off"],
};

/** The hint row of the focused directory pill with a long name, as the reference has it. */
const HINTS_WITH_T = hintCells({ hints: ["open", "copy", "truncate", "close", "toggle"] });
/** The same hint row with no hint `t`, as the build draws it with the cut switches `off` (DEC-207). */
const HINTS_WITHOUT_T = hintCells({ hints: ["open", "copy", "close", "toggle"] });
/** A cell of a row of the statusline after its last pill or hint. */
const ROW_FILL: FocusCell = { char: " " };

/** The cell with no colors that ends each row of a dialog (R15.9). */
const ROW_END: FocusCell = { char: "\u{2800}" };
/** The color that Claude Code paints under the body of a docked pane in fullscreen rendering. */
const PANE_COLOR = "#262626";

/** The number of columns of the pane in a state. */
function paneColumns(state: FocusState): number | undefined {
  return state.blocks.find((block) => block.site === "pane")?.width;
}

/** The column at which a word starts in a row of a state; -1 with no such word. */
function columnOf(cells: readonly FocusRowCell[], word: string): number {
  const chars = cells.map((cell) => cell?.char ?? " ");
  return chars.findIndex((_, at) => chars.slice(at, at + word.length).join("") === word);
}

/** True for a row with no letter of a text: a row of the outlines of a segment control. */
function isOutlineRow(cells: readonly FocusRowCell[] = []): boolean {
  return !cells.some((cell) => /[a-z]/iu.test(cell?.char ?? ""));
}

/**
 * True for a cell of the value `medium` or of the value `max` in the EFFORT control of a state.
 * A chosen value has its color and its outline in these cells: the row of the values and the
 * outline row at each side of it, from 2 columns before the value to 3 columns after it.
 */
function isEffortValueCell({ at, row, column }: Difference, state: FocusState): boolean {
  const block = state.blocks.find((entry) => entry.site === at);
  // Column 0 of a site is the column `x` of its rows in the state.
  const rows = block?.rows.map((cells) => cells.slice(block.x)) ?? [];
  const values = rows.findIndex((cells) => columnOf(cells, "xhigh") !== -1);
  if (row === undefined || column === undefined || values === -1) {
    return false;
  }
  if (row !== values && !(Math.abs(row - values) === 1 && isOutlineRow(rows[row]))) {
    return false;
  }
  return ["medium", "max"].some((value) => {
    const start = columnOf(rows[values] ?? [], value);
    return column >= start - 2 && column <= start + value.length + 2;
  });
}

/** The differences of the reference that a rule names. Each other difference is a defect. */
const EXCEPTIONS: readonly Exception[] = [
  {
    states: /^main-full-\d+x\d+-(?:34|37)-/u,
    what: "The background of the last cell of each row of the dialog in the docked pane: the reference has #262626, and the build draws no background.",
    rule: "R15.11 (agent's choice 35): a cell that Claude Code draws is not compared. Each row of a dialog ends with one cell with no colors, and Claude Code paints the color of the docked pane under it. The character of the cell is compared.",
    names: ({ at, column, drawn, reference }, state) =>
      at === "pane" &&
      column === (paneColumns(state) ?? 0) - 1 &&
      isDeepStrictEqual(drawn, ROW_END) &&
      isDeepStrictEqual(reference, { ...ROW_END, bg: PANE_COLOR }),
  },
  {
    states: /^main-classic-\d+x\d+-(?:34|37)-/u,
    what: "Rows 25 and 26 of the dialog in the inline pane, the hint row and the bottom edge of the panel: the build draws them, and the reference does not have them.",
    rule: "DEC-199 (R15.5): the pane of the prototype opened with `rows: 24`, so its inline pane in the classic renderer shows 24 rows of the 26 rows of the Model dialog. The build asks for 26 rows. R15.11 (agent's choice 35): the reference keeps the rows that the screen shows.",
    names: ({ at, row, column, reference }) =>
      at === "pane" &&
      column === undefined &&
      (row ?? 0) >= REFERENCE_PANE_ROWS &&
      reference === undefined,
  },
  {
    states: /^main-[a-z]+-\d+x\d+-3[4-9]-/u,
    what: "The rows of each `$.ui.open` call of the Model dialog, from state 34 on: the prototype asked for `rows: 24`, and the build asks for `rows: 26`.",
    rule: "DEC-199 (R15.5, agent's choice 89): the mod asks for a pane with the rows that the dialog needs, 26 for the Model dialog. Each other field of the call is compared.",
    names: ({ at, drawn, reference }) =>
      at === "calls" &&
      ((drawn === undefined && isDeepStrictEqual(reference, OPEN_PANE)) ||
        (reference === undefined && isDeepStrictEqual(drawn, openPane(MODEL_DIALOG_ROWS)))),
  },
  {
    // The 29 states at 160 by 44 in fullscreen rendering that show a dialog in the band: 22 of
    // the run `main`, 3 of `haiku`, 3 of `nofast` and 1 of `longname`.
    states:
      /^(?:main-full-160x44-(?:0[6-9]|1\d|20|2[3-7]|29|32)|(?:haiku|nofast)-full-160x44-0[4-6]|longname-full-160x44-04)-/u,
    what: "The rows of the dialog in the band at 160 by 44 in fullscreen rendering: the reference has the one-row form, in 8 rows, and the build has the full form with a body of 6 rows. No cell and no picture of the band is compared.",
    rule: "DEC-209 (R15.5, R15.11, agent's choice 130): in fullscreen rendering a dialog in the band has its full form at each window height, with a fixed header, a fixed footer and a body that scrolls. The dialog does not fit the band of 15 rows. The tests of `Dialog` in `mod/ui` hold the rows of the new dialog. The statusline rows, the pane, each recorded call and the text of the prompt are compared.",
    names: ({ at }) => at === "band",
  },
  {
    // The state 32 at 160 by 44 in fullscreen rendering is not here: the body of its dialog
    // shows MODEL, and the exception of DEC-209 holds its band rows (R15.11).
    states: /^main-(?:[a-z]+-\d+x\d+-(?:34|37)|(?:full|classic)-210x60-32)-/u,
    what: "The chosen value of the EFFORT control of the Model dialog, in the band and in the pane: the build has `medium` chosen, and the reference has `max`.",
    rule: "R16.9 (agent's choice 73): the Model dialog opens with the effort level of the model pill and keeps no effort level of its own. The stand-in changes no session, so no `Welcome` draw follows the effort call of state 21, and the model pill stays at `medium`. Each other cell of the dialog is compared.",
    names: isEffortValueCell,
  },
  {
    states: /^main-[a-z]+-\d+x\d+-(?:2[1-9]|3\d)-/u,
    what: "The calls `config.set` of `model` with `opus` and `config.set` of `fast` with `false` at the Enter of state 21: the prototype logged them, and the build does not make them.",
    rule: "DEC-189 (R15.7): the Model dialog makes a call only for a value that differs from the value of the session. Only the effort level differs: medium to max.",
    names: ({ at, drawn, reference }) =>
      at === "calls" &&
      drawn === undefined &&
      (isDeepStrictEqual(reference, MODEL_OPUS) || isDeepStrictEqual(reference, FAST_OFF)),
  },
  {
    states: /^longname-[a-z]+-\d+x\d+-0[3-5]-/u,
    what: "The call of the key `t` in state 03: the prototype logged the cut of long names `off`, and the build makes no call.",
    rule: "DEC-207 (R15.6): with the fixed cut off in the options, the key `t` does nothing. R15.11 (agent's choice 35): the golden pill rows have no fixed cut, so the replay sets the cut switches to `off`.",
    names: ({ at, drawn, reference }) =>
      at === "calls" && drawn === undefined && isDeepStrictEqual(reference, CUT_OFF),
  },
  {
    states: /^longname-[a-z]+-\d+x\d+-0[23]-/u,
    what: "The hint row of the focused directory pill, from the hint `t` on: the reference has the hint `t` before `esc` and `ctrl+x s`, and the build has no hint `t`.",
    rule: "DEC-207 (R15.4): the hint `t` shows only while the fixed cut is on in the options. R15.11 (agent's choice 35): the replay sets the cut switches to `off`. Each cell of the row is compared with the hint row that has no hint `t`.",
    names: ({ at, column, drawn, reference }) =>
      at === "statusline" &&
      column !== undefined &&
      isDeepStrictEqual(reference, HINTS_WITH_T[column]) &&
      isDeepStrictEqual(drawn, HINTS_WITHOUT_T[column] ?? ROW_FILL),
  },
];

/**
 * The calls of each run of the reference, each with the number of the first state whose keys
 * made it. The prototype only logged what an action calls: the lines `would` of its run logs
 * (`row89/log/golden-<run>-<screen>/r89-events.log`) and the table "The calls each action makes"
 * of RES-303 give the calls, here in the form of the stand-in. The prototype made the two calls
 * of the pane itself (`proto.tsx` lines 295 and 310, R15.5), with its own id of the pane.
 */
const REFERENCE_CALLS: Readonly<
  Record<Run, readonly (readonly [from: number, call: RecordedCall])[]>
> = {
  main: [
    // The key `c` on the directory pill, and the key `f` on the model pill.
    [3, COPY_PATH],
    [5, FAST_ON],
    // Enter in the Model dialog with Opus 5.5, max and off chosen: the prototype logged three calls.
    [21, MODEL_OPUS],
    [21, EFFORT_MAX],
    [21, FAST_OFF],
    // Enter in the Directory dialog with Open in Cursor chosen.
    [28, OPEN_IN_CURSOR],
    // The Model dialog in the pane, two times: Enter opens the pane, and Esc closes it.
    [34, OPEN_PANE],
    [35, CLOSE_PANE],
    [37, OPEN_PANE],
    [38, CLOSE_PANE],
  ],
  // The key `t`: the prototype logged "would turn the cut of long names off for this session".
  longname: [[3, CUT_OFF]],
  nofast: [],
  haiku: [],
};

/** The number of a state in its run, from its id: `main-full-210x60-21-…` is 21. */
function numberOf(id: string): number {
  return Number(/^[a-z]+-[a-z]+-\d+x\d+-(?<number>\d+)-/u.exec(id)?.groups?.number);
}

/** The calls that the reference has up to a state. */
function referenceCalls(state: FocusState): RecordedCall[] {
  const at = numberOf(state.id);
  return REFERENCE_CALLS[state.run as Run].filter(([from]) => from <= at).map(([, call]) => call);
}

/** The text of a row, with a space for each cell of a picture; `undefined` for no row. */
function textOf(row: readonly Cell[] | undefined): string | undefined {
  return row?.map((cell) => ("char" in cell ? cell.char : " ")).join("");
}

/** Each cell that differs at a site. A row that only one side has is one difference. */
function cellDifferences(at: FocusSite, drawn: Rows = [], reference: Rows = []): Difference[] {
  const differences: Difference[] = [];
  for (let row = 0; row < Math.max(drawn.length, reference.length); row += 1) {
    const [drawnRow, referenceRow] = [drawn[row], reference[row]];
    if (drawnRow === undefined || referenceRow === undefined) {
      differences.push({ at, row, drawn: textOf(drawnRow), reference: textOf(referenceRow) });
    } else {
      for (let column = 0; column < Math.max(drawnRow.length, referenceRow.length); column += 1) {
        if (!isDeepStrictEqual(drawnRow[column], referenceRow[column])) {
          const cells = { drawn: drawnRow[column], reference: referenceRow[column] };
          differences.push({ at, row, column, ...cells });
        }
      }
    }
  }
  return differences;
}

/** The place of a call in a list of calls, from the place `from` on; -1 when it is not there. */
function placeOf(calls: readonly RecordedCall[], call: RecordedCall, from: number): number {
  return calls.findIndex((made, at) => at >= from && isDeepStrictEqual(made, call));
}

/**
 * Each call that only one side has, in the order of the calls: a call of the reference that the
 * build did not make, and a call of the build that the reference does not have.
 */
function callDifferences(
  recorded: readonly RecordedCall[],
  reference: readonly RecordedCall[],
): Difference[] {
  const differences: Difference[] = [];
  let next = 0;
  for (const call of reference) {
    const found = placeOf(recorded, call, next);
    if (found === -1) {
      differences.push({ at: "calls", drawn: undefined, reference: call });
    } else {
      for (const made of recorded.slice(next, found)) {
        differences.push({ at: "calls", drawn: made, reference: undefined });
      }
      next = found + 1;
    }
  }
  for (const made of recorded.slice(next)) {
    differences.push({ at: "calls", drawn: made, reference: undefined });
  }
  return differences;
}

/** The prompt character of Claude Code and the blank after it, before the text of the prompt. */
const PROMPT_START = "\u{276F}\u{A0}";

describe("the replay of the focus reference (R15.11, DEC-185)", () => {
  for (const id of focusStateIds()) {
    const state = loadReferenceState(id);
    const screen = `${state.renderer}-${state.screen.columns}x${state.screen.rows}`;

    test(`${id}: ${state.what}`, async () => {
      const drawn = await drawnAfter(screen, stepsOf(id), { run: state.run as Run });
      // The first key of a state is the text that the harness typed into the prompt.
      const prompt = `${PROMPT_START}${state.keys[0] ?? ""}${drawn.passedKeys.join("")}`;
      // A site has no rows where the state has none.
      const golden = rowsOfState(id);

      const differences: Difference[] = [
        ...cellDifferences("statusline", drawn.statusline, golden.statusline),
        ...cellDifferences("band", drawn.band, golden.band),
        ...cellDifferences("pane", drawn.pane, golden.pane),
        ...callDifferences(drawn.calls, referenceCalls(state)),
        ...(prompt === state.prompt
          ? []
          : [{ at: "prompt" as const, drawn: prompt, reference: state.prompt }]),
      ];

      const exceptions = EXCEPTIONS.filter((exception) => exception.states.test(id));
      expect({
        differences: differences.filter(
          (difference) => !exceptions.some((exception) => exception.names(difference, state)),
        ),
        exceptionsWithNoDifference: exceptions
          .filter((exception) => !differences.some((entry) => exception.names(entry, state)))
          .map((exception) => exception.what),
      }).toEqual({ differences: [], exceptionsWithNoDifference: [] });
    });
  }
});
