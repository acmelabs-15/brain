import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { statuslineRows } from "../layout";
import type { Cell } from "../layout";
import type { Pill } from "../pill";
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
    expect(row).toEqual([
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
    ]);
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
    expect(row.slice(9, 13)).toEqual([
      { char: " ", fg: text, bg: pink },
      { char: "\u{E0D6}", fg: pink },
      { char: "\u{E0D7}", fg: pink },
      { char: " ", fg: text, bg: pink },
    ]);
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
    const fill = "#c4881c";
    const used = "#ffe8ee";
    const free = "#956715";
    expect(row.slice(2, 4)).toEqual([
      { char: "\u{16A6}", fg: used, bg: fill },
      { char: "\u{16C6}", fg: free, bg: fill },
    ]);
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

describe("the move of the right group to a second row (R4.3)", () => {
  test("starts below width 160, and the right row starts its steps again", () => {
    expect(typicalRows(155)).toEqual([typicalLeftRow, "~", rightStep1, "~"]);
  });

  test("gives the right row its own steps: step 2 and step 3 in a narrow row", () => {
    expect(typicalRows(126)).toEqual([typicalLeftRow, "~", rightStep2, "~"]);
    expect(typicalRows(125)).toEqual([typicalLeftRow, "~", rightStep3, "~"]);
  });
});
