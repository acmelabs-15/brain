import { describe, expect, test } from "bun:test";

import { repoAtom } from "../atoms";
import { newDrawState } from "../draw";
import { gitWatchPaths, readGit, readRepo } from "../git";
import type { GitCalls, GitWorkingCopy } from "../git";
import { ON, ROOT as SESSION_ROOT, standIn, working as sessionCopy } from "./draw-stand-in";

// SPEC-010 R2 and R2.1, RES-272 rows 2 and 3: `$.vcs.detect` gives the branch, a linked worktree
// and a detached HEAD; `$.fs.exists` of the markers in the git dir gives an unfinished operation;
// the first line of `head-name` or `BISECT_START` gives the branch that git saved.

const ROOT = "/work/brain";

function copy(change: Partial<GitWorkingCopy> = {}): GitWorkingCopy {
  return {
    vcs: "git",
    root: ROOT,
    mainRoot: ROOT,
    revision: "0123456789abcdef0123456789abcdef01234567",
    branch: "feat/statusline-mod",
    defaultBranch: "main",
    remote: "git@github.com:example/brain.git",
    ...change,
  };
}

/** A stand-in for the git calls: a working copy and a set of files and folders with their text. */
function calls(
  working: GitWorkingCopy | null,
  files: Record<string, string> = {},
  folders: readonly string[] = [`${ROOT}/.git`],
): GitCalls & { readonly asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    detect: (path) => {
      asked.push(`detect ${path}`);
      return Promise.resolve(working);
    },
    kind: (path) => {
      if (folders.includes(path)) {
        return Promise.resolve("dir");
      }
      return Promise.resolve(path in files ? "file" : undefined);
    },
    exists: (path) => Promise.resolve(folders.includes(path) || path in files),
    read: (path) => {
      const text = files[path];
      return text === undefined
        ? Promise.reject(new Error(`no file ${path}`))
        : Promise.resolve(text);
    },
  };
}

describe("the git reads of the repo pill (R2.1)", () => {
  test("outside a working copy there is no repo", async () => {
    expect(await readRepo(calls(null), "/tmp")).toBeUndefined();
  });

  test("a working copy of another system gives no repo: the markers are git's", async () => {
    expect(await readRepo(calls(copy({ vcs: "acme" })), ROOT)).toBeUndefined();
  });

  test("a main working tree on a branch: the facts of the copy, and no marker", async () => {
    const stand = calls(copy());
    expect(await readRepo(stand, `${ROOT}/src`)).toEqual({
      root: ROOT,
      mainRoot: ROOT,
      branch: "feat/statusline-mod",
      revision: "0123456789abcdef0123456789abcdef01234567",
      defaultBranch: "main",
      remote: "git@github.com:example/brain.git",
      markers: [],
    });
    expect(stand.asked).toEqual([`detect ${ROOT}/src`]);
  });

  test("a merge in the main working tree: the marker in .git", async () => {
    const stand = calls(copy(), { [`${ROOT}/.git/MERGE_HEAD`]: "abc\n" });
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual(["MERGE_HEAD"]);
  });

  test("a linked worktree: the markers are in the git dir that its .git file names", async () => {
    const tree = "/work/brain-wt";
    const gitDir = `${ROOT}/.git/worktrees/brain-wt`;
    const stand = calls(
      copy({ root: tree, branch: null }),
      {
        [`${tree}/.git`]: `gitdir: ${gitDir}\n`,
        [`${gitDir}/rebase-merge/head-name`]: "refs/heads/feat/x\n",
      },
      [`${ROOT}/.git`, `${gitDir}/rebase-merge`],
    );
    const repo = await readRepo(stand, tree);
    expect(repo?.markers).toEqual(["rebase-merge"]);
    expect(repo?.savedHead).toBe("refs/heads/feat/x");
    expect(repo?.mainRoot).toBe(ROOT);
  });

  test("a git dir path relative to the working tree is read from the working tree", async () => {
    const tree = "/work/brain-wt";
    const stand = calls(copy({ root: tree }), {
      [`${tree}/.git`]: "gitdir: ../brain/.git/worktrees/brain-wt\n",
      [`${tree}/../brain/.git/worktrees/brain-wt/CHERRY_PICK_HEAD`]: "abc\n",
    });
    const repo = await readRepo(stand, tree);
    expect(repo?.markers).toEqual(["CHERRY_PICK_HEAD"]);
  });

  test("a rebase of the older kind: the branch saved in rebase-apply/head-name", async () => {
    const stand = calls(
      copy({ branch: null }),
      {
        [`${ROOT}/.git/rebase-apply/head-name`]: "refs/heads/fix\n",
      },
      [`${ROOT}/.git`, `${ROOT}/.git/rebase-apply`],
    );
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual(["rebase-apply"]);
    expect(repo?.savedHead).toBe("refs/heads/fix");
  });

  test("a bisect: the branch saved in BISECT_START", async () => {
    const stand = calls(copy({ branch: null }), {
      [`${ROOT}/.git/BISECT_LOG`]: "# bad\n",
      [`${ROOT}/.git/BISECT_START`]: "main\n",
    });
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual(["BISECT_LOG"]);
    expect(repo?.savedHead).toBe("main");
  });

  test("a failed read of the saved branch leaves it out, and the markers stay", async () => {
    const stand = calls(copy({ branch: null }), {}, [`${ROOT}/.git`, `${ROOT}/.git/rebase-merge`]);
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual(["rebase-merge"]);
    expect(repo?.savedHead).toBeUndefined();
  });

  test("a saved-branch file that is a pipe is not read, so the draw cannot wait on it", async () => {
    const pipe = `${ROOT}/.git/BISECT_START`;
    const read: string[] = [];
    const stand: GitCalls = {
      ...calls(copy({ branch: null }), { [`${ROOT}/.git/BISECT_LOG`]: "# bad\n" }),
      kind: (path) => {
        if (path === pipe) {
          return Promise.resolve("other");
        }
        return Promise.resolve(path.endsWith(".git") ? "dir" : "file");
      },
      read: (path) => {
        read.push(path);
        return Promise.withResolvers<string>().promise;
      },
    };
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual(["BISECT_LOG"]);
    expect(repo?.savedHead).toBeUndefined();
    expect(read).toEqual([]);
  });

  test("a .git entry that is a pipe gives no git dir and is not read", async () => {
    const read: string[] = [];
    const stand: GitCalls = {
      ...calls(copy()),
      kind: () => Promise.resolve("other"),
      read: (path) => {
        read.push(path);
        return Promise.withResolvers<string>().promise;
      },
    };
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual([]);
    expect(read).toEqual([]);
  });

  test("a failed detect gives no repo, and no error", async () => {
    const stand: GitCalls = {
      ...calls(copy()),
      detect: () => Promise.reject(new Error("no vcs")),
    };
    expect(await readRepo(stand, ROOT)).toBeUndefined();
  });

  test("a git dir that the mod cannot find gives no markers", async () => {
    const stand = calls(copy(), {}, []);
    const repo = await readRepo(stand, ROOT);
    expect(repo?.markers).toEqual([]);
  });
});

describe("the paths that the mod watches (R2.1)", () => {
  test("HEAD and each marker in the git dir of the main working tree", async () => {
    expect(await gitWatchPaths(calls(copy()), `${ROOT}/src`)).toEqual([
      `${ROOT}/.git/HEAD`,
      `${ROOT}/.git/rebase-merge`,
      `${ROOT}/.git/rebase-apply`,
      `${ROOT}/.git/MERGE_HEAD`,
      `${ROOT}/.git/CHERRY_PICK_HEAD`,
      `${ROOT}/.git/REVERT_HEAD`,
      `${ROOT}/.git/BISECT_LOG`,
    ]);
  });

  test("in a linked worktree, the paths are in the git dir that its .git file names", async () => {
    const tree = "/work/brain-wt";
    const gitDir = `${ROOT}/.git/worktrees/brain-wt`;
    const stand = calls(copy({ root: tree }), { [`${tree}/.git`]: `gitdir: ${gitDir}\n` });
    const paths = await gitWatchPaths(stand, tree);
    expect(paths[0]).toBe(`${gitDir}/HEAD`);
    expect(paths).toHaveLength(7);
  });

  test("outside a git working copy there is nothing to watch", async () => {
    expect(await gitWatchPaths(calls(null), "/tmp")).toEqual([]);
  });
});

// SPEC-010 R16.10: the git read writes the state value `statuslineRepo`, at seam 2. The stand-in
// for the mods API has the state values, with the rules of Claude Code (R16.13). A test starts
// the read as a hook of `api.ts` and the timer do.
describe("the git read (R16.10)", () => {
  test("writes the git facts of the directory of the session as the state value statuslineRepo", async () => {
    const stand = standIn();

    await readGit(newDrawState(), stand, ON);

    expect(stand.asked).toContain(`vcs.detect ${SESSION_ROOT}`);
    expect(await stand.host.state.get(repoAtom.ref)).toEqual({
      value: {
        root: SESSION_ROOT,
        mainRoot: SESSION_ROOT,
        branch: "feat/statusline-mod",
        revision: "0123456789abcdef0123456789abcdef01234567",
        defaultBranch: "main",
        remote: "git@github.com:example/brain.git",
        markers: [],
      },
      version: 1,
    });
  });

  test("outside a git working copy the value is null", async () => {
    const stand = standIn({ detect: () => Promise.resolve(null) });

    await readGit(newDrawState(), stand, ON);

    expect(await stand.host.state.get(repoAtom.ref)).toEqual({ value: null, version: 1 });
  });

  test("a read with the same facts makes no write", async () => {
    const stand = standIn();
    const memory = newDrawState();

    await readGit(memory, stand, ON);
    await readGit(memory, stand, ON);

    expect(stand.asked.filter((name) => name.startsWith("vcs.detect"))).toHaveLength(2);
    expect(stand.asked.filter((name) => name === "state.set statuslineRepo")).toHaveLength(1);
    expect(await stand.host.state.get(repoAtom.ref)).toMatchObject({ version: 1 });
  });

  test("a classic.FileChanged in a copy of the mod that got no classic.SessionStart starts one read; two events while it runs start one more read, not two", async () => {
    const firstAnswer = Promise.withResolvers<GitWorkingCopy>();
    let reads = 0;
    const stand = standIn({
      detect: () => {
        reads += 1;
        return reads === 1
          ? firstAnswer.promise
          : Promise.resolve({ ...sessionCopy, branch: "fix/new-branch" });
      },
    });
    // A new copy of the mod, as after a reload: nothing but its new memory.
    const memory = newDrawState();

    const running = readGit(memory, stand, ON);
    void readGit(memory, stand, ON);
    void readGit(memory, stand, ON);
    firstAnswer.resolve(sessionCopy);
    await running;

    expect(reads).toBe(2);
    expect(await stand.host.state.get(repoAtom.ref)).toMatchObject({
      value: { branch: "fix/new-branch" },
      version: 2,
    });
  });
});
