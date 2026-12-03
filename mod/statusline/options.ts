// The option table of the statusline: the one source of each option (SPEC-010 R9.4). The rows are
// the 85 options of R9.1: the 79 options of DEC-165, in its order, which is the order of R9.3 (the
// 5 main switches, then the pills in the order of the screen), and the six cut options of DEC-178
// to DEC-180, each pair right after the label of its pill or segment. `bun run statusline:options`
// writes three places from this table: the `userConfig` block of `.claude-plugin/plugin.json`,
// `skills/setup-brain/statusline/OPTIONS.md` and the option part of `docs/statusline.md`
// (R12.1). `bun run check` fails when a place differs.
//
// The definition of each option (R12.2) is its `about` text, which says what the option changes
// and what each value does, followed by the sentences that each option of its kind shares:
// the value forms, the default, the rule that the logic of the pill still decides (DEC-135) and
// what a wrong value does (R3.5, R5.4, RES-278). Write each definition in ASD-STE100 and in the
// words of GLOSSARY.md.
//
// Mod code: no `node:`, no `Bun`, no import (RES-288).

/**
 * A form of value that a free-text option takes (DEC-165, DEC-172, SPEC-010 R5.1):
 * - `name`: a name of the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_compare`;
 * - `code`: a code of the cheat sheet, such as `e725`;
 * - `progress`: the progress icon, which the mod draws;
 * - `host`: the logo of the host of the project (`statuslineRepoIconMain` only);
 * - `text`: any text;
 * - `none`: no icon, or no label.
 */
export type TextForm = "name" | "code" | "progress" | "host" | "text" | "none";

type Row = {
  /** The flat key in `userConfig` (DEC-142). */
  readonly key: string;
  /** The title in `/config` and in the options dialog. */
  readonly title: string;
  /** The pill, and the segment or the limits in it, as the column Group of DEC-165 says. */
  readonly group: string;
  /** Whether `/config` shows the row while `statuslineAllOptions` is `off` (DEC-152). */
  readonly visible: boolean;
  /** What the option changes on the screen, and what each value does. The start of the definition. */
  readonly about: string;
};

/** A text with a fixed list of values. A wrong value gets the default (DEC-134). */
export type PickOption = Row & {
  readonly kind: "pick";
  readonly values: readonly string[];
  readonly default: string;
  /** The switch of a fixed cut (R4.1). It changes how a name shows, and permits no part (DEC-135). */
  readonly cut?: true;
};

/** A text with no list. */
export type TextOption = Row & {
  readonly kind: "text";
  readonly values: readonly TextForm[];
  readonly default: string;
};

/** A free number, with no `min` and no `max` (DEC-134). */
export type NumberOption = Row & {
  readonly kind: "number";
  /** `cells` is the unit of a cut length: the character places of the terminal (R4.1). */
  readonly unit: "tokens" | "percent" | "cells";
  readonly default: number;
  /** On a warning limit: the key of the critical limit of the same pill and unit (R3.5). */
  readonly criticalLimit?: string;
  /** On a critical limit: the key of the warning limit of the same pill and unit (R3.5). */
  readonly warningLimit?: string;
};

type TableRow = PickOption | TextOption | NumberOption;

/** The group of the 5 main options, which belong to no pill. */
export const mainGroup = "No pill";

export type StatuslineOption = TableRow & {
  /** The full definition of R12.2: what `/config`, `OPTIONS.md` and the user doc show. */
  readonly definition: string;
};

const iconForms =
  "The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. " +
  "It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. " +
  "`none` shows no icon.";

const labelForms = "The value is a text. `none` shows no label.";

const permits =
  "This option only permits what it names. The logic of the pill still decides if it shows.";

const cutPermits =
  "This option changes how the name shows. The logic of the pill still decides if the name shows.";

/**
 * The least length of a fixed cut, in cells (R4.1, the agent's choice 25): the cut length of the
 * width cut (R4.4), which keeps 8 cells and the mark `…`, or one cell less before a character of
 * two cells. So the fixed cut never cuts shorter than the width cut. The definition of each cut
 * length names this number.
 */
export const leastCutLength = 9;

const handEdit =
  "Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.";

/** The sentences on a wrong value, for each kind (R3.5, R5.4, RES-278). */
function wrongValue(row: TableRow): string[] {
  if (row.kind === "pick") {
    return [
      "A value that is not in the list gives the default.",
      "The session then shows one line that names the option.",
    ];
  }
  if (row.kind === "number") {
    const out = ["A number below 0 gives the default."];
    if (row.unit === "percent") {
      out.push("A number above 100 counts as 100.");
    }
    if (row.unit === "cells") {
      // The rules of a cut length (R4.1, agent's choice 25).
      out.push(
        `A number from 0 to below ${leastCutLength} counts as ${leastCutLength}.`,
        "A number that is not a whole number counts as the whole number below it.",
      );
    }
    if (row.criticalLimit !== undefined) {
      out.push(
        `When this limit is above \`${row.criticalLimit}\`, it takes the value of that limit, so the pill goes from good to critical.`,
      );
    }
    if (row.warningLimit !== undefined) {
      out.push(
        `When \`${row.warningLimit}\` is above this limit, the warning limit takes the value of this limit.`,
      );
    }
    out.push("A text in the place of a number stops the full Brain mod at the next session start.");
    return [...out, handEdit];
  }
  const out: string[] = [];
  if (row.values.includes("name")) {
    out.push(
      "An empty text, or a name or code that the Nerd Fonts list does not have, gives the default.",
      "A code that your statusline font does not have also gives the default.",
    );
    const other = (["progress", "host"] as const).filter((form) => !row.values.includes(form));
    if (other.length === 2) {
      out.push("`progress` and `host` are not values of this option: each gives the default.");
    } else if (other.length === 1) {
      out.push(`\`${other[0]}\` is not a value of this option: it gives the default.`);
    }
  }
  out.push(
    "A number or a list in the place of a text stops the full Brain mod at the next session start.",
  );
  return [...out, handEdit];
}

/** The definition of R12.2: the `about` text, then the sentences that each option of its kind shares. */
function define(row: TableRow): string {
  const out = [row.about];
  if (row.kind === "text") {
    out.push(row.values.includes("name") ? iconForms : labelForms);
  }
  out.push(
    `The default is \`${row.default}\`.`,
    "When `settings.json` does not have this option, the mod uses the default.",
  );
  if (row.group !== mainGroup && row.kind !== "number") {
    out.push(row.kind === "pick" && row.cut ? cutPermits : permits);
  }
  return [...out, ...wrongValue(row)].join(" ");
}

const table: readonly TableRow[] = [
  {
    key: "statusline",
    title: "Statusline",
    group: mainGroup,
    visible: true,
    kind: "pick",
    values: ["on", "off"],
    default: "off",
    about:
      "Turns the statusline of Brain on or off. With `on`, the mod draws the statusline under the prompt box of Claude Code. With `off`, the mod draws nothing. The statusline needs the statusline font, so the statusline setup of setup-brain builds the font first and then sets this option to `on`. The setup writes the option into the settings file of the scope where Brain is installed: the user settings, or `.claude/settings.json` or `.claude/settings.local.json` of a project. A value in a settings file of a project applies in that project only, and a change there shows from the next session. With `on`, the statusline shows in the place of a `statusLine` command of your own, and that command does not change. With `on`, the mod still draws nothing in four cases: the statusline font is not set up on this Mac, an administrator set a `statusLine` command in the managed settings, in screen reader mode, and on Claude Code before 2.1.334. With `on` and no font, the session shows one line that names `/setup-brain`.",
  },
  {
    key: "statuslineAccountData",
    title: "Statusline account data",
    group: mainGroup,
    visible: true,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Lets the mod get the account data: the usage and usage credits figures of your Anthropic account. With `on`, the mod asks Anthropic with the login of Claude Code: for the usage figures every 30 minutes, and for the usage credits every 5 minutes. With `off`, the mod sends no request, and the pills act as with no account data at once. With `on`, the pills act as with no account data when the saved account data gets old: after 2 hours for the usage credits, after 9 hours for the usage figures. In a session with the variable `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` set, the mod also sends no request, and the pills act as with no account data: that token can belong to another account. With no account data, the usage credits pill shows only its icon and its label. The progress icon of the model pill then shows the 7-day limit that Claude Code gives. In fast mode no usage pill then shows. This option works only while `statusline` is `on`.",
  },
  {
    key: "statuslinePullRequest",
    title: "Statusline pull request",
    group: mainGroup,
    visible: true,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Lets the repo pill show the number of the open pull request of the branch. With `on`, the mod reads the pull requests of the project on GitHub with `git ls-remote`: at the session start, when the branch changes, and every 5 minutes. With `off`, the mod does not read them and shows no number. A project that is not on GitHub shows no number.",
  },
  {
    key: "statuslineSessionEndMessage",
    title: "Statusline session-end message",
    group: mainGroup,
    visible: true,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Lets the mod send the session-end message. With `on`, the mod sends a message to the main agent when the context pill gets to the level critical. The message tells the agent to prepare the end of the session. Nothing shows on the screen. With `off`, the mod sends no message. This option works only while `statusline` is `on`.",
  },
  {
    key: "statuslineAllOptions",
    title: "Statusline all options",
    group: mainGroup,
    visible: true,
    kind: "pick",
    values: ["on", "off"],
    default: "off",
    about:
      "Shows each statusline option in `/config`. With `off`, `/config` shows only the 5 main options: `statusline`, `statuslineAccountData`, `statuslinePullRequest`, `statuslineSessionEndMessage` and this option. With `on`, `/config` shows all 85 options. A hidden option still works: the mod reads it from `settings.json`, and `/config` still sets it by its key. The search of `/config` does not find a hidden option.",
  },
  {
    key: "statuslineDirectory",
    title: "Statusline directory",
    group: "Directory pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the directory pill: the name of the directory that the session works in. With `on`, the directory pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineDirectoryIcon",
    title: "Statusline directory icon",
    group: "Directory pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-md-folder_outline",
    about: "The icon at the start of the directory pill.",
  },
  {
    key: "statuslineDirectoryLabel",
    title: "Statusline directory label",
    group: "Directory pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the directory pill: a text after its icon and before the name of the directory.",
  },
  {
    key: "statuslineDirectoryCut",
    title: "Statusline directory cut",
    group: "Directory pill",
    visible: false,
    kind: "pick",
    cut: true,
    values: ["on", "off"],
    default: "on",
    about:
      "Turns the fixed cut of the name of the directory in the directory pill on or off. The fixed cut limits the name to the length that `statuslineDirectoryCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. With `on` and with `off`, the width cut can still cut the name in a row that is too wide for the terminal.",
  },
  {
    key: "statuslineDirectoryCutLength",
    title: "Statusline directory cut length",
    group: "Directory pill",
    visible: false,
    kind: "number",
    unit: "cells",
    default: 20,
    about:
      "The length of the fixed cut of the name of the directory in the directory pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineDirectoryCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name further: it keeps at least 8 cells and `…`, or one cell less before a character that takes two cells. While `statuslineDirectoryCut` is `off`, this option changes nothing.",
  },
  {
    key: "statuslineRepo",
    title: "Statusline repo",
    group: "Repo pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the repo pill: the project on its host and the branch. Its icon shows the state of the working tree. With `on`, the repo pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineRepoIconMain",
    title: "Statusline repo icon main",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "host", "none"],
    default: "host",
    about:
      "The icon of the repo pill while the main branch is checked out. With `host`, the mod shows the GitHub logo for a project on GitHub, and the git logo for a project on another host.",
  },
  {
    key: "statuslineRepoIconBranch",
    title: "Statusline repo icon branch",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_branch",
    about: "The icon of the repo pill while a branch that is not the main branch is checked out.",
  },
  {
    key: "statuslineRepoIconWorktree",
    title: "Statusline repo icon worktree",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-cod-worktree_small",
    about: "The icon of the repo pill while the session works in a linked worktree of git.",
  },
  {
    key: "statuslineRepoIconDetached",
    title: "Statusline repo icon detached",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_commit",
    about:
      "The icon of the repo pill while HEAD is on a commit and not on a branch (a detached HEAD).",
  },
  {
    key: "statuslineRepoIconMerge",
    title: "Statusline repo icon merge",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_merge",
    about: "The icon of the repo pill while a merge is not finished.",
  },
  {
    key: "statuslineRepoIconRebase",
    title: "Statusline repo icon rebase",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_compare",
    about: "The icon of the repo pill while a rebase is not finished.",
  },
  {
    key: "statuslineRepoIconBisect",
    title: "Statusline repo icon bisect",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_compare",
    about: "The icon of the repo pill while a bisect is not finished.",
  },
  {
    key: "statuslineRepoIconCherryPickRevert",
    title: "Statusline repo icon cherry-pick or revert",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "nf-dev-git_commit",
    about: "The icon of the repo pill while a cherry-pick or a revert is not finished.",
  },
  {
    key: "statuslineRepoLabel",
    title: "Statusline repo label",
    group: "Repo pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about: "The label of the repo pill: a text after its icon and before the name of the project.",
  },
  {
    key: "statuslineRepoCut",
    title: "Statusline repo cut",
    group: "Repo pill",
    visible: false,
    kind: "pick",
    cut: true,
    values: ["on", "off"],
    default: "on",
    about:
      "Turns the fixed cut of the name of the project in the repo pill on or off. The fixed cut limits the name to the length that `statuslineRepoCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. The width cut does not cut the name of the project, so with `off` the mod does not cut this name.",
  },
  {
    key: "statuslineRepoCutLength",
    title: "Statusline repo cut length",
    group: "Repo pill",
    visible: false,
    kind: "number",
    unit: "cells",
    default: 20,
    about:
      "The length of the fixed cut of the name of the project in the repo pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineRepoCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name of the directory and the name of the branch further, but not the name of the project. While `statuslineRepoCut` is `off`, this option changes nothing.",
  },
  {
    key: "statuslineRepoBranch",
    title: "Statusline repo branch",
    group: "Repo pill, branch segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the branch segment of the repo pill: the name of the branch. With `on`, the branch segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineRepoBranchIcon",
    title: "Statusline repo branch icon",
    group: "Repo pill, branch segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the branch segment of the repo pill.",
  },
  {
    key: "statuslineRepoBranchLabel",
    title: "Statusline repo branch label",
    group: "Repo pill, branch segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the branch segment of the repo pill: a text after its icon and before the name of the branch.",
  },
  {
    key: "statuslineRepoBranchCut",
    title: "Statusline repo branch cut",
    group: "Repo pill, branch segment",
    visible: false,
    kind: "pick",
    cut: true,
    values: ["on", "off"],
    default: "on",
    about:
      "Turns the fixed cut of the name of the branch in the branch segment of the repo pill on or off. The fixed cut limits the name to the length that `statuslineRepoBranchCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. With `on` and with `off`, the width cut can still cut the name in a row that is too wide for the terminal.",
  },
  {
    key: "statuslineRepoBranchCutLength",
    title: "Statusline repo branch cut length",
    group: "Repo pill, branch segment",
    visible: false,
    kind: "number",
    unit: "cells",
    default: 20,
    about:
      "The length of the fixed cut of the name of the branch in the branch segment of the repo pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineRepoBranchCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name further: it keeps at least 8 cells and `…`, or one cell less before a character that takes two cells. While `statuslineRepoBranchCut` is `off`, this option changes nothing.",
  },
  {
    key: "statuslineModel",
    title: "Statusline model",
    group: "Model pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the model pill: the model that answers and its effort level. With `on`, the model pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineModelIcon",
    title: "Statusline model icon",
    group: "Model pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the model pill. With `progress`, the pill shows the progress icon, which fills as the weekly limit of the model is used. When no limit data is there, the robot icon shows in its place.",
  },
  {
    key: "statuslineModelLabel",
    title: "Statusline model label",
    group: "Model pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about: "The label of the model pill: a text after its icon and before the name of the model.",
  },
  {
    key: "statuslineModelEffort",
    title: "Statusline model effort",
    group: "Model pill, effort segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the effort segment of the model pill: the effort level of the model, such as `high`. With `on`, the effort segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineModelEffortIcon",
    title: "Statusline model effort icon",
    group: "Model pill, effort segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the effort segment of the model pill.",
  },
  {
    key: "statuslineModelEffortLabel",
    title: "Statusline model effort label",
    group: "Model pill, effort segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the effort segment of the model pill: a text after its icon and before the effort level.",
  },
  {
    key: "statuslineModelFast",
    title: "Statusline model fast",
    group: "Model pill, fast segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the fast segment of the model pill while fast mode is on. The fast segment has no data of its own: it shows only its icon and its label. With `on`, the fast segment shows while fast mode is on and the segment has an icon or a label. With `off`, it does not show.",
  },
  {
    key: "statuslineModelFastIcon",
    title: "Statusline model fast icon",
    group: "Model pill, fast segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about:
      "The icon of the fast segment of the model pill. The fast segment shows only while fast mode is on.",
  },
  {
    key: "statuslineModelFastLabel",
    title: "Statusline model fast label",
    group: "Model pill, fast segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "fast",
    about:
      "The label of the fast segment of the model pill: the text that shows while fast mode is on. With `none` and no icon, the fast segment does not show.",
  },
  {
    key: "statuslineContext",
    title: "Statusline context",
    group: "Context pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the context pill: how full the context window is. Its level tells you when to start a new session or to use `/clear`. With `on`, the context pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineContextIcon",
    title: "Statusline context icon",
    group: "Context pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the context pill. With `progress`, the pill shows the progress icon, which fills as the context window fills.",
  },
  {
    key: "statuslineContextLabel",
    title: "Statusline context label",
    group: "Context pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "ctx",
    about: "The label of the context pill: a text after its icon and before its progress bar.",
  },
  {
    key: "statuslineContextProgressBar",
    title: "Statusline context progress bar",
    group: "Context pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the progress bar of the context pill: the tokens in the context against the full context window. With `on`, the progress bar shows. With `off`, it does not show.",
  },
  {
    key: "statuslineContextProgressValue",
    title: "Statusline context progress value",
    group: "Context pill",
    visible: false,
    kind: "pick",
    values: ["percentage", "units", "none"],
    default: "units",
    about:
      "The progress value of the context pill: the text after its progress bar. With `units`, it shows the tokens in the context and the size of the context window, such as `460k/1M`. With `percentage`, it shows the share of the context window that is used, such as `46%`. With `none`, it shows no progress value.",
  },
  {
    key: "statuslineContextLargeWindowWarningTokens",
    title: "Statusline context large window warning tokens",
    group: "Context pill, limits",
    visible: false,
    kind: "number",
    unit: "tokens",
    default: 200_000,
    criticalLimit: "statuslineContextLargeWindowCriticalTokens",
    about:
      "The token limit from which the context pill gets the level warning. The unit is tokens in the context. This limit is for a large context window. For a small window, `statuslineContextSmallWindowWarningPercent` sets the limit as a percent of the window. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window of 400K tokens or more, and the percent limit decides for a smaller window. For example, a window of 1M tokens gets the level warning at 200K tokens, and a window of 200K tokens gets it at 100K tokens.",
  },
  {
    key: "statuslineContextLargeWindowCriticalTokens",
    title: "Statusline context large window critical tokens",
    group: "Context pill, limits",
    visible: false,
    kind: "number",
    unit: "tokens",
    default: 400_000,
    warningLimit: "statuslineContextLargeWindowWarningTokens",
    about:
      "The token limit from which the context pill gets the level critical. The unit is tokens in the context. This limit is for a large context window. For a small window, `statuslineContextSmallWindowCriticalPercent` sets the limit as a percent of the window. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window of 500K tokens or more, and the percent limit decides for a smaller window. For example, a window of 1M tokens gets the level critical at 400K tokens, and a window of 200K tokens gets it at 160K tokens. At the level critical the mod also sends the session-end message, while `statuslineSessionEndMessage` is `on`.",
  },
  {
    key: "statuslineContextSmallWindowWarningPercent",
    title: "Statusline context small window warning percent",
    group: "Context pill, limits",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 50,
    criticalLimit: "statuslineContextSmallWindowCriticalPercent",
    about:
      "The percent limit from which the context pill gets the level warning. The unit is percent of the context window: a number from 0 to 100. This limit is for a small context window. For a large window, `statuslineContextLargeWindowWarningTokens` sets the limit as a token count. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window smaller than 400K tokens, and the token limit decides for a larger window. For example, a window of 200K tokens gets the level warning at 100K tokens, which is 50% of the window.",
  },
  {
    key: "statuslineContextSmallWindowCriticalPercent",
    title: "Statusline context small window critical percent",
    group: "Context pill, limits",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 80,
    warningLimit: "statuslineContextSmallWindowWarningPercent",
    about:
      "The percent limit from which the context pill gets the level critical. The unit is percent of the context window: a number from 0 to 100. This limit is for a small context window. For a large window, `statuslineContextLargeWindowCriticalTokens` sets the limit as a token count. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window smaller than 500K tokens, and the token limit decides for a larger window. For example, a window of 200K tokens gets the level critical at 160K tokens, which is 80% of the window. At the level critical the mod also sends the session-end message, while `statuslineSessionEndMessage` is `on`.",
  },
  {
    key: "statuslineUsage5h",
    title: "Statusline usage 5h",
    group: "Usage pill 5h",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the usage pill `5h`: how much of the 5-hour usage limit of your plan is used. It shows only for an account that has this limit. With `on`, the usage pill `5h` shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage5hIcon",
    title: "Statusline usage 5h icon",
    group: "Usage pill 5h",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the usage pill `5h`. With `progress`, the pill shows the progress icon, which fills as the 5-hour usage limit is used.",
  },
  {
    key: "statuslineUsage5hLabel",
    title: "Statusline usage 5h label",
    group: "Usage pill 5h",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "5h",
    about: "The label of the usage pill `5h`: a text after its icon and before its progress bar.",
  },
  {
    key: "statuslineUsage5hProgressBar",
    title: "Statusline usage 5h progress bar",
    group: "Usage pill 5h",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the progress bar of the usage pill `5h`: how much of the 5-hour usage limit is used. With `on`, the progress bar shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage5hProgressValue",
    title: "Statusline usage 5h progress value",
    group: "Usage pill 5h",
    visible: false,
    kind: "pick",
    values: ["percentage", "none"],
    default: "percentage",
    about:
      "The progress value of the usage pill `5h`: the text after its progress bar. With `percentage`, it shows the share of the 5-hour usage limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value.",
  },
  {
    key: "statuslineUsage5hReset",
    title: "Statusline usage 5h reset",
    group: "Usage pill 5h, reset segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the reset segment of the usage pill `5h`: the time until the 5-hour usage limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage5hResetIcon",
    title: "Statusline usage 5h reset icon",
    group: "Usage pill 5h, reset segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the reset segment of the usage pill `5h`.",
  },
  {
    key: "statuslineUsage5hResetLabel",
    title: "Statusline usage 5h reset label",
    group: "Usage pill 5h, reset segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the reset segment of the usage pill `5h`: a text after its icon and before the time.",
  },
  {
    key: "statuslineUsage5hWarningPercent",
    title: "Statusline usage 5h warning percent",
    group: "Usage pill 5h, limit",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 75,
    about:
      "The limit from which the usage pill `5h` gets the level warning. The unit is percent of the 5-hour usage limit: a number from 0 to 100. The usage pill `5h` has no level critical.",
  },
  {
    key: "statuslineUsage7d",
    title: "Statusline usage 7d",
    group: "Usage pill 7d",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the usage pill `7d`: how much of the 7-day usage limit of your plan is used. With `on`, the usage pill `7d` shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage7dIcon",
    title: "Statusline usage 7d icon",
    group: "Usage pill 7d",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the usage pill `7d`. With `progress`, the pill shows the progress icon, which fills as the 7-day usage limit is used.",
  },
  {
    key: "statuslineUsage7dLabel",
    title: "Statusline usage 7d label",
    group: "Usage pill 7d",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "7d",
    about: "The label of the usage pill `7d`: a text after its icon and before its progress bar.",
  },
  {
    key: "statuslineUsage7dProgressBar",
    title: "Statusline usage 7d progress bar",
    group: "Usage pill 7d",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the progress bar of the usage pill `7d`: how much of the 7-day usage limit is used. With `on`, the progress bar shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage7dProgressValue",
    title: "Statusline usage 7d progress value",
    group: "Usage pill 7d",
    visible: false,
    kind: "pick",
    values: ["percentage", "none"],
    default: "percentage",
    about:
      "The progress value of the usage pill `7d`: the text after its progress bar. With `percentage`, it shows the share of the 7-day usage limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value.",
  },
  {
    key: "statuslineUsage7dReset",
    title: "Statusline usage 7d reset",
    group: "Usage pill 7d, reset segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the reset segment of the usage pill `7d`: the time until the 7-day usage limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsage7dResetIcon",
    title: "Statusline usage 7d reset icon",
    group: "Usage pill 7d, reset segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the reset segment of the usage pill `7d`.",
  },
  {
    key: "statuslineUsage7dResetLabel",
    title: "Statusline usage 7d reset label",
    group: "Usage pill 7d, reset segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the reset segment of the usage pill `7d`: a text after its icon and before the time.",
  },
  {
    key: "statuslineUsage7dWarningPercent",
    title: "Statusline usage 7d warning percent",
    group: "Usage pill 7d, limit",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 75,
    about:
      "The limit from which the usage pill `7d` gets the level warning. The unit is percent of the 7-day usage limit: a number from 0 to 100. The usage pill `7d` has no level critical.",
  },
  {
    key: "statuslineUsageSpend",
    title: "Statusline usage spend",
    group: "Spend pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the spend pill, the usage pill with the label `spend`: how much of the spend limit is used. It shows only when Claude Code gives a spend limit, for example for an account behind a gateway. With `on`, the spend pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageSpendIcon",
    title: "Statusline usage spend icon",
    group: "Spend pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the spend pill. With `progress`, the pill shows the progress icon, which fills as the spend limit is used.",
  },
  {
    key: "statuslineUsageSpendLabel",
    title: "Statusline usage spend label",
    group: "Spend pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "spend",
    about: "The label of the spend pill: a text after its icon and before its progress bar.",
  },
  {
    key: "statuslineUsageSpendProgressBar",
    title: "Statusline usage spend progress bar",
    group: "Spend pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the progress bar of the spend pill: how much of the spend limit is used. With `on`, the progress bar shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageSpendProgressValue",
    title: "Statusline usage spend progress value",
    group: "Spend pill",
    visible: false,
    kind: "pick",
    values: ["percentage", "none"],
    default: "percentage",
    about:
      "The progress value of the spend pill: the text after its progress bar. With `percentage`, it shows the share of the spend limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value.",
  },
  {
    key: "statuslineUsageSpendReset",
    title: "Statusline usage spend reset",
    group: "Spend pill, reset segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the reset segment of the spend pill: the time until the spend limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageSpendResetIcon",
    title: "Statusline usage spend reset icon",
    group: "Spend pill, reset segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the reset segment of the spend pill.",
  },
  {
    key: "statuslineUsageSpendResetLabel",
    title: "Statusline usage spend reset label",
    group: "Spend pill, reset segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "none",
    about:
      "The label of the reset segment of the spend pill: a text after its icon and before the time.",
  },
  {
    key: "statuslineUsageSpendWarningPercent",
    title: "Statusline usage spend warning percent",
    group: "Spend pill, limit",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 75,
    about:
      "The limit from which the spend pill gets the level warning. The unit is percent of the spend limit: a number from 0 to 100. The spend pill has no level critical.",
  },
  {
    key: "statuslineUsageCredits",
    title: "Statusline usage credits",
    group: "Usage credits pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the usage credits pill: the usage credits of your account, used this month against the money that the account can spend. It does not show while the config file of Claude Code says that extra usage is off. It also does not show with no login to an Anthropic account. With `on`, the usage credits pill shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageCreditsIcon",
    title: "Statusline usage credits icon",
    group: "Usage credits pill",
    visible: false,
    kind: "text",
    values: ["name", "code", "progress", "none"],
    default: "progress",
    about:
      "The icon at the start of the usage credits pill. With `progress`, the pill shows the progress icon while it has a progress bar, and the check icon while it has none.",
  },
  {
    key: "statuslineUsageCreditsLabel",
    title: "Statusline usage credits label",
    group: "Usage credits pill",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "credits",
    about:
      "The label of the usage credits pill: a text after its icon and before its progress bar.",
  },
  {
    key: "statuslineUsageCreditsProgressBar",
    title: "Statusline usage credits progress bar",
    group: "Usage credits pill",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the progress bar of the usage credits pill: the money used this month against the money that the account can spend. The money that the account can spend is the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. With auto reload on and no monthly spend limit, the pill has no progress bar. With `on`, the progress bar shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageCreditsProgressValue",
    title: "Statusline usage credits progress value",
    group: "Usage credits pill",
    visible: false,
    kind: "pick",
    values: ["percentage", "units", "none"],
    default: "units",
    about:
      "The progress value of the usage credits pill: the text after its progress bar. With `units`, it shows the money used and the money that the account can spend, in US dollars, such as `$12/$50`. With `percentage`, it shows the share that is used, such as `24%`. With `none`, it shows no progress value.",
  },
  {
    key: "statuslineUsageCreditsTotal",
    title: "Statusline usage credits total",
    group: "Usage credits pill, total segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the total segment of the usage credits pill: the credits that are left on the account, such as `$38`. It does not show when the progress bar is all the credits, because the progress value then shows them. With `on`, the total segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageCreditsTotalIcon",
    title: "Statusline usage credits total icon",
    group: "Usage credits pill, total segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the total segment of the usage credits pill.",
  },
  {
    key: "statuslineUsageCreditsTotalLabel",
    title: "Statusline usage credits total label",
    group: "Usage credits pill, total segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "total",
    about:
      "The label of the total segment of the usage credits pill: a text after its icon and before the amount.",
  },
  {
    key: "statuslineUsageCreditsReloads",
    title: "Statusline usage credits reloads",
    group: "Usage credits pill, reloads segment",
    visible: false,
    kind: "pick",
    values: ["on", "off"],
    default: "on",
    about:
      "Shows the reloads segment of the usage credits pill: the amount of one auto reload, such as `$25`, while auto reload is on. With `on`, the reloads segment shows. With `off`, it does not show.",
  },
  {
    key: "statuslineUsageCreditsReloadsIcon",
    title: "Statusline usage credits reloads icon",
    group: "Usage credits pill, reloads segment",
    visible: false,
    kind: "text",
    values: ["name", "code", "none"],
    default: "none",
    about: "The icon at the start of the reloads segment of the usage credits pill.",
  },
  {
    key: "statuslineUsageCreditsReloadsLabel",
    title: "Statusline usage credits reloads label",
    group: "Usage credits pill, reloads segment",
    visible: false,
    kind: "text",
    values: ["text", "none"],
    default: "reloads",
    about:
      "The label of the reloads segment of the usage credits pill: a text after its icon and before the amount.",
  },
  {
    key: "statuslineUsageCreditsWarningPercent",
    title: "Statusline usage credits warning percent",
    group: "Usage credits pill, limits",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 75,
    criticalLimit: "statuslineUsageCreditsCriticalPercent",
    about:
      "The limit from which the usage credits pill gets the level warning. The unit is percent of the money that the account can spend this month: the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. It is a number from 0 to 100.",
  },
  {
    key: "statuslineUsageCreditsCriticalPercent",
    title: "Statusline usage credits critical percent",
    group: "Usage credits pill, limits",
    visible: false,
    kind: "number",
    unit: "percent",
    default: 90,
    warningLimit: "statuslineUsageCreditsWarningPercent",
    about:
      "The limit from which the usage credits pill gets the level critical. The unit is percent of the money that the account can spend this month: the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. It is a number from 0 to 100.",
  },
];

export const statuslineOptions: readonly StatuslineOption[] = table.map((row) => ({
  ...row,
  definition: define(row),
}));
