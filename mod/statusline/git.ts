// The git reads of the repo pill (SPEC-010 R2, R2.1, RES-272 rows 2 and 3): `$.vcs.detect` gives
// the branch, a linked worktree and a detached HEAD; `$.fs.exists` of the markers in the git dir
// gives an unfinished operation; the first line of `head-name` or `BISECT_START` gives the branch
// that git saved. No git process runs. `api.ts` gives the calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { GitMarker, RepoInput } from "./pills-left";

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
