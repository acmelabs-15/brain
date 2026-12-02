// The capture tool of the default look check (SPEC-010 R13.1), `bun run statusline:golden`. It
// runs `~/.claude/statusline.ts` for each case of `cases.ts` and saves the cells of its output as
// golden files in `mod/statusline/__tests__/golden/`. It runs on Peter's machine only, because only
// there the script exists; the test reads only the golden files.
//
// The script reads `HOME` for its data files. The tool gives it a throwaway `HOME` with fixture
// files and a working folder in a throwaway git repo, so it never reads Peter's own data files and
// writes nothing under `~/.claude`. The only real file that it reads is the script itself.
//
//   bun run statusline:golden              each case
//   bun run statusline:golden -- <id> ...  the named cases only
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

import { goldenCases, offsetMs } from "./cases";
import type { CaseAccount, CaseLimit, GitState, GoldenCase } from "./cases";
import { encodeRow, goldenText } from "./golden-file";
import type { GitFacts, GoldenCell, GoldenFile } from "./golden-file";

const REPO_ROOT = path.resolve(import.meta.dir, "../../..");
export const GOLDEN_DIR = path.join(REPO_ROOT, "mod/statusline/__tests__/golden");
const SCRIPT = path.join(homedir(), ".claude/statusline.ts");

/** The icons of the script, by the code of its copy (`~/.claude/statusline.ts`, lines 307-319). */
const SCRIPT_ICONS: ReadonlyMap<number, string> = new Map([
  [0x10_00_10, "nf-md-folder_outline"],
  [0x10_00_11, "nf-dev-git"],
  [0x10_00_12, "nf-dev-git_branch"],
  [0x10_00_13, "nf-custom-folder_git"],
  [0x10_00_14, "nf-md-robot_outline"],
  [0x10_00_16, "nf-dev-git_merge"],
  [0x10_00_17, "nf-dev-git_compare"],
  [0x10_00_18, "nf-dev-git_commit"],
  [0x10_00_19, "nf-fa-check_circle"],
  [0x10_00_1a, "nf-cod-github"],
]);

/** The git markers that the mod checks (R2). */
const MARKERS = [
  "rebase-merge",
  "rebase-apply",
  "MERGE_HEAD",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD",
  "BISECT_LOG",
] as const;

/** The marker that each unfinished operation of a case leaves. */
const STATE_MARKERS: Partial<Record<GitState, (typeof MARKERS)[number]>> = {
  merge: "MERGE_HEAD",
  rebase: "rebase-merge",
  cherryPick: "CHERRY_PICK_HEAD",
  revert: "REVERT_HEAD",
  bisect: "BISECT_LOG",
};

const OWNER = "example-org";
const PROJECT = "sample-project";

/** A fixed author and date, so that each commit id is the same at each capture. */
function gitEnvironment(home: string): Record<string, string> {
  return {
    PATH: process.env.PATH ?? "/usr/bin:/bin",
    HOME: home,
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "Sample Author",
    GIT_AUTHOR_EMAIL: "author@example.com",
    GIT_AUTHOR_DATE: "2026-01-01T00:00:00Z",
    GIT_COMMITTER_NAME: "Sample Author",
    GIT_COMMITTER_EMAIL: "author@example.com",
    GIT_COMMITTER_DATE: "2026-01-01T00:00:00Z",
    GIT_EDITOR: "true",
  };
}

type Git = (args: readonly string[], options?: { readonly mayFail?: boolean }) => string;

function gitIn(folder: string, home: string): Git {
  return (args, options) => {
    const run = Bun.spawnSync(["git", "-c", "commit.gpgsign=false", ...args], {
      cwd: folder,
      env: gitEnvironment(home),
    });
    if (run.exitCode !== 0 && options?.mayFail !== true) {
      throw new Error(`git ${args.join(" ")} failed in ${folder}: ${run.stderr.toString()}`);
    }
    return run.stdout.toString().trim();
  };
}

function commit(git: Git, folder: string, content: string, message: string): void {
  writeFileSync(path.join(folder, "a.txt"), `${content}\n`);
  git(["add", "a.txt"]);
  git(["commit", "-q", "-m", message]);
}

/** One commit on a new branch and one on `main` that change the same line. */
function divergedBranch(git: Git, folder: string, branch: string): void {
  git(["checkout", "-q", "-b", branch]);
  commit(git, folder, branch, `change on ${branch}`);
  git(["checkout", "-q", "main"]);
  commit(git, folder, "main", "change on main");
}

/**
 * Makes the throwaway git repo of a case and puts its working tree into the state of the case.
 * It returns the working folder of the session.
 */
function makeRepo(
  work: string,
  home: string,
  setup: NonNullable<GoldenCase["git"]>,
  directory: string,
): string {
  // A linked worktree is a second folder: the main working tree then has the project's name.
  const mainTree = path.join(work, setup.state === "worktree" ? PROJECT : directory);
  mkdirSync(mainTree, { recursive: true });
  const git = gitIn(mainTree, home);
  git(["init", "-q", "-b", "main"]);
  for (const [index, content] of ["one", "two", "three", "four"].entries()) {
    commit(git, mainTree, content, `commit ${index + 1}`);
  }
  const remote =
    setup.host === "github"
      ? `git@github.com:${OWNER}/${PROJECT}.git`
      : `https://git.example.com/${OWNER}/${PROJECT}.git`;
  git(["remote", "add", "origin", remote]);
  const branch = setup.branch ?? "feature/pills";
  switch (setup.state) {
    case "main": {
      break;
    }
    case "branch": {
      git(["checkout", "-q", "-b", branch]);
      break;
    }
    case "worktree": {
      const folder = path.join(work, directory);
      git(["worktree", "add", "-q", "-b", branch, folder]);
      return folder;
    }
    case "detached": {
      git(["checkout", "-q", "--detach", "HEAD~1"]);
      break;
    }
    case "merge": {
      divergedBranch(git, mainTree, "other");
      git(["merge", "-q", "other"], { mayFail: true });
      break;
    }
    case "rebase": {
      divergedBranch(git, mainTree, branch);
      git(["checkout", "-q", branch]);
      git(["rebase", "main"], { mayFail: true });
      break;
    }
    case "cherryPick": {
      divergedBranch(git, mainTree, "other");
      git(["cherry-pick", "other"], { mayFail: true });
      break;
    }
    case "revert": {
      git(["revert", "--no-edit", "HEAD~1"], { mayFail: true });
      break;
    }
    case "bisect": {
      git(["bisect", "start", "HEAD", "HEAD~3"]);
      break;
    }
    default: {
      throw new Error(`unknown git state ${String(setup.state)}`);
    }
  }
  return mainTree;
}

function firstLine(file: string): string | undefined {
  return existsSync(file) ? readFileSync(file, "utf-8").split("\n")[0]?.trim() : undefined;
}

/** The git facts of the working folder, read with git, as the mod reads them with the API. */
function gitFacts(folder: string, home: string): GitFacts {
  const git = gitIn(folder, home);
  const [gitDir = "", commonDir = ""] = git([
    "rev-parse",
    "--path-format=absolute",
    "--git-dir",
    "--git-common-dir",
  ]).split("\n");
  const branch = git(["branch", "--show-current"]);
  // The main working tree is the folder of the common git dir (`<main>/.git`).
  const mainFolder = path.basename(path.dirname(commonDir));
  const savedHead =
    firstLine(path.join(gitDir, "rebase-merge/head-name")) ??
    firstLine(path.join(gitDir, "rebase-apply/head-name")) ??
    firstLine(path.join(gitDir, "BISECT_START"));
  return {
    branch: branch === "" ? null : branch,
    revision: git(["rev-parse", "HEAD"]),
    markers: MARKERS.filter((marker) => existsSync(path.join(gitDir, marker))),
    ...(savedHead === undefined ? {} : { savedHead }),
    worktree: gitDir !== commonDir,
    mainFolder,
    remote: git(["remote", "get-url", "origin"]),
  };
}

const seconds = (ms: number): number => Math.floor(ms / 1000);

/** A limit of the statusline JSON or of the account file: the reset time in epoch seconds. */
function limitJson(limit: CaseLimit, now: number): Record<string, number> {
  return {
    used_percentage: limit.percent,
    ...(limit.resetMinutes === undefined
      ? {}
      : { resets_at: seconds(now + offsetMs(limit.resetMinutes)) }),
  };
}

/** The `statusline-credits.json` that the script's account job writes. */
function accountJson(account: CaseAccount, now: number): Record<string, unknown> {
  const { credits } = account;
  return {
    at: now - offsetMs(account.ageMinutes),
    usage_at: now - offsetMs(account.usageAgeMinutes ?? account.ageMinutes),
    ...(credits === undefined
      ? {}
      : {
          used_usd: credits.usedUsd,
          total_usd: credits.usedUsd + credits.leftUsd,
          ...(credits.monthlyLimitUsd === undefined
            ? {}
            : { monthly_limit_usd: credits.monthlyLimitUsd }),
          ...(credits.autoReloadUsd === undefined
            ? {}
            : { auto_reload_usd: credits.autoReloadUsd }),
        }),
    ...(account.fiveHour === undefined ? {} : { five_hour: limitJson(account.fiveHour, now) }),
    ...(account.sevenDay === undefined ? {} : { seven_day: limitJson(account.sevenDay, now) }),
    ...(account.models === undefined
      ? {}
      : {
          models: account.models.map((limit) => ({ name: limit.name, ...limitJson(limit, now) })),
        }),
  };
}

/** The statusline JSON that Claude Code gives the script on stdin. */
function stdinJson(entry: GoldenCase, cwd: string, now: number): Record<string, unknown> {
  const { context, rateLimits, git } = entry;
  const pullRequest = git?.pullRequest;
  return {
    cwd,
    workspace: {
      current_dir: cwd,
      ...(pullRequest === undefined
        ? {}
        : { repo: { host: "github.com", owner: OWNER, name: PROJECT } }),
    },
    session_id: "sample-session",
    model: { display_name: entry.model.name },
    ...(entry.model.effort === undefined ? {} : { effort: { level: entry.model.effort } }),
    context_window: {
      total_input_tokens: context.tokens,
      ...(context.window > 0
        ? {
            context_window_size: context.window,
            used_percentage: (context.tokens / context.window) * 100,
          }
        : {}),
    },
    ...(rateLimits === undefined
      ? {}
      : {
          rate_limits: {
            ...(rateLimits.fiveHour === undefined
              ? {}
              : { five_hour: limitJson(rateLimits.fiveHour, now) }),
            ...(rateLimits.sevenDay === undefined
              ? {}
              : { seven_day: limitJson(rateLimits.sevenDay, now) }),
            ...(rateLimits.spend === undefined
              ? {}
              : { spend_limit: limitJson(rateLimits.spend, now) }),
          },
        }),
    ...(entry.vimMode === undefined ? {} : { vim: { mode: entry.vimMode } }),
    fast_mode: entry.model.fast === true,
  };
}

/** Writes the fixture files of the throwaway `HOME`. */
function writeHome(home: string, entry: GoldenCase, now: number): void {
  mkdirSync(path.join(home, ".claude"), { recursive: true });
  const config =
    entry.extraUsageOffReason === undefined
      ? {}
      : { cachedExtraUsageDisabledReason: entry.extraUsageOffReason };
  writeFileSync(path.join(home, ".claude.json"), JSON.stringify(config));
  if (entry.account !== undefined) {
    writeFileSync(
      path.join(home, ".claude/statusline-credits.json"),
      JSON.stringify(accountJson(entry.account, now)),
    );
  }
  const pullRequest = entry.git?.pullRequest;
  if (pullRequest !== undefined) {
    const url = `https://github.com/${OWNER}/${PROJECT}/pull/${pullRequest.number}`;
    const review = pullRequest.review === undefined ? null : { state: pullRequest.review };
    writeFileSync(
      path.join(home, ".claude/gh-pr-status-cache.json"),
      JSON.stringify({ [url]: { number: pullRequest.number, state: "OPEN", review } }),
    );
  }
}

type Style = { fg?: string; bg?: string; dim?: true };

const ESC = "\u001B";
const SGR_START = `${ESC}[`;

const hex = (parts: readonly string[]): string =>
  `#${parts.map((part) => Number(part).toString(16).padStart(2, "0")).join("")}`;

/** The style after one SGR sequence: reset, dim, and 24-bit colors are the only codes the script writes. */
function applySgr(style: Style, params: string): Style {
  const codes = params === "" ? ["0"] : params.split(";");
  let next: Style = { ...style };
  for (let at = 0; at < codes.length; at += 1) {
    const code = codes[at];
    if (code === "0") {
      next = {};
    } else if (code === "2") {
      next.dim = true;
    } else if ((code === "38" || code === "48") && codes[at + 1] === "2") {
      const color = hex(codes.slice(at + 2, at + 5));
      if (code === "38") {
        next.fg = color;
      } else {
        next.bg = color;
      }
      at += 4;
    } else {
      throw new Error(`unknown SGR code ${code} in "${params}"`);
    }
  }
  return next;
}

/**
 * The cells of one row of output: one cell for each code point, with the colors of the SGR
 * sequences before it. An icon of the script becomes its name (R13.3).
 */
export function rowCells(line: string): GoldenCell[] {
  const cells: GoldenCell[] = [];
  let style: Style = {};
  for (let at = 0; at < line.length;) {
    if (line.startsWith(SGR_START, at)) {
      const end = line.indexOf("m", at);
      const params = line.slice(at + SGR_START.length, end);
      if (end === -1 || !/^[0-9;]*$/u.test(params)) {
        throw new Error(`unknown escape sequence in "${line}"`);
      }
      style = applySgr(style, params);
      at = end + 1;
      continue;
    }
    const code = line.codePointAt(at) ?? 0;
    const char = String.fromCodePoint(code);
    at += char.length;
    if (char === ESC) {
      throw new Error(`unknown escape sequence in "${line}"`);
    }
    const icon = SCRIPT_ICONS.get(code);
    cells.push(icon === undefined ? { char, ...style } : { char: "", icon, ...style });
  }
  return cells;
}

function capture(entry: GoldenCase, root: string, scriptSha256: string): GoldenFile {
  const folder = path.join(root, entry.id);
  const home = path.join(folder, "home");
  const work = path.join(folder, "work");
  mkdirSync(work, { recursive: true });
  let cwd = path.join(work, entry.directory);
  let git: GitFacts | undefined;
  if (entry.git === undefined) {
    mkdirSync(cwd, { recursive: true });
  } else {
    cwd = makeRepo(work, home, entry.git, entry.directory);
    git = gitFacts(cwd, home);
    // An operation that must stop on its conflict: check that it left its marker.
    const marker = STATE_MARKERS[entry.git.state];
    if (marker !== undefined && !git.markers.includes(marker)) {
      throw new Error(`the ${entry.git.state} of ${entry.id} left no ${marker}`);
    }
  }
  const now = Date.now();
  writeHome(home, entry, now);
  const run = Bun.spawnSync([process.execPath, SCRIPT], {
    cwd: folder,
    env: {
      PATH: process.env.PATH ?? "/usr/bin:/bin",
      HOME: home,
      TMPDIR: folder,
      GIT_CONFIG_NOSYSTEM: "1",
      STATUSLINE_COLUMNS: String(entry.columns),
    },
    stdin: Buffer.from(JSON.stringify(stdinJson(entry, cwd, now))),
  });
  if (run.exitCode !== 0) {
    throw new Error(`the script failed for ${entry.id}: ${run.stderr.toString()}`);
  }
  const rows = run.stdout
    .toString()
    .split("\n")
    .map((line) => encodeRow(rowCells(line)));
  return {
    id: entry.id,
    columns: entry.columns,
    scriptSha256,
    ...(git === undefined ? {} : { git }),
    rows,
  };
}

function main(): void {
  if (!existsSync(SCRIPT)) {
    console.error(
      `statusline:golden: ${SCRIPT} does not exist. The capture runs on Peter's machine only.`,
    );
    process.exit(1);
  }
  const wanted = process.argv.slice(2);
  const unknown = wanted.filter((id) => !goldenCases.some((entry) => entry.id === id));
  if (unknown.length > 0) {
    console.error(`statusline:golden: no case ${unknown.join(", ")}`);
    process.exit(1);
  }
  const scriptSha256 = createHash("sha256").update(readFileSync(SCRIPT)).digest("hex");
  const root = mkdtempSync(path.join(tmpdir(), "statusline-golden-"));
  try {
    mkdirSync(GOLDEN_DIR, { recursive: true });
    const written: string[] = [];
    for (const entry of goldenCases) {
      if (wanted.length > 0 && !wanted.includes(entry.id)) {
        continue;
      }
      const file = path.join(GOLDEN_DIR, `${entry.id}.json`);
      writeFileSync(file, goldenText(capture(entry, root, scriptSha256)));
      written.push(file);
    }
    // The golden files are in the formatted folders: write them as the formatter wants them.
    const format = Bun.spawnSync([path.join(REPO_ROOT, "node_modules/.bin/oxfmt"), ...written], {
      cwd: REPO_ROOT,
    });
    if (format.exitCode !== 0) {
      throw new Error(`oxfmt failed: ${format.stderr.toString()}`);
    }
    console.log(
      `statusline:golden: wrote ${written.length} golden files to ${path.relative(REPO_ROOT, GOLDEN_DIR)}`,
    );
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  main();
}
