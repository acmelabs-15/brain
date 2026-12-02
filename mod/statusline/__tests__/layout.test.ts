import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { statuslineRows } from "../layout";
import type { Cell } from "../layout";
import type { Pill, PillId } from "../pill";
import { leftPills } from "../pills-left";
import type { LeftGroupInput } from "../pills-left";
import { rightPills } from "../pills-right";
import type { RightGroupInput } from "../pills-right";

// The expected rows come from `~/.claude/statusline.ts` (the round ends, the dividers, the ring,
// the bar, the gaps of two cells, the padding of the one-row layout, the spacer row, the pull
// request number) and from the widths of RES-279 part 2 and part 7. The steps and the hide orders
// are the ones of SPEC-010 R4, DEC-133, DEC-140, DEC-141, DEC-150 and DEC-167. Each expected row is
// a literal, not the rule of the code.
//
// A terminal width is the `columns` of the site plus 4 (RES-279): the tests give `columns`.

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

// 2026-12-01 12:00 UTC.
const now = Date.UTC(2026, 11, 1, 12, 0, 0);

/** The time `minutes` after now, and 30 seconds more, as an ISO text. */
function inMinutes(minutes: number): string {
  return new Date(now + minutes * 60_000 + 30_000).toISOString();
}

/** The left group of the typical content of RES-279: `brain`, `brain` on `feat/statusline-mod`, Fable 5.2 on high. */
function typicalLeft(change: Partial<LeftGroupInput> = {}): Pill[] {
  return leftPills({
    directory: "/Users/peter/Dev/brain",
    repo: {
      root: "/Users/peter/Dev/brain",
      branch: "feat/statusline-mod",
      defaultBranch: "main",
      remote: "https://github.com/example/brain.git",
      markers: [],
    },
    model: {
      id: "claude-fable-5-2",
      name: "Fable 5.2",
      effort: { turnStep: { effort: "high" } },
      fast: false,
      weeklyPercent: 40,
    },
    options: {},
    names,
    ...change,
  });
}

/**
 * The right group of the typical content of RES-279: context `286k/1M`; `5h` 42 %, 2h 30m; `7d`
 * 63 %, 3d 4h; credits `$37/$100`, total `$213`, one reload of `$50`.
 */
function typicalRight(change: Partial<RightGroupInput> = {}): Pill[] {
  return rightPills({
    context: { tokens: 286_000, window: 1_000_000 },
    rateLimits: [
      { kind: "five_hour", percentUsed: 42, resetsAt: inMinutes(150) },
      { kind: "seven_day", percentUsed: 63, resetsAt: inMinutes(3 * 1440 + 4 * 60) },
    ],
    account: {
      credits: { usedUsd: 37, totalUsd: 250, monthlyLimitUsd: 100, autoReloadUsd: 50 },
    },
    hasLogin: true,
    now,
    options: {},
    names,
    ...change,
  });
}

/**
 * A row as text that a test can read: `(` and `)` are the round ends, `]` and `[` the two glyphs
 * of a divider, `@` a cell of the progress icon, `=` a cell of the progress bar, `*` an icon and
 * `~` the spacer of an empty row. Each other cell shows its character.
 */
function view(row: readonly Cell[]): string {
  return row
    .map((cell) => {
      const code = cell.char.codePointAt(0) ?? 0;
      if (cell.icon !== undefined) {
        return "*";
      }
      const glyph: Record<number, string> = {
        0xe0_b6: "(",
        0xe0_b4: ")",
        0xe0_d6: "]",
        0xe0_d7: "[",
        0x28_00: "~",
      };
      if (glyph[code] !== undefined) {
        return glyph[code];
      }
      if (code >= 0x16_a0 && code <= 0x16_d7) {
        return "@";
      }
      return code >= 0x16_d8 && code <= 0x16_db ? "=" : cell.char;
    })
    .join("");
}

function views(rows: readonly (readonly Cell[])[]): string[] {
  return rows.map((row) => view(row));
}

const spaces = (count: number): string => " ".repeat(count);

// The typical left group: 72 cells (RES-279 part 2).
const typicalLeftRow = "( * brain )  ( * brain ][ feat/statusline-mod )  ( @@Fable 5.2 ][ high )";
// The typical right group at each step, with the label `reloads` (DEC-133 rule 6): 161, 136, 126
// and 82 cells.
const rightStep0 =
  "( @@ctx ========== 286k/1M )  ( @@5h ========== 42% ][ 2h 30m )  ( @@7d ========== 63% ][ 3d 4h )  ( @@credits ========== $37/$100 ][ total $213 ][ reloads $50 )";
const rightStep1 =
  "( @@ctx ========== )  ( @@5h ========== ][ 2h 30m )  ( @@7d ========== ][ 3d 4h )  ( @@credits ========== ][ total $213 ][ reloads $50 )";
const rightStep2 =
  "( @@ctx ========== )  ( @@5h ========== ][ 2h 30m )  ( @@7d ========== ][ 3d 4h )  ( @@credits ========== ][ $213 ][ reloads )";
const rightStep3 =
  "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@credits ][ $213 ][ reloads )";

function typicalRows(columns: number, change: Partial<RightGroupInput> = {}): string[] {
  return views(
    statuslineRows({ left: typicalLeft(), right: typicalRight(change), columns, maxRows: 5 }),
  );
}

/** Cells as the cells of a pill: each cell of a pill names its pill (SPEC-010 R15.2). */
function ofPill(pill: PillId, cells: readonly Cell[]): Cell[] {
  return cells.map((cell) => ({ ...cell, pill }));
}

describe("the cells of a pill", () => {
  test("draw the round ends in the fill color, and the inside on the fill", () => {
    const [row] = statuslineRows({
      left: typicalLeft().slice(0, 1),
      right: [],
      columns: 80,
      maxRows: 1,
    });
    const pink = "#ff6b80";
    const text = "#ffe8ee";
    expect(row).toEqual(
      ofPill("directory", [
        { char: "\u{E0B6}", fg: pink },
        { char: " ", fg: text, bg: pink },
        { char: "\u{104256}", fg: text, bg: pink, icon: { source: 0xf_02_56, copy: 0x10_42_56 } },
        { char: " ", fg: text, bg: pink },
        { char: "b", fg: text, bg: pink },
        { char: "r", fg: text, bg: pink },
        { char: "a", fg: text, bg: pink },
        { char: "i", fg: text, bg: pink },
        { char: "n", fg: text, bg: pink },
        { char: " ", fg: text, bg: pink },
        { char: "\u{E0B4}", fg: pink },
      ]),
    );
  });

  test("draw a divider as a space, the two divider glyphs off the fill, and a space", () => {
    const [row = []] = statuslineRows({
      left: typicalLeft().slice(1, 2),
      right: [],
      columns: 80,
      maxRows: 1,
    });
    const pink = "#ff6b80";
    const text = "#ffe8ee";
    expect(row.slice(9, 13)).toEqual(
      ofPill("repo", [
        { char: " ", fg: text, bg: pink },
        { char: "\u{E0D6}", fg: pink },
        { char: "\u{E0D7}", fg: pink },
        { char: " ", fg: text, bg: pink },
      ]),
    );
  });

  test("draw the progress icon and the progress bar in the progress colors of the level", () => {
    // 286k of 1M: the ring step is 6 of 20; the bar fills 3 cells, breaks at the tip and at the
    // limit of 400k (cell edge 4); the limit of 200k is behind the tip (the script's `barOf`).
    const [row = []] = statuslineRows({
      left: [],
      right: typicalRight().slice(0, 1),
      columns: 80,
      maxRows: 1,
    });
    // The context pill is at the level warning: the colors of R3.6 (DEC-182).
    const fill = "#f58130";
    const used = "#fff1e6";
    const free = "#b85f22";
    expect(row.slice(2, 4)).toEqual(
      ofPill("context", [
        { char: "\u{16A6}", fg: used, bg: fill },
        { char: "\u{16C6}", fg: free, bg: fill },
      ]),
    );
    const bar = row.slice(8, 18);
    expect(bar.map((cell) => cell.char).join("")).toBe(
      "\u{16D8}\u{16D9}\u{16DA}\u{16DB}\u{16D8}\u{16D9}\u{16D9}\u{16D9}\u{16D9}\u{16DA}",
    );
    expect(bar.map((cell) => cell.fg)).toEqual([
      used,
      used,
      used,
      free,
      free,
      free,
      free,
      free,
      free,
      free,
    ]);
    expect(bar.every((cell) => cell.bg === fill)).toBe(true);
  });
});

describe("one row by the three steps (R4.2, DEC-133)", () => {
  test("holds the full pills from width 239, with the right group at the right end", () => {
    expect(typicalRows(235)).toEqual([`${typicalLeftRow}${spaces(2)}${rightStep0}`, "~"]);
  });

  test("hides each progress value at step 1, from width 238 down to 214", () => {
    expect(typicalRows(234)).toEqual([`${typicalLeftRow}${spaces(26)}${rightStep1}`, "~"]);
    expect(typicalRows(210)).toEqual([`${typicalLeftRow}${spaces(2)}${rightStep1}`, "~"]);
  });

  test("shortens the total segment and the reloads segment at step 2, from width 213 down to 204", () => {
    expect(typicalRows(209)).toEqual([`${typicalLeftRow}${spaces(11)}${rightStep2}`, "~"]);
    expect(typicalRows(200)).toEqual([`${typicalLeftRow}${spaces(2)}${rightStep2}`, "~"]);
  });

  test("hides each progress bar at step 3, from width 203 down to 160", () => {
    expect(typicalRows(199)).toEqual([`${typicalLeftRow}${spaces(45)}${rightStep3}`, "~"]);
    expect(typicalRows(156)).toEqual([`${typicalLeftRow}${spaces(2)}${rightStep3}`, "~"]);
  });

  test("with the word of the script, `auto $50`, holds step 1 from width 211 and step 0 from 236", () => {
    // RES-279 part 7 computed step 1 with the segment `auto $50`; DEC-133 rule 6 makes the word
    // `reloads`, 3 cells longer, so the default content needs 3 cells more at step 0 and step 1.
    const auto = { options: { statuslineUsageCreditsReloadsLabel: "auto" } };
    const autoStep0 = rightStep0.replace("reloads $50", "auto $50");
    const autoStep1 = rightStep1.replace("reloads $50", "auto $50");
    expect(typicalRows(232, auto)).toEqual([`${typicalLeftRow}${spaces(2)}${autoStep0}`, "~"]);
    expect(typicalRows(231, auto)).toEqual([`${typicalLeftRow}${spaces(26)}${autoStep1}`, "~"]);
    expect(typicalRows(207, auto)).toEqual([`${typicalLeftRow}${spaces(2)}${autoStep1}`, "~"]);
    expect(typicalRows(206, auto)[0]).toContain("][ $213 ][ auto )");
  });
});

describe("step 3 with an icon that the person chose (R4.2, agent's choice 22)", () => {
  const rightRow = (icon: string): string[] =>
    views(
      statuslineRows({
        left: [],
        right: typicalRight({ options: { statuslineUsage5hIcon: icon } }),
        columns: 82,
        maxRows: 1,
      }),
    );

  test("keeps the person's own icon in the place of the progress icon", () => {
    expect(rightRow("nf-dev-git")).toEqual([
      "( @@ctx )  ( * 5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@credits ][ $213 ][ reloads )",
    ]);
  });

  test("keeps no icon for `none`", () => {
    expect(rightRow("none")).toEqual([
      "( @@ctx )  ( 5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@credits ][ $213 ][ reloads )",
    ]);
  });
});

describe("the move of the right group to a second row (R4.3)", () => {
  test("starts below width 160, and the right row starts its steps again", () => {
    expect(typicalRows(155)).toEqual([typicalLeftRow, "~", rightStep1, "~"]);
  });

  test("gives the right row its own steps: step 2 and step 3 in a narrow row", () => {
    expect(typicalRows(126)).toEqual([typicalLeftRow, "~", rightStep2, "~"]);
    expect(typicalRows(125)).toEqual([typicalLeftRow, "~", rightStep3, "~"]);
  });
});

// The round ends of a pill, in the fill of the pill. In the typical content the directory pill,
// the model pill and the usage credits pill have the colors of the level good (`#ff6b80`), and
// the context pill is at the level warning (`#f58130`).
const leftEnd = (pill: PillId, fill: Cell["fg"]): Cell => ({ char: "\u{E0B6}", fg: fill, pill });
const rightEnd = (pill: PillId, fill: Cell["fg"]): Cell => ({ char: "\u{E0B4}", fg: fill, pill });

describe("the place of each group (R4.5, DEC-181)", () => {
  const rows = (columns: number): Cell[][] =>
    statuslineRows({ left: typicalLeft(), right: typicalRight(), columns, maxRows: 5 });

  test("in one row the left group starts at the left edge and the right group ends at the right edge", () => {
    // 300, 235 (the last width of the full pills), 234 and 210 (step 1), 200 (step 2), 156 (step 3).
    // Each character of the typical content takes one cell, so the count of the cells is the
    // width of the row. The tests of a name with wide characters measure a row with such a name.
    for (const columns of [300, 235, 234, 210, 200, 156]) {
      const [row = [], empty] = rows(columns);
      expect({ columns, cells: row.length }).toEqual({ columns, cells: columns });
      expect(row[0]).toEqual(leftEnd("directory", "#ff6b80"));
      expect(row.at(-1)).toEqual(rightEnd("usageCredits", "#ff6b80"));
      expect(view(row).startsWith(typicalLeftRow)).toBe(true);
      expect(view(empty ?? [])).toBe("~");
    }
    expect(view(rows(300)[0] ?? [])).toBe(`${typicalLeftRow}${spaces(67)}${rightStep0}`);
  });

  test("in one row at least 2 cells with no color are between the groups: the gap of two pills", () => {
    // 235 cells are the 72 of the left group, the gap of 2 and the 161 of the right group.
    const [row = []] = rows(235);
    expect(row.slice(72, 74)).toEqual([{ char: " " }, { char: " " }]);
    expect(row[71]).toEqual(rightEnd("model", "#ff6b80"));
    expect(row[74]).toEqual(leftEnd("context", "#f58130"));
    // One cell more goes between the groups, not after the right group.
    expect(rows(236)[0]?.slice(72, 76)).toEqual([
      { char: " " },
      { char: " " },
      { char: " " },
      leftEnd("context", "#f58130"),
    ]);
  });

  test("in a second row the right group starts at the left edge, as the left group does", () => {
    // Below 156 cells the right group moves to a second row, at each width down to its own steps.
    for (const columns of [155, 140, 126, 100]) {
      const [left = [], , right = []] = rows(columns);
      expect(left[0]).toEqual(leftEnd("directory", "#ff6b80"));
      expect(right[0]).toEqual(leftEnd("context", "#f58130"));
    }
    // The second row has no cell before and no cell after the right group: 136 cells at step 1.
    const right = rows(155)[2] ?? [];
    expect(view(right)).toBe(rightStep1);
    expect(right).toHaveLength(136);
  });
});

describe("the hide order of the right row (R4.4, DEC-133 rule 4, DEC-167)", () => {
  // The typical right group with a spend pill at 20 %, reset in 6d 2h. At step 3 the right row is
  // 104 cells; the left row is the typical one.
  const spend = {
    rateLimits: [
      { kind: "five_hour", percentUsed: 42, resetsAt: inMinutes(150) },
      { kind: "seven_day", percentUsed: 63, resetsAt: inMinutes(3 * 1440 + 4 * 60) },
      { kind: "spend_limit", percentUsed: 20, resetsAt: inMinutes(6 * 1440 + 2 * 60) },
    ],
  };
  const rightRow = (columns: number): string | undefined => typicalRows(columns, spend)[2];

  test("keeps each pill at step 3 while the row fits", () => {
    expect(rightRow(104)).toBe(
      "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@spend ][ 6d 2h )  ( @@credits ][ $213 ][ reloads )",
    );
  });

  test("1: hides the segments reloads and total of the usage credits pill", () => {
    const row =
      "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@spend ][ 6d 2h )  ( @@credits )";
    expect(rightRow(103)).toBe(row);
    expect(rightRow(85)).toBe(row);
  });

  test("2: hides the usage credits pill", () => {
    const row = "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@spend ][ 6d 2h )";
    expect(rightRow(84)).toBe(row);
    expect(rightRow(70)).toBe(row);
  });

  test("3: hides the reset segment of the spend pill", () => {
    const row = "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@spend )";
    expect(rightRow(69)).toBe(row);
    expect(rightRow(61)).toBe(row);
  });

  test("4: hides the spend pill", () => {
    const row = "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )";
    expect(rightRow(60)).toBe(row);
    expect(rightRow(48)).toBe(row);
  });

  test("5: hides the reset segment of the usage pill 7d", () => {
    const row = "( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d )";
    expect(rightRow(47)).toBe(row);
    expect(rightRow(39)).toBe(row);
  });

  test("6: hides the usage pill 7d", () => {
    const row = "( @@ctx )  ( @@5h ][ 2h 30m )";
    expect(rightRow(38)).toBe(row);
    expect(rightRow(29)).toBe(row);
  });

  test("then hides each pill whole from the right end, and leaves the row empty (R4.5)", () => {
    expect(rightRow(28)).toBe("( @@ctx )");
    expect(rightRow(9)).toBe("( @@ctx )");
    expect(rightRow(8)).toBe("~");
  });
});

describe("the hide order of the left row (R4.4, DEC-150, DEC-178, DEC-141 readings 2 and 3)", () => {
  // `statusline-playground` (21 cells) and `feat/statusline-responsive-layout` (33).
  const longNames = {
    directory: "/Users/peter/Dev/statusline-playground",
    repo: {
      root: "/Users/peter/Dev/statusline-playground",
      branch: "feat/statusline-responsive-layout",
      defaultBranch: "main",
      remote: "https://github.com/example/brain.git",
      markers: [],
    },
  };
  // The fixed cut of the two names is off, so that the width cut starts from the full names:
  // the left row is 102 cells.
  const long = {
    ...longNames,
    options: { statuslineDirectoryCut: "off", statuslineRepoBranchCut: "off" },
  };
  const leftRow = (columns: number, change: Partial<LeftGroupInput> = long): string | undefined =>
    views(
      statuslineRows({ left: typicalLeft(change), right: typicalRight(), columns, maxRows: 5 }),
    )[0];

  test("keeps the full names while the row fits", () => {
    expect(leftRow(102)).toBe(
      "( * statusline-playground )  ( * brain ][ feat/statusline-responsive-layout )  ( @@Fable 5.2 ][ high )",
    );
  });

  test("1: cuts the branch name only as much as the row needs, to 8 cells and `…` at least", () => {
    expect(leftRow(90)).toBe(
      "( * statusline-playground )  ( * brain ][ feat/statusline-resp… )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(78)).toBe(
      "( * statusline-playground )  ( * brain ][ feat/sta… )  ( @@Fable 5.2 ][ high )",
    );
  });

  test("2: hides the branch segment", () => {
    const row = "( * statusline-playground )  ( * brain )  ( @@Fable 5.2 ][ high )";
    expect(leftRow(77)).toBe(row);
    expect(leftRow(65)).toBe(row);
  });

  test("3: cuts the directory name only as much as the row needs, to 8 cells and `…` at least", () => {
    expect(leftRow(60)).toBe("( * statusline-play… )  ( * brain )  ( @@Fable 5.2 ][ high )");
    expect(leftRow(53)).toBe("( * statusli… )  ( * brain )  ( @@Fable 5.2 ][ high )");
  });

  test("4: hides the effort segment, and the directory name takes back the room that it can", () => {
    expect(leftRow(52)).toBe("( * statusline-play… )  ( * brain )  ( @@Fable 5.2 )");
    expect(leftRow(50)).toBe("( * statusline-pl… )  ( * brain )  ( @@Fable 5.2 )");
    expect(leftRow(45)).toBe("( * statusli… )  ( * brain )  ( @@Fable 5.2 )");
  });

  test("then hides each pill whole from the right end, and leaves the row empty (R4.5)", () => {
    expect(leftRow(44)).toBe("( * statusline-playground )  ( * brain )");
    expect(leftRow(28)).toBe("( * statusli… )  ( * brain )");
    expect(leftRow(27)).toBe("( * statusline-playground )");
    expect(leftRow(26)).toBe("( * statusline-playgrou… )");
    expect(leftRow(15)).toBe("( * statusli… )");
    expect(leftRow(14)).toBe("~");
  });

  test("does not cut a branch name of 9 cells: the branch segment goes", () => {
    const nine = {
      repo: { ...long.repo, branch: "feature-a" },
      directory: "/Users/peter/brain",
    };
    expect(leftRow(62, nine)).toBe(
      "( * brain )  ( * brain ][ feature-a )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(61, nine)).toBe("( * brain )  ( * brain )  ( @@Fable 5.2 ][ high )");
  });

  test("cuts a branch name of 10 cells to 8 cells and `…`", () => {
    const ten = {
      repo: { ...long.repo, branch: "feature-ab" },
      directory: "/Users/peter/brain",
    };
    expect(leftRow(63, ten)).toBe(
      "( * brain )  ( * brain ][ feature-ab )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(62, ten)).toBe("( * brain )  ( * brain ][ feature-… )  ( @@Fable 5.2 ][ high )");
  });

  test("does not cut a directory name of 9 cells: the effort segment goes", () => {
    const nine = { directory: "/Users/peter/workspace", repo: undefined };
    expect(leftRow(40, nine)).toBe("( * workspace )  ( @@Fable 5.2 ][ high )");
    expect(leftRow(39, nine)).toBe("( * workspace )  ( @@Fable 5.2 )");
  });

  test("cuts a directory name of 10 cells to 8 cells and `…`", () => {
    const ten = { directory: "/Users/peter/workspaces", repo: undefined };
    expect(leftRow(41, ten)).toBe("( * workspaces )  ( @@Fable 5.2 ][ high )");
    expect(leftRow(40, ten)).toBe("( * workspac… )  ( @@Fable 5.2 ][ high )");
  });

  test("never cuts the repo name: its pill goes whole (DEC-179)", () => {
    // A repo name of 30 cells with its fixed cut off. The branch `main` and the directory `brain`
    // are too short to cut.
    const longRepo = {
      directory: "/Users/peter/brain",
      repo: {
        ...long.repo,
        branch: "main",
        remote: "https://github.com/example/a-project-with-a-long-name-123.git",
      },
      options: { statuslineRepoCut: "off" },
    };
    expect(leftRow(82, longRepo)).toBe(
      "( * brain )  ( * a-project-with-a-long-name-123 ][ main )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(74, longRepo)).toBe(
      "( * brain )  ( * a-project-with-a-long-name-123 )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(49, longRepo)).toBe("( * brain )  ( * a-project-with-a-long-name-123 )");
    expect(leftRow(48, longRepo)).toBe("( * brain )");
  });

  test("starts from the names as the fixed cut left them, and cuts them further with one mark", () => {
    // With the defaults the fixed cut leaves 19 cells and `…` of each name: the left row is 88
    // cells.
    expect(leftRow(88, longNames)).toBe(
      "( * statusline-playgrou… )  ( * brain ][ feat/statusline-res… )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(87, longNames)).toBe(
      "( * statusline-playgrou… )  ( * brain ][ feat/statusline-re… )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(77, longNames)).toBe(
      "( * statusline-playgrou… )  ( * brain ][ feat/sta… )  ( @@Fable 5.2 ][ high )",
    );
    expect(leftRow(60, longNames)).toBe(
      "( * statusline-play… )  ( * brain )  ( @@Fable 5.2 ][ high )",
    );
  });
});

describe("the rows by maxRows (R4.6, DEC-140)", () => {
  // At width 154 the typical content needs two pill rows. In one shared row, the step 3 form is
  // 156 cells, so the usage credits pill loses its segments (63 cells on the right).
  const rows = (maxRows: number, columns = 150): string[] =>
    views(statuslineRows({ left: typicalLeft(), right: typicalRight(), columns, maxRows }));
  const sharedRow = `${typicalLeftRow}${spaces(15)}( @@ctx )  ( @@5h ][ 2h 30m )  ( @@7d ][ 3d 4h )  ( @@credits )`;

  test("5 and 4: the two pill rows, each with its empty row", () => {
    expect(rows(5)).toEqual([typicalLeftRow, "~", rightStep1, "~"]);
    expect(rows(4)).toEqual([typicalLeftRow, "~", rightStep1, "~"]);
  });

  test("5: only the rows that the width needs, the pill row and its empty row", () => {
    expect(rows(5, 235)).toEqual([`${typicalLeftRow}${spaces(2)}${rightStep0}`, "~"]);
  });

  test("3 and 2: one pill row with all pills, and its empty row", () => {
    expect(rows(3)).toEqual([sharedRow, "~"]);
    expect(rows(2)).toEqual([sharedRow, "~"]);
  });

  test("1: one pill row with all pills, with no empty row", () => {
    expect(rows(1)).toEqual([sharedRow]);
  });

  test("0: nothing", () => {
    expect(rows(0)).toEqual([]);
  });

  test("a value above 5 counts as 5; a value that is not a number draws nothing", () => {
    expect(rows(9)).toEqual([typicalLeftRow, "~", rightStep1, "~"]);
    expect(rows(Number.NaN)).toEqual([]);
    expect(rows(5, Number.NaN)).toEqual([]);
  });
});

describe("the one shared row of a low terminal (DEC-141 reading 9)", () => {
  const row = (columns: number): string[] =>
    views(statuslineRows({ left: typicalLeft(), right: typicalRight(), columns, maxRows: 2 }));

  test("applies the whole right list before the first entry of the left list", () => {
    expect(row(100)).toEqual([
      "( * brain )  ( * brain ][ feat/statusline… )  ( @@Fable 5.2 ][ high )  ( @@ctx )  ( @@5h ][ 2h 30m )",
      "~",
    ]);
  });

  test("then hides each pill whole from the right end of the row", () => {
    expect(row(60)).toEqual([
      `( * brain )  ( * brain )  ( @@Fable 5.2 )${spaces(10)}( @@ctx )`,
      "~",
    ]);
  });
});

describe("the pull request number (R4.2, R7, the script's PR segment)", () => {
  const withNumber = (): Pill[] =>
    typicalLeft({
      repo: {
        root: "/Users/peter/Dev/brain",
        branch: "feat/statusline-mod",
        defaultBranch: "main",
        remote: "https://github.com/example/brain.git",
        markers: [],
        pullRequest: 1234,
      },
    });
  const rows = (columns: number): Cell[][] =>
    statuslineRows({ left: withNumber(), right: typicalRight(), columns, maxRows: 5 });

  test("draws dim and amber after the left group, two cells after the last pill", () => {
    const [row = []] = rows(245);
    expect(row.slice(72, 79)).toEqual([
      { char: " " },
      { char: " " },
      { char: "#", fg: "#dcb464", dim: true },
      { char: "1", fg: "#dcb464", dim: true },
      { char: "2", fg: "#dcb464", dim: true },
      { char: "3", fg: "#dcb464", dim: true },
      { char: "4", fg: "#dcb464", dim: true },
    ]);
    expect(view(row)).toBe(`${typicalLeftRow}  #1234${spaces(5)}${rightStep0}`);
  });

  test("goes first, before step 1, when the row has less than 7 cells more than it", () => {
    expect(views(rows(244))[0]).toBe(`${typicalLeftRow}${spaces(11)}${rightStep0}`);
  });

  test("shows in the left row of two rows while that row has the room", () => {
    expect(views(rows(84))[0]).toBe(`${typicalLeftRow}  #1234`);
    expect(views(rows(83))[0]).toBe(typicalLeftRow);
  });
});

describe("a name of characters that take no cell (R4.1, the agent's choice 48)", () => {
  // The combining acute accent takes no cell: a letter with 100 000 of them takes one cell, so no
  // cut to a number of cells shortens that name.
  const mark = String.fromCodePoint(0x3_01);
  const oneCell = `x${mark.repeat(100_000)}`;
  const kept = `x${mark.repeat(30)}`;
  const cutsOff = {
    statuslineDirectoryCut: "off",
    statuslineRepoCut: "off",
    statuslineRepoBranchCut: "off",
  };
  const leftWith = (name: string, options: LeftGroupInput["options"] = {}): Pill[] =>
    typicalLeft({
      directory: `/Users/peter/Dev/${name}`,
      repo: {
        root: "/Users/peter/Dev/brain",
        branch: name,
        remote: `https://github.com/example/${name}.git`,
        markers: [],
      },
      options,
    });

  test("gives a row of 136 cell entries: each of the three names keeps 30 marks", () => {
    const [row = []] = statuslineRows({
      left: leftWith(oneCell),
      right: [],
      columns: 200,
      maxRows: 1,
    });
    expect(view(row)).toBe(`( * ${kept} )  ( * ${kept} ][ ${kept} )  ( @@Fable 5.2 ][ high )`);
    // 46 entries of the row with the name `x`, and 3 times 30 marks.
    expect(row).toHaveLength(136);
  });

  test("gives the same row of 136 cell entries while each cut is off", () => {
    const [row = []] = statuslineRows({
      left: leftWith(oneCell, cutsOff),
      right: [],
      columns: 200,
      maxRows: 1,
    });
    expect(view(row)).toBe(`( * ${kept} )  ( * ${kept} ][ ${kept} )  ( @@Fable 5.2 ][ high )`);
    expect(row).toHaveLength(136);
  });

  test("bounds the entries of a row of a wide name by its columns while each cut is off", () => {
    // 200 letters, each with 500 marks: 200 cells and 100 200 characters. The hide order and the
    // width cut make a row of 120 cells at most, and a cell keeps its character and 30 marks at
    // most: 120 times 31 entries.
    const wide = `x${mark.repeat(500)}`.repeat(200);
    const rows = statuslineRows({
      left: leftWith(wide, cutsOff),
      right: [],
      columns: 120,
      maxRows: 1,
    });
    const entries = rows.reduce((count, row) => count + row.length, 0);
    expect(entries).toBeLessThanOrEqual(120 * 31);
  });

  test("takes less than 50 ms for a draw", () => {
    const start = performance.now();
    statuslineRows({ left: leftWith(oneCell), right: typicalRight(), columns: 120, maxRows: 5 });
    expect(performance.now() - start).toBeLessThan(50);
  });

  test("shows a real name as it is", () => {
    // A Hangul syllable in its three parts, Vietnamese with two marks on a letter, and a Tibetan
    // stack of three letters with a vowel sign.
    const realNames = [
      String.fromCodePoint(0x11_12, 0x11_61, 0x11_ab),
      `Vi${String.fromCodePoint(0x65, 0x3_23, 0x3_02)}t-Nam`,
      String.fromCodePoint(0xf_56, 0xf_66, 0xf_92, 0xf_b2, 0xf_74, 0xf_56, 0xf_66),
    ];
    for (const name of realNames) {
      const [row = []] = statuslineRows({
        left: leftWith(name),
        right: [],
        columns: 200,
        maxRows: 1,
      });
      expect(view(row)).toBe(`( * ${name} )  ( * ${name} ][ ${name} )  ( @@Fable 5.2 ][ high )`);
    }
  });
});

describe("the text that the layout draws", () => {
  test("loses its terminal control characters", () => {
    const left = typicalLeft({
      directory: "/Users/peter/Dev/bra\u001B[31min",
      repo: {
        root: "/Users/peter/Dev/brain",
        branch: "feat/\u0007status\u009Bline",
        remote: "https://github.com/example/brain.git",
        markers: [],
      },
      model: {
        name: "Fable\u0000 5.2",
        effort: { turnStep: { effort: "hi\u001Bgh" } },
        fast: false,
        weeklyPercent: 40,
      },
      options: { statuslineDirectoryLabel: "dir\u007F" },
    });
    const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
    expect(view(row)).toBe(
      "( * dir bra[31min )  ( * brain ][ feat/statusline )  ( @@Fable 5.2 ][ high )",
    );
  });

  test("loses its Unicode format characters and line separators", () => {
    // A bidi override (U+202E) can show a branch name that is not the real one; a zero-width
    // space (U+200B), a byte order mark (U+FEFF), a tag character (U+E0041) and a line separator
    // (U+2028) do not show at all.
    const left = typicalLeft({
      directory: "/Users/peter/Dev/bra\u202Ein\u200B",
      repo: {
        root: "/Users/peter/Dev/brain",
        branch: "feat/\u2028status\uFEFFline\u{E0041}",
        remote: "https://github.com/example/brain.git",
        markers: [],
      },
    });
    const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
    expect(view(row)).toBe("( * brain )  ( * brain ][ feat/statusline )  ( @@Fable 5.2 ][ high )");
  });

  test("loses the control characters of a name that its fixed cut cuts", () => {
    // The fixed cut runs before the layout removes these characters. Each name takes more than
    // the 20 cells of its cut, and a removed character takes no cell: each name shows 19 cells
    // and the mark. The directory name has an escape sequence in its first cells, the repo name
    // a zero-width space, and the branch name a bell (U+0007) and a C1 control (U+009B).
    const left = typicalLeft({
      directory: "/Users/peter/Dev/sample\u001B[31m-project-with-a-long-name",
      repo: {
        root: "/Users/peter/Dev/brain",
        branch: "feat/\u0007statusline-\u009Bresponsive-layout",
        remote: "https://github.com/example/sample-\u200Bproject-with-a-long-name.git",
        markers: [],
      },
    });
    const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
    expect(view(row)).toBe(
      "( * sample[31m-project-… )  ( * sample-project-with… ][ feat/statusline-res… )  ( @@Fable 5.2 ][ high )",
    );
  });

  test("loses a control character that is the last character before the mark", () => {
    // 19 cells, then the escape character, then 3 cells: the cut keeps the escape character with
    // the 19 cells, and the layout removes it.
    const left = typicalLeft({
      directory: "/Users/peter/Dev/abcdefghijklmnopqrs\u001Btuv",
      repo: undefined,
    });
    const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
    expect(view(row)).toBe("( * abcdefghijklmnopqrs… )  ( @@Fable 5.2 ][ high )");
    expect(row.some((cell) => cell.char === "\u001B")).toBe(false);
  });

  test("leaves out a text that is only control characters", () => {
    const left = typicalLeft({ directory: "/Users/peter/\u001B", repo: undefined });
    const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
    expect(view(row)).toBe("( * )  ( @@Fable 5.2 ][ high )");
  });

  test("clamps the weekly figure of the model pill to the full and the empty progress icon", () => {
    const icon = (weeklyPercent: number): string[] => {
      const left = typicalLeft({
        directory: "",
        repo: undefined,
        model: { name: "Fable 5.2", effort: {}, fast: false, weeklyPercent },
      });
      const [row = []] = statuslineRows({ left, right: [], columns: 200, maxRows: 1 });
      return row.slice(2, 4).map((cell) => cell.char);
    };
    expect(icon(150)).toEqual(["\u{16B4}", " "]);
    expect(icon(-10)).toEqual([" ", "\u{16C0}"]);
  });
});

describe("a name with wide characters (R4.1, R4.4, the agent's choices 26 and 45)", () => {
  // `日本語プロジェクト` has 9 characters of two cells: 18 cells. With the model pill the left row
  // takes 49 cells: 24 for the directory pill, the gap of 2, and 23.
  const wide = { directory: "/Users/peter/日本語プロジェクト", repo: undefined };
  const leftRow = (columns: number): string | undefined =>
    views(statuslineRows({ left: typicalLeft(wide), right: [], columns, maxRows: 5 }))[0];

  test("takes two cells for each wide character in the measure of the row", () => {
    expect(leftRow(49)).toBe("( * 日本語プロジェクト )  ( @@Fable 5.2 ][ high )");
    // One cell too few: the width cut leaves 16 cells and the mark.
    expect(leftRow(48)).toBe("( * 日本語プロジェク… )  ( @@Fable 5.2 ][ high )");
  });

  test("is not split by the width cut: the name and the mark then take one cell less", () => {
    // 10 cells for the name: 9 cells before the mark would split the fifth character.
    expect(leftRow(41)).toBe("( * 日本語プ… )  ( @@Fable 5.2 ][ high )");
    expect(leftRow(40)).toBe("( * 日本語プ… )  ( @@Fable 5.2 ][ high )");
    // Below 8 cells and the mark the effort segment goes, and the name takes the room back.
    expect(leftRow(39)).toBe("( * 日本語プロジェ… )  ( @@Fable 5.2 )");
  });

  test("leaves the right group at the right edge of one row", () => {
    // The left group takes 49 cells and the context pill 28: 3 cells are between them at 80.
    const [row] = views(
      statuslineRows({
        left: typicalLeft(wide),
        right: typicalRight().slice(0, 1),
        columns: 80,
        maxRows: 5,
      }),
    );
    expect(row).toBe(
      `( * 日本語プロジェクト )  ( @@Fable 5.2 ][ high )${spaces(3)}( @@ctx ========== 286k/1M )`,
    );
  });
});
