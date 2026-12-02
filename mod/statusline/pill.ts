// The shared form of a pill (SPEC-010 R2, R4, R13): what the pill functions of tasks 11 and 12
// return, and what the layout of task 13 measures, steps, hides, cuts and turns into cells. A pill
// here is plain data: its parts, its segments, its level and its colors. The layout needs no input
// of a pill. An option or the logic of a pill that hides a pill, a segment or a part leaves it out
// of the data, so a width step only hides what still shows (R4.7, DEC-133).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Level } from "./levels";
import type { IconValue } from "./values";

/** The pills of the left group, in the order of the screen (R2). */
export const leftPillIds = ["directory", "repo", "model"] as const;

/** The pills of the right group, in the order of the screen: shortest time scale first (R2). */
export const rightPillIds = [
  "context",
  "usage5h",
  "usage7d",
  "usageSpend",
  "usageCredits",
] as const;

/** The name of a pill. Each name is the pill word of its option keys (DEC-165), in camel case. */
export type PillId = (typeof leftPillIds)[number] | (typeof rightPillIds)[number];

/**
 * The segments that each pill can have, in the order of the screen (DEC-135, DEC-165). A usage pill
 * has one reset segment, which tells the time to the reset of its limit.
 */
export type SegmentIds = {
  readonly directory: never;
  readonly repo: "branch";
  readonly model: "effort" | "fast";
  readonly context: never;
  readonly usage5h: "reset";
  readonly usage7d: "reset";
  readonly usageSpend: "reset";
  readonly usageCredits: "total" | "reloads";
};

/** The name of a segment. Together with the pill name it tells one segment. */
export type SegmentId = SegmentIds[PillId];

/** A color as `#rrggbb`, lower case. */
export type Color = `#${string}`;

/**
 * The colors of a pill. The fill color is also the color of the round ends and of the dividers
 * (`~/.claude/statusline.ts`, `buildPill` and `divider`).
 */
export type PillColors = {
  /** The fill of the pill. */
  readonly fill: Color;
  /** The text and the icons. */
  readonly text: Color;
  /** The used part of the progress bar and of the progress icon. */
  readonly progressUsed: Color;
  /** The part of the progress bar and of the progress icon that is not used: the fill, darker. */
  readonly progressFree: Color;
};

/**
 * The colors of each level. Good and critical are from the script (`LEVEL_LOOKS`); warning is
 * from R3.6 (DEC-182). Colors are no option (DEC-137). A pill with no level (directory, repo,
 * model) takes the colors of the level good.
 */
export const pillColors: Readonly<Record<Level, PillColors>> = {
  // Pink, the color of `error` in the dark theme of Claude Code.
  good: { fill: "#ff6b80", text: "#ffe8ee", progressUsed: "#ffe8ee", progressFree: "#c25161" },
  // Orange (DEC-182), with the text and the progress colors of the reference (RES-303).
  warning: { fill: "#f58130", text: "#fff1e6", progressUsed: "#fff1e6", progressFree: "#b85f22" },
  // Deep red with white text, as a stop sign.
  critical: { fill: "#c9343f", text: "#ffe8ee", progressUsed: "#ffe8ee", progressFree: "#992830" },
};

/**
 * An icon, by its source code and its copy code (R5.3). The layout draws the copy code. The
 * default look check of R13 compares an icon by the name of its source code. A `progress` value
 * becomes a progress icon part, and a `host` value becomes the icon of the host, before a pill
 * returns.
 */
export type IconPart = Extract<IconValue, { readonly kind: "icon" }>;

/**
 * The progress icon (R5.1): it fills to show the fraction, in the progress colors of its pill.
 * It takes two cells, the second of which is the space after it.
 */
export type ProgressIconPart = {
  readonly kind: "progressIcon";
  /** The used share, from 0 to 1. The layout takes a value below 0 as 0 and above 1 as 1. */
  readonly fraction: number;
};

/** The label of a pill or of a segment: the text of its label option, never `none`. */
export type LabelPart = {
  readonly kind: "label";
  readonly text: string;
};

/**
 * The name of a text that the width cut of the layout can cut to the cut length 9: 8 cells and
 * `…`, or one cell less before a character of two cells (R4.4, DEC-150, DEC-178). The repo name
 * is not one: only its fixed cut cuts it (DEC-179).
 */
export type CutName = "branch" | "directory";

/**
 * A text of the data of a pill: a directory name, a project name, a branch name, a model name,
 * an effort level, a reset time or an amount.
 */
export type TextPart = {
  readonly kind: "text";
  readonly text: string;
  /**
   * Set on the branch name and on the directory name only: the width cut of the layout cuts this
   * text in the hide order of the left row (R4.4), from the name as the fixed cut left it. A text
   * of 9 cells or fewer is not cut.
   */
  readonly cut?: CutName;
};

/**
 * The progress bar (R4.2): ten cells in the progress colors of its pill. The layout removes it
 * at width step 3.
 */
export type ProgressBarPart = {
  readonly kind: "progressBar";
  /** The used share, from 0 to 1. The layout takes a value below 0 as 0 and above 1 as 1. */
  readonly fraction: number;
  /**
   * The limits on the bar, as fractions between 0 and 1. The bar breaks at each limit that the
   * used part has not got to yet (the script's `ticks`).
   */
  readonly breaks: readonly number[];
};

/**
 * The progress value (R4.2): the figure of the progress bar, such as ` 5%`, `460k/1M` or
 * `$30/$100`, with its padding. The layout removes it at width step 1.
 */
export type ProgressValuePart = {
  readonly kind: "progressValue";
  readonly text: string;
};

/**
 * One part of a pill or of a segment. The parts are in the order of the screen, and the layout
 * puts one space between two parts. No text holds a space at its start or end for that purpose.
 */
export type Part =
  | IconPart
  | ProgressIconPart
  | LabelPart
  | TextPart
  | ProgressBarPart
  | ProgressValuePart;

/** One segment of a pill: the layout draws a divider before it. */
export type Segment<Id extends SegmentId = SegmentId> = {
  readonly id: Id;
  readonly parts: readonly Part[];
  /**
   * The parts from width step 2 on (R4.2): the total segment keeps only its amount, and the
   * reloads segment keeps only its label. With no short form the segment keeps its parts.
   */
  readonly short?: readonly Part[];
};

/** A pill of one name, as the pill functions return it. */
export type PillOf<Id extends PillId> = {
  readonly id: Id;
  /**
   * What the pill tells the user to do (R3). Absent on a pill with no figure to judge: the
   * directory pill, the repo pill, the model pill, and the usage credits pill with no amounts.
   */
  readonly level?: Level;
  /** Usually `pillColors[level ?? "good"]`. */
  readonly colors: PillColors;
  /** The parts before the first divider. */
  readonly parts: readonly Part[];
  /** The segments after the parts, each after a divider, in the order of the screen. */
  readonly segments: readonly Segment<SegmentIds[Id]>[];
  /**
   * The number of the open pull request (R7), on the repo pill only. It is no part of the pill
   * shape: the script draws `#N` after the last pill of the left group, dim and amber
   * (`~/.claude/statusline.ts`, the PR segment). It goes first of the width steps (R4.2).
   */
  readonly pullRequest?: Id extends "repo" ? number : never;
};

/** Any pill. The name tells which segments it can have. */
export type Pill = { [Id in PillId]: PillOf<Id> }[PillId];
