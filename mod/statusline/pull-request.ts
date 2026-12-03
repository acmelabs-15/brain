// The pull request number of the repo pill (SPEC-010 R7, DEC-127, RES-276): plain git, no `gh`.
// `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'` gives the refs of each pull
// request on GitHub. The number is the N whose `head` is the commit of the remote branch, and it
// shows only while N also has a `merge` ref (an open pull request). The pull request read runs
// beside the draws and writes the number into the state value `statuslineRepo` (R16.2), which
// the git read of `git.ts` writes too. The end of a read also writes the answer into the store
// (R16.6, `store.ts`), for each session of the working tree. `api.ts` gives `$.process.run`, the
// clock and the store calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { writeState } from "./atoms";
import type { RepoValue, StateWriter, WriterCalls } from "./atoms";
import { startOneRead } from "./kept-read";
import type { OneRead } from "./kept-read";
import { isGitHubRemote } from "./pills-left";
import type { RepoInput } from "./pills-left";
import { readPullRequestEntry, writePullRequestEntry } from "./store";
import type { PullRequestEntry, StoreCalls } from "./store";
import { pickValue } from "./values";
import type { OptionValues } from "./values";
import { isGateClosed } from "./version-gate";

/** `$.process.run(argv, init)`, with the fields of its answer that the read uses. */
export type PullRequestRun = (
  argv: readonly string[],
  init: {
    readonly cwd: string;
    readonly env: Readonly<Record<string, string>>;
    /** Empty: git gets no input, so nothing waits for a key. */
    readonly stdin: string;
    readonly timeoutMs: number;
  },
) => Promise<{ readonly exitCode: number; readonly stdout: string }>;

/** The mods API call of the pull request read. */
export type PullRequestCalls = { readonly run: PullRequestRun };

/** The working tree, the branch and the remote that a pull request number belongs to. */
export type PullRequestTarget = {
  readonly root: string;
  readonly branch: string;
  /** The URL of `origin`. */
  readonly remote: string;
};

/**
 * The mods API calls of the pull request read, with the calls of the writer and of the store
 * (R16.6).
 */
export type PullRequestReadCalls = PullRequestCalls &
  WriterCalls &
  StoreCalls & {
    /** `$.clock.now()`: the time in milliseconds since 1970. */
    readonly now: () => Promise<number>;
  };

/** What the pull request read keeps between two reads. */
export type PullRequestReadMemory = {
  /** The pull request read: one at a time, so one git process at a time. */
  readonly pullRequest: OneRead;
  /** `readAt` of the entry that the last read of this copy of the mod wrote into the store. */
  pullRequestReadAt?: number;
  /**
   * The last read of this copy of the mod failed: the working tree, the branch and the remote of
   * that read as one text (`pullRequestKey`), and the clock time of its end. Absent after a read
   * that gave an answer.
   */
  pullRequestFailed?: { readonly key: string; readonly at: number };
};

/** What the pull request read uses of the memory of one copy of the mod. */
export type PullRequestMemory = {
  readonly writer: StateWriter;
  readonly repo: PullRequestReadMemory;
};

// A read that takes longer stops: the network is slow or git waits for something.
const RUN_TIMEOUT_MS = 15_000;

// No read starts while the store entry of the working tree is younger (R7.3).
const ENTRY_YOUNG_MS = 5 * 60_000;

// The read asks the person nothing: no login or passphrase prompt on the terminal, and no login
// dialog. A saved login and an ssh agent still work; with neither, the read fails and shows no
// number (R7.4). `BatchMode` replaces a `core.sshCommand` of the person for this read only.
const RUN_ENV = {
  GIT_TERMINAL_PROMPT: "0",
  GIT_ASKPASS: "true",
  SSH_ASKPASS_REQUIRE: "never",
  GCM_INTERACTIVE: "never",
  GIT_SSH_COMMAND: "ssh -o BatchMode=yes",
} as const;

const COMMIT = /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/u;
const PULL_REF =
  /^(?<commit>[0-9a-f]{40}|[0-9a-f]{64})\trefs\/pull\/(?<number>[1-9]\d{0,9})\/(?<kind>head|merge)\r?$/u;

// A branch name that git allows and that names no revision form: no space or control character,
// none of `~ ^ : ? * [ \`, no `..` and no `@{`. The name comes from the git dir, which the mod
// does not trust; it goes to git as one argument, never through a shell.
const SAFE_BRANCH = /^(?!.*\.\.)(?!.*@\{)[^\s\p{Cc}~^:?*[\\]+$/u;

/**
 * The number of the open pull request whose `head` is `commit`, from the output of
 * `git ls-remote` (R7.2). With two of them, the highest number: the newest one. A line that is not
 * a ref of a pull request counts for nothing.
 */
export function openPullRequest(lsRemote: string, commit: string): number | undefined {
  const wanted = commit.trim().toLowerCase();
  const heads = new Set<number>();
  const merges = new Set<number>();
  // One pass over the text: the answer can be 4 MiB on a repo with many pull requests.
  for (const line of lsRemote.toLowerCase().split("\n")) {
    const groups = PULL_REF.exec(line)?.groups;
    if (groups?.commit === undefined || groups.number === undefined) {
      continue;
    }
    const number = Number(groups.number);
    if (groups.kind === "merge") {
      merges.add(number);
    } else if (groups.commit === wanted) {
      heads.add(number);
    }
  }
  const open = [...heads].filter((number) => merges.has(number));
  return open.length === 0 ? undefined : Math.max(...open);
}

/** The answer of one git command, or `undefined` when it cannot start or does not end in time. */
async function gitAnswer(
  calls: PullRequestCalls,
  root: string,
  args: readonly string[],
): Promise<{ readonly exitCode: number; readonly stdout: string } | undefined> {
  try {
    return await calls.run(["git", ...args], {
      cwd: root,
      env: RUN_ENV,
      stdin: "",
      timeoutMs: RUN_TIMEOUT_MS,
    });
  } catch {
    return undefined;
  }
}

/**
 * What one pull request read gives: the number of the open pull request; `undefined` when the
 * branch has none, which is also the answer for a branch that is not pushed; or `"failed"` when a
 * git command failed, so the read has no answer.
 */
export type PullRequestResult = number | undefined | "failed";

/**
 * One read of the pull request number (R7.1, R7.2): the commit of the remote branch, then the
 * refs of the pull requests. A branch that is not pushed runs no network read: exit 1 of
 * `rev-parse --verify --quiet` says so. It never rejects: a git command that fails in another way
 * gives `"failed"`.
 */
export async function readPullRequest(
  calls: PullRequestCalls,
  target: Pick<PullRequestTarget, "root" | "branch">,
): Promise<PullRequestResult> {
  const remoteBranch = await gitAnswer(calls, target.root, [
    "rev-parse",
    "--verify",
    "--quiet",
    `refs/remotes/origin/${target.branch}`,
  ]);
  if (remoteBranch?.exitCode === 1) {
    return undefined;
  }
  // The commit of the remote branch; empty when the command failed.
  const pushed = remoteBranch?.exitCode === 0 ? remoteBranch.stdout.trim().toLowerCase() : "";
  if (!COMMIT.test(pushed)) {
    return "failed";
  }
  const refs = await gitAnswer(calls, target.root, [
    "ls-remote",
    "origin",
    "refs/pull/*/head",
    "refs/pull/*/merge",
  ]);
  return refs?.exitCode === 0 ? openPullRequest(refs.stdout, pushed) : "failed";
}

/**
 * The working tree, the branch and the remote to read, or `undefined` when the number cannot
 * show: a switch is off, the host is not GitHub, or no branch is checked out (R7.4). With no git
 * facts there is none.
 */
function targetOf(
  repo: RepoValue | undefined,
  options: OptionValues,
): PullRequestTarget | undefined {
  if (repo === undefined || repo === null) {
    return undefined;
  }
  const on = (key: string): boolean => pickValue(options, key) === "on";
  const branch = repo.branch ?? "";
  const remote = repo.remote ?? "";
  if (!on("statuslinePullRequest") || !on("statuslineRepo") || !isGitHubRemote(remote)) {
    return undefined;
  }
  return repo.root !== "" && SAFE_BRANCH.test(branch)
    ? { root: repo.root, branch, remote }
    : undefined;
}

function keyOf(target: PullRequestTarget): string {
  return `${target.root}\n${target.branch}\n${target.remote}`;
}

/**
 * The working tree, the branch and the remote that a pull request number belongs to, as one
 * text. `undefined` when the number cannot show (`targetOf`).
 */
export function pullRequestKey(
  repo: RepoValue | undefined,
  options: OptionValues,
): string | undefined {
  const target = targetOf(repo, options);
  return target === undefined ? undefined : keyOf(target);
}

/** The git facts with this pull request number, or with none. The number is the last field. */
export function withPullRequest(repo: RepoInput, number: number | undefined): RepoInput {
  const { pullRequest: _before, ...facts } = repo;
  return number === undefined ? facts : { ...facts, pullRequest: number };
}

/**
 * The store entry of the working tree for this branch and remote (R16.6), or `undefined`: with
 * none, and when the store cannot be read. The read then runs as with no entry.
 */
async function storedEntry(
  calls: PullRequestReadCalls,
  target: PullRequestTarget,
): Promise<PullRequestEntry | undefined> {
  try {
    return await readPullRequestEntry(calls, target);
  } catch (error) {
    calls.log(`statusline store statuslinePullRequests: not read, ${String(error)}`);
    return undefined;
  }
}

/**
 * A store entry stops a read while it is younger than 5 minutes (R7.3). The entry that the last
 * read of this copy of the mod wrote stops none: the timer of the copy gives the period of that
 * read. An entry with a time after the clock time is not young: the clock went back.
 */
function stopsRead(entry: PullRequestEntry, memory: PullRequestMemory, now: number): boolean {
  const age = now - entry.readAt;
  const isOwn = entry.readAt === memory.repo.pullRequestReadAt;
  return !isOwn && age >= 0 && age < ENTRY_YOUNG_MS;
}

/**
 * A store entry is not newer than the last failed read of this copy of the mod for the same
 * working tree, branch and remote. Its number does not show: that read took the number away
 * (R7.4), and the entry is the answer of before it. An entry that another session wrote after
 * that read is newer, and it shows.
 */
function isBeforeFailedRead(
  entry: PullRequestEntry,
  memory: PullRequestMemory,
  key: string,
): boolean {
  const failed = memory.repo.pullRequestFailed;
  return failed?.key === key && entry.readAt <= failed.at;
}

/**
 * One pull request read and the write of its number (R7.1, R16.2). The read is for the git facts
 * that the writer's copy has when it starts. Where the number cannot show, no read runs.
 * - First the store entry of the working tree (R16.6): the number of an entry of the same branch
 *   and remote shows at once, and no git command runs while that entry is younger than 5 minutes
 *   (R7.3). So the sessions of a working tree share one read.
 * - Then the read. At its end it changes only the number, in the value that the copy has then: a
 *   git read that wrote in that time keeps its facts. A change of the working tree, the branch or
 *   the remote during the read drops the answer: it belongs to the old branch.
 * - A read that wrote its number also writes the entry of the working tree into the store. A
 *   failed read writes no entry (R16.6): the number goes in this session only (R7.4), and each
 *   other session of the working tree keeps the entry of the last answer. The next start in this
 *   session does not show that entry again (`isBeforeFailedRead`).
 *
 * It never rejects: an error goes to the debug log, and the value stays.
 */
async function readAndWritePullRequest(
  memory: PullRequestMemory,
  calls: PullRequestReadCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const { writer } = memory;
    const target = targetOf(writer.copy.statuslineRepo, options);
    if (target === undefined) {
      return;
    }
    const key = keyOf(target);
    /**
     * Writes the number into the value that the copy has now, with no step between. False when
     * the copy has no more the working tree, the branch and the remote of the start.
     */
    const writeNumber = async (number: number | undefined): Promise<boolean> => {
      const repo = writer.copy.statuslineRepo;
      if (repo === undefined || repo === null || pullRequestKey(repo, options) !== key) {
        return false;
      }
      await writeState(writer, calls, "statuslineRepo", withPullRequest(repo, number));
      return true;
    };
    const stored = await storedEntry(calls, target);
    if (stored !== undefined) {
      if (!isBeforeFailedRead(stored, memory, key)) {
        await writeNumber(stored.number ?? undefined);
      }
      if (stopsRead(stored, memory, await calls.now())) {
        return;
      }
    }
    const result = await readPullRequest(calls, target);
    const hasFailed = result === "failed";
    memory.repo.pullRequestFailed = hasFailed ? { key, at: await calls.now() } : undefined;
    const number = hasFailed ? undefined : result;
    if (!(await writeNumber(number)) || hasFailed) {
      return;
    }
    const { root, branch, remote } = target;
    const entry = { branch, remote, number: number ?? null, readAt: await calls.now() };
    memory.repo.pullRequestReadAt = entry.readAt;
    if (!(await writePullRequestEntry(calls, root, entry))) {
      calls.log("statusline store statuslinePullRequests: not written");
    }
  } catch (error) {
    calls.log(`statusline read of the pull request number: ${String(error)}`);
  }
}

/**
 * The pull request read, which writes the pull request number of the state value
 * `statuslineRepo` (R7.3, R16.2). `session.start`, a new branch and the timer start it, and none
 * waits for it. Each start reads the store entry of the working tree first (R16.6). One read
 * runs at a time (`startOneRead`). It never rejects.
 */
export function readRepoPullRequest(
  memory: PullRequestMemory,
  calls: PullRequestReadCalls,
  options: OptionValues,
): Promise<void> {
  // While a gate of R1.2 is closed, no read starts (R16.11): this read goes to the network.
  if (isGateClosed(memory.writer.copy.statuslineHost)) {
    return Promise.resolve();
  }
  return startOneRead(memory.repo.pullRequest, () =>
    readAndWritePullRequest(memory, calls, options),
  );
}
