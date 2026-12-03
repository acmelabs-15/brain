// The git reads of the repo pill (SPEC-010 R2, R2.1, RES-272 rows 2 and 3): `$.vcs.detect` gives
// the branch, a linked worktree and a detached HEAD; `$.fs.exists` of the markers in the git dir
// gives an unfinished operation; the first line of `head-name` or `BISECT_START` gives the branch
// that git saved. No git process runs. `api.ts` gives the calls; a test gives a stand-in.
// The git read (R16.10) runs these reads beside the draws and writes the state value
// `statuslineRepo`: a draw reads that value and makes no call for git.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { writeState } from "./atoms";
import type { RepoValue, StateRead, StateWriter } from "./atoms";
import { newOneRead, startOneRead } from "./kept-read";
import type { OneRead } from "./kept-read";
import type { GitMarker, RepoInput } from "./pills-left";
import { pullRequestKey, readRepoPullRequest } from "./pull-request";
import type { PullRequestReadCalls } from "./pull-request";
import { isStatuslineOn } from "./values";
import type { OptionValues } from "./values";

/** A working copy as `$.vcs.detect` gives it (`VcsWorkingCopy`). */
export type GitWorkingCopy = {
  readonly vcs: string;
  readonly root: string;
  readonly mainRoot: string | null;
  readonly revision: string | null;
  readonly branch: string | null;
  readonly defaultBranch: string | null;
  /** The URL of `origin`: the same value as `remote` of `$.session.repo()`. */
  readonly remote: string | null;
};

/** The mods API calls of the git reads. */
export type GitCalls = {
  /** `$.vcs.detect({ path })`. */
  readonly detect: (path: string) => Promise<GitWorkingCopy | null>;
  /** `kind` of `$.fs.stat(path)`: `undefined`, or a rejection, when the path does not exist. */
  readonly kind: (path: string) => Promise<"file" | "dir" | "other" | undefined>;
  /** `$.fs.exists(path)`. */
  readonly exists: (path: string) => Promise<boolean>;
  /**
   * The start of a small file: `$.fs.read(path, { length })`. The working tree is not trusted, so
   * the read takes a few hundred bytes at most, and only of a regular file.
   */
  readonly read: (path: string) => Promise<string>;
};

// The markers in the order of `RepoInput.markers` (RES-272 row 3d).
const MARKERS: readonly GitMarker[] = [
  "rebase-merge",
  "rebase-apply",
  "MERGE_HEAD",
  "CHERRY_PICK_HEAD",
  "REVERT_HEAD",
  "BISECT_LOG",
];

// The file that holds the saved branch while a marker exists.
const SAVED_HEAD: Partial<Record<GitMarker, string>> = {
  "rebase-merge": "rebase-merge/head-name",
  "rebase-apply": "rebase-apply/head-name",
  BISECT_LOG: "BISECT_START",
};

async function kindOf(calls: GitCalls, path: string): Promise<string | undefined> {
  try {
    return await calls.kind(path);
  } catch {
    return undefined;
  }
}

/**
 * The first line of a regular file, or `undefined`. A pipe, a device or a folder is not read, so a
 * planted `.git` entry cannot stop the draw (the working tree is not trusted).
 */
async function firstLineOf(calls: GitCalls, path: string): Promise<string | undefined> {
  if ((await kindOf(calls, path)) !== "file") {
    return undefined;
  }
  try {
    const text = await calls.read(path);
    const line = text.split("\n")[0]?.trim();
    return line === undefined || line === "" ? undefined : line;
  } catch {
    return undefined;
  }
}

/**
 * The git dir of a working tree: its `.git` folder, or in a linked worktree the folder that its
 * `.git` file names. `undefined` when the mod cannot find it.
 */
async function gitDirOf(calls: GitCalls, root: string): Promise<string | undefined> {
  const dotGit = `${root}/.git`;
  if ((await kindOf(calls, dotGit)) === "dir") {
    return dotGit;
  }
  const named = /^gitdir: (?<path>.+)$/u.exec((await firstLineOf(calls, dotGit)) ?? "")?.groups
    ?.path;
  if (named === undefined) {
    return undefined;
  }
  return named.startsWith("/") ? named : `${root}/${named}`;
}

async function markersIn(calls: GitCalls, gitDir: string | undefined): Promise<GitMarker[]> {
  if (gitDir === undefined) {
    return [];
  }
  const found = await Promise.all(
    MARKERS.map(async (marker) => {
      try {
        return await calls.exists(`${gitDir}/${marker}`);
      } catch {
        return false;
      }
    }),
  );
  return MARKERS.filter((_, index) => found[index] === true);
}

/** The first line of the file that holds the saved branch of the first marker that has one. */
async function savedHeadOf(
  calls: GitCalls,
  gitDir: string | undefined,
  markers: readonly GitMarker[],
): Promise<string | undefined> {
  const file = markers.map((marker) => SAVED_HEAD[marker]).find((name) => name !== undefined);
  if (gitDir === undefined || file === undefined) {
    return undefined;
  }
  return await firstLineOf(calls, `${gitDir}/${file}`);
}

/** The git working copy of a directory, or `undefined` outside one and when the detect fails. */
async function gitWorkingCopy(
  calls: GitCalls,
  directory: string,
): Promise<GitWorkingCopy | undefined> {
  try {
    const working = await calls.detect(directory);
    return working?.vcs === "git" ? working : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The files that change when the state of the working tree changes: `HEAD` for a checkout and
 * each marker (RES-272 rows 3a and 3d). The mod names them in `watchPaths` at the start of the
 * session, so `classic.FileChanged` tells it of a change in about 1.5 s (R2.1). Outside a git
 * working copy there are none. It never rejects.
 */
export async function gitWatchPaths(calls: GitCalls, directory: string): Promise<string[]> {
  const working = await gitWorkingCopy(calls, directory);
  const gitDir = working === undefined ? undefined : await gitDirOf(calls, working.root);
  return gitDir === undefined ? [] : ["HEAD", ...MARKERS].map((name) => `${gitDir}/${name}`);
}

/**
 * The git facts of a directory for the repo pill, or `undefined` outside a git working copy and
 * when `$.vcs.detect` fails. It never rejects: a failed read leaves its fact out.
 */
export async function readRepo(calls: GitCalls, directory: string): Promise<RepoInput | undefined> {
  const working = await gitWorkingCopy(calls, directory);
  if (working === undefined) {
    return undefined;
  }
  const gitDir = await gitDirOf(calls, working.root);
  const markers = await markersIn(calls, gitDir);
  const savedHead = await savedHeadOf(calls, gitDir, markers);
  return {
    root: working.root,
    mainRoot: working.mainRoot,
    branch: working.branch,
    revision: working.revision,
    defaultBranch: working.defaultBranch,
    remote: working.remote,
    markers,
    ...(savedHead === undefined ? {} : { savedHead }),
  };
}

/**
 * The mods API calls of the git read, each as `api.ts` spells it, with the calls of the writer
 * and of the pull request read, which the git read starts at a new branch.
 */
export type GitReadCalls = GitCalls &
  PullRequestReadCalls & {
    /** `$.session.cwd()`: the directory of the session. */
    readonly cwd: () => Promise<string>;
  };

/** What the two reads of the state value `statuslineRepo` keep between two reads. */
export type RepoReadMemory = {
  /** The git read: one at a time. */
  readonly git: OneRead;
  /** The pull request read: one at a time, so one git process at a time. */
  readonly pullRequest: OneRead;
};

/** What a read of the state value `statuslineRepo` uses of the memory of one copy of the mod. */
export type RepoMemory = { readonly writer: StateWriter; readonly repo: RepoReadMemory };

export function newRepoReadMemory(): RepoReadMemory {
  return { git: newOneRead(), pullRequest: newOneRead() };
}

/**
 * The value that a git read writes: its facts, or `null` outside a git working copy. The pull
 * request read owns the pull request number, so the number of the value before stays while it
 * belongs to the same working tree, branch and remote (`pullRequestKey`).
 */
function repoValueOf(
  facts: RepoInput | undefined,
  before: RepoValue | undefined,
  options: OptionValues,
): RepoValue {
  if (facts === undefined) {
    return null;
  }
  const key = pullRequestKey(facts, options);
  const isKept = key !== undefined && key === pullRequestKey(before, options);
  return isKept && before?.pullRequest !== undefined
    ? { ...facts, pullRequest: before.pullRequest }
    : facts;
}

/**
 * One git read and the write of its value: the git facts of the directory of the session, or
 * `null` outside a git working copy. The value is made from the writer's copy and written with
 * no step between, so a write of the pull request read is never lost (R16.2). A value for a new
 * working tree, branch or remote starts the pull request read (R7.3); the first value of a copy
 * of the mod does not, because `session.start` starts that read itself. It never rejects: an
 * error goes to the debug log, and the value stays.
 */
async function readAndWriteGit(
  memory: RepoMemory,
  calls: GitReadCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const directory = await calls.cwd();
    const facts = directory === "" ? undefined : await readRepo(calls, directory);
    const before = memory.writer.copy.statuslineRepo;
    const value = repoValueOf(facts, before, options);
    const key = pullRequestKey(value, options);
    await writeState(memory.writer, calls, "statuslineRepo", value);
    if (before !== undefined && key !== undefined && key !== pullRequestKey(before, options)) {
      // The read never rejects, and the git read does not wait for it.
      void readRepoPullRequest(memory, calls, options);
    }
  } catch (error) {
    calls.log(`statusline read of statuslineRepo: ${String(error)}`);
  }
}

/**
 * The git read, which writes the state value `statuslineRepo` (R16.10): one read, and one write
 * when the value changed (R16.4). The write draws each site that read the value. A hook starts
 * it and does not wait for it. One read runs at a time (`startOneRead`). It never rejects.
 */
export function readGit(
  memory: RepoMemory,
  calls: GitReadCalls,
  options: OptionValues,
): Promise<void> {
  return startOneRead(memory.repo.git, () => readAndWriteGit(memory, calls, options));
}

/** The read of the state value `statuslineRepo`, as `api.ts` spells it. */
export type RepoGetCalls = {
  readonly getState: {
    /**
     * `$.state.get` of the value: absent at version 0 while it is not written. In a draw the call
     * subscribes the site of the draw.
     */
    readonly statuslineRepo: () => Promise<StateRead<"statuslineRepo">>;
  };
};

/**
 * The start of the repo value in a copy of the mod (`session.start`, R16.5): the git read, and
 * then the pull request read (R7.3). A reload of the mod keeps the state value: the new copy
 * first takes it into its writer's copy, so each read then writes only what differs. A read that
 * wrote in that time has the newer value, and its copy stays. In a new session the value is
 * absent, and the git read writes it. It never rejects.
 */
export async function startRepo(
  memory: RepoMemory,
  calls: GitReadCalls & RepoGetCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const { value } = await calls.getState.statuslineRepo();
    if (memory.writer.copy.statuslineRepo === undefined) {
      memory.writer.copy.statuslineRepo = value;
    }
  } catch (error) {
    calls.log(`statusline state statuslineRepo: not read, ${String(error)}`);
  }
  await readGit(memory, calls, options);
  await readRepoPullRequest(memory, calls, options);
}

// The hooks of the classic file watch (R2.1, R16.10). Each function is what a hook of `api.ts`
// does with its event. With the option `statusline` off it makes no call.

/**
 * `classic.SessionStart`: the watch paths that the hook names, `HEAD` and the six marker files
 * of the directory of the session (`gitWatchPaths`), each time it runs. Claude Code keeps the
 * watch list through a reload of the mod and through `/clear` (RES-307).
 */
export async function sessionWatchPaths(
  calls: GitCalls & Pick<GitReadCalls, "cwd">,
  options: OptionValues,
): Promise<string[]> {
  return isStatuslineOn(options) ? gitWatchPaths(calls, await calls.cwd()) : [];
}

/**
 * `classic.FileChanged`: one git read starts beside the draws, and the hook does not wait for
 * it. The read writes the state value only when the facts changed (agent's choice 71). The hook
 * has no flag, so it also acts in a copy of the mod that got no `classic.SessionStart`, as after
 * a reload. It compares no path: Claude Code can write the path in another form, and the mod
 * hears each event, also for a path that another plugin named.
 */
export function atFileChanged(
  memory: RepoMemory,
  calls: GitReadCalls,
  options: OptionValues,
): void {
  if (isStatuslineOn(options)) {
    // The read never rejects.
    void readGit(memory, calls, options);
  }
}
