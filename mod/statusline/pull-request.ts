// The pull request number of the repo pill (SPEC-010 R7, DEC-127, RES-276): plain git, no `gh`.
// `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'` gives the refs of each pull
// request on GitHub. The number is the N whose `head` is the commit of the remote branch, and it
// shows only while N also has a `merge` ref (an open pull request). The pull request read runs
// beside the draws and writes the number into the state value `statuslineRepo` (R16.2), which
// the git read of `git.ts` writes too. `api.ts` gives `$.process.run`; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { writeState } from "./atoms";
import type { RepoValue, StateWriter, WriterCalls } from "./atoms";
import { startOneRead } from "./kept-read";
import type { OneRead } from "./kept-read";
import { isGitHubRemote } from "./pills-left";
import type { RepoInput } from "./pills-left";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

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

/** The working tree and the branch of a read. */
export type PullRequestTarget = { readonly root: string; readonly branch: string };

/** The mods API calls of the pull request read, with the calls of the writer. */
export type PullRequestReadCalls = PullRequestCalls & WriterCalls;

/** What the pull request read uses of the memory of one copy of the mod. */
export type PullRequestMemory = {
  readonly writer: StateWriter;
  /** The pull request read: one at a time, so one git process at a time. */
  readonly repo: { readonly pullRequest: OneRead };
};

/** What the draw keeps between two draws: the last number and the read that runs. */
export type PullRequestState = {
  /** The working tree, the branch and the remote of the last read. */
  key?: string;
  /** The time the last read started; absent until a read of `key` starts. */
  readAt?: number;
  /** The number that the last read of `key` gave; absent with no open pull request. */
  number?: number;
  /** The read that runs. One read at a time, so one git process at a time. */
  reading?: Promise<void>;
};

// The read at the session start, at a change of the branch, and each 5 minutes (R7.3, agent's
// choice 11). One read takes about 1 second, almost all of it network (RES-276).
export const PULL_REQUEST_READ_MS = 5 * 60_000;

// A read that takes longer stops: the network is slow or git waits for something.
const RUN_TIMEOUT_MS = 15_000;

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

export function newPullRequestState(): PullRequestState {
  return {};
}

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

/** The answer of one git command, or `undefined` when it fails or cannot start. */
async function gitOutput(
  calls: PullRequestCalls,
  root: string,
  args: readonly string[],
): Promise<string | undefined> {
  try {
    const { exitCode, stdout } = await calls.run(["git", ...args], {
      cwd: root,
      env: RUN_ENV,
      stdin: "",
      timeoutMs: RUN_TIMEOUT_MS,
    });
    return exitCode === 0 ? stdout : undefined;
  } catch {
    return undefined;
  }
}

/**
 * One read of the pull request number (R7.1, R7.2): the commit of the remote branch, then the
 * refs of the pull requests. A branch that is not pushed runs no network read. It never rejects:
 * a failed read gives no number (R7.4).
 */
export async function readPullRequest(
  calls: PullRequestCalls,
  target: PullRequestTarget,
): Promise<number | undefined> {
  const remoteBranch = await gitOutput(calls, target.root, [
    "rev-parse",
    "--verify",
    "--quiet",
    `refs/remotes/origin/${target.branch}`,
  ]);
  const pushed = remoteBranch?.trim().toLowerCase();
  if (pushed === undefined || !COMMIT.test(pushed)) {
    return undefined;
  }
  const refs = await gitOutput(calls, target.root, [
    "ls-remote",
    "origin",
    "refs/pull/*/head",
    "refs/pull/*/merge",
  ]);
  return refs === undefined ? undefined : openPullRequest(refs, pushed);
}

/**
 * The working tree and the branch to read, or `undefined` when the number cannot show: a switch
 * is off, the host is not GitHub, or no branch is checked out (R7.4). With no git facts there is
 * none.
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
  if (!on("statuslinePullRequest") || !on("statuslineRepo") || !isGitHubRemote(repo.remote)) {
    return undefined;
  }
  return repo.root !== "" && SAFE_BRANCH.test(branch) ? { root: repo.root, branch } : undefined;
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
  return target === undefined
    ? undefined
    : `${target.root}\n${target.branch}\n${repo?.remote ?? ""}`;
}

/** The git facts with this pull request number, or with none. The number is the last field. */
function withPullRequest(repo: RepoInput, number: number | undefined): RepoInput {
  const { pullRequest: _before, ...facts } = repo;
  return number === undefined ? facts : { ...facts, pullRequest: number };
}

/**
 * One pull request read and the write of its number (R7.1, R16.2). The read is for the git facts
 * that the writer's copy has when it starts. At its end it changes only the number, in the value
 * that the copy has then: a git read that wrote in that time keeps its facts. A change of the
 * working tree, the branch or the remote during the read drops the answer: it belongs to the old
 * branch. Where the number cannot show, no read runs. It never rejects: an error goes to the
 * debug log, and the value stays.
 */
async function readAndWritePullRequest(
  memory: PullRequestMemory,
  calls: PullRequestReadCalls,
  options: OptionValues,
): Promise<void> {
  try {
    const { copy } = memory.writer;
    const before = copy.statuslineRepo;
    const target = targetOf(before, options);
    if (target === undefined) {
      return;
    }
    const number = await readPullRequest(calls, target);
    const repo = copy.statuslineRepo;
    const isSameBranch = pullRequestKey(repo, options) === pullRequestKey(before, options);
    if (repo === undefined || repo === null || !isSameBranch) {
      return;
    }
    await writeState(memory.writer, calls, "statuslineRepo", withPullRequest(repo, number));
  } catch (error) {
    calls.log(`statusline read of the pull request number: ${String(error)}`);
  }
}

/**
 * The pull request read, which writes the pull request number of the state value
 * `statuslineRepo` (R7.3, R16.2). `session.start`, a new branch and the timer start it, and none
 * waits for it. One read runs at a time (`startOneRead`). It never rejects.
 */
export function readRepoPullRequest(
  memory: PullRequestMemory,
  calls: PullRequestReadCalls,
  options: OptionValues,
): Promise<void> {
  return startOneRead(memory.repo.pullRequest, () =>
    readAndWritePullRequest(memory, calls, options),
  );
}

/** One read, kept in the state while its branch is still the branch of the draws. */
async function keepPullRequest(
  state: PullRequestState,
  calls: PullRequestCalls,
  target: PullRequestTarget,
  key: string,
): Promise<void> {
  try {
    const number = await readPullRequest(calls, target);
    // A change of the branch during the read: its answer belongs to the old branch.
    if (state.key === key) {
      state.number = number;
    }
  } finally {
    state.reading = undefined;
  }
}

/**
 * The pull request number for a draw (R7.3). The first draw of a working tree and branch starts a
 * read; a change of the branch starts a new one; after that one read each 5 minutes runs beside
 * the draws. The repaint of the one 1-second timer of `start.ts` runs the draws, so this read
 * needs no timer of its own (R9.6). The draw never waits: it takes the last answer, and the
 * next repaint shows a new one. Where the number cannot show, no read runs.
 */
export function pullRequestOf(
  state: PullRequestState,
  calls: PullRequestCalls,
  input: { readonly repo: RepoInput; readonly options: OptionValues; readonly now: number },
): number | undefined {
  const target = targetOf(input.repo, input.options);
  if (target === undefined) {
    state.key = undefined;
    state.number = undefined;
    return undefined;
  }
  const key = `${target.root}\n${target.branch}\n${input.repo.remote ?? ""}`;
  if (key !== state.key) {
    state.key = key;
    state.readAt = undefined;
    state.number = undefined;
  }
  // A clock that moves back also starts a read.
  const age = state.readAt === undefined ? Infinity : input.now - state.readAt;
  if (state.reading === undefined && (age >= PULL_REQUEST_READ_MS || age < 0)) {
    state.readAt = input.now;
    state.reading = keepPullRequest(state, calls, target, key);
  }
  return state.number;
}
