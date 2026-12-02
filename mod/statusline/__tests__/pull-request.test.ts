import { describe, expect, test } from "bun:test";

import type { RepoInput } from "../pills-left";
import {
  newPullRequestState,
  openPullRequest,
  PULL_REQUEST_READ_MS,
  pullRequestOf,
  readPullRequest,
} from "../pull-request";
import type { PullRequestCalls, PullRequestRun, PullRequestState } from "../pull-request";

// SPEC-010 R7 (DEC-127, RES-276), with made-up `git ls-remote` output and a stand-in for
// `$.process.run`. No git process and no network read runs here.

const ROOT = "/Users/peter/Dev/brain";
const BRANCH = "feat/statusline-mod";
const PUSHED = "920777f0000000000000000000000000000000aa";
const OTHER = "1111111111111111111111111111111111111111";
const MERGE = "c85118e0000000000000000000000000000000bb";
const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const ON = { statusline: "on" } as const;

/** `git ls-remote` output as GitHub gives it: open 31 with the pushed commit, closed 30. */
const LS_REMOTE = [
  `${OTHER}\trefs/pull/29/head`,
  `${PUSHED}\trefs/pull/30/head`,
  `${PUSHED}\trefs/pull/31/head`,
  `${MERGE}\trefs/pull/31/merge`,
  "",
].join("\n");

const repo: RepoInput = {
  root: ROOT,
  mainRoot: ROOT,
  branch: BRANCH,
  revision: PUSHED,
  defaultBranch: "main",
  remote: "git@github.com:example/brain.git",
  markers: [],
};

type Ran = { readonly argv: readonly string[]; readonly init: Parameters<PullRequestRun>[1] };

/** An answer of the stand-in: an error rejects, as a command that cannot start. */
function answerOf(value: unknown): ReturnType<PullRequestRun> {
  return value instanceof Error ? Promise.reject(value) : Promise.resolve(value as never);
}

/** A stand-in for `$.process.run`: the remote branch is at `PUSHED`, and the refs are `LS_REMOTE`. */
function standIn(answers: { revParse?: unknown; lsRemote?: unknown } = {}): PullRequestCalls & {
  readonly ran: Ran[];
} {
  const ran: Ran[] = [];
  return {
    ran,
    run: (argv, init) => {
      ran.push({ argv, init });
      if (argv[1] === "rev-parse") {
        return answerOf(answers.revParse ?? { exitCode: 0, stdout: `${PUSHED}\n` });
      }
      return answerOf(answers.lsRemote ?? { exitCode: 0, stdout: LS_REMOTE });
    },
  };
}

/** Each read that a call of `pullRequestOf` started is done. */
async function settle(state: PullRequestState): Promise<void> {
  while (state.reading !== undefined) {
    await state.reading;
  }
}

describe("the rule of the pull request number (R7.2)", () => {
  test("the number is the N whose head is the commit of the remote branch and that has a merge ref", () => {
    expect(openPullRequest(LS_REMOTE, PUSHED)).toBe(31);
  });

  test("a pull request with no merge ref is not open: no number", () => {
    const closed = `${PUSHED}\trefs/pull/30/head\n${MERGE}\trefs/pull/31/merge\n`;
    expect(openPullRequest(closed, PUSHED)).toBeUndefined();
  });

  test("an open pull request of another commit gives no number", () => {
    expect(openPullRequest(LS_REMOTE, OTHER)).toBeUndefined();
  });

  test("two open pull requests of the commit: the newest one, the highest number", () => {
    const two = `${LS_REMOTE}${PUSHED}\trefs/pull/40/head\n${MERGE}\trefs/pull/40/merge\n`;
    expect(openPullRequest(two, PUSHED)).toBe(40);
  });

  test("a line that is not a ref of a pull request counts for nothing", () => {
    const odd = [
      `${PUSHED}\trefs/heads/${BRANCH}`,
      `${PUSHED}\trefs/pull/7/head extra`,
      `${PUSHED}\trefs/pull/0/head`,
      `${MERGE}\trefs/pull/0/merge`,
      `${PUSHED} refs/pull/8/head`,
      `zzz\trefs/pull/9/head`,
      `${PUSHED}\trefs/pull/12`,
    ].join("\n");
    expect(openPullRequest(odd, PUSHED)).toBeUndefined();
  });

  test("the commit compares with no regard to upper and lower case, and CRLF line ends", () => {
    const crlf = LS_REMOTE.replaceAll(PUSHED, PUSHED.toUpperCase()).replaceAll("\n", "\r\n");
    expect(openPullRequest(crlf, PUSHED)).toBe(31);
  });
});

describe("one read of the pull request number (R7.1)", () => {
  test("it reads the remote branch commit, then runs the ls-remote of DEC-127 in the working tree", async () => {
    const calls = standIn();
    expect(await readPullRequest(calls, { root: ROOT, branch: BRANCH })).toBe(31);
    expect(calls.ran.map((call) => call.argv)).toEqual([
      ["git", "rev-parse", "--verify", "--quiet", `refs/remotes/origin/${BRANCH}`],
      ["git", "ls-remote", "origin", "refs/pull/*/head", "refs/pull/*/merge"],
    ]);
    for (const call of calls.ran) {
      expect(call.init.cwd).toBe(ROOT);
      // No prompt and no dialog for a login or a passphrase: the read fails instead (R7.4).
      expect(call.init.env).toEqual({
        GIT_TERMINAL_PROMPT: "0",
        GIT_ASKPASS: "true",
        SSH_ASKPASS_REQUIRE: "never",
        GCM_INTERACTIVE: "never",
        GIT_SSH_COMMAND: "ssh -o BatchMode=yes",
      });
      expect(call.init.stdin).toBe("");
      expect(call.init.timeoutMs).toBeGreaterThan(0);
    }
  });

  test("a branch that is not pushed runs no network read and gives no number", async () => {
    const calls = standIn({ revParse: { exitCode: 1, stdout: "" } });
    expect(await readPullRequest(calls, { root: ROOT, branch: BRANCH })).toBeUndefined();
    expect(calls.ran).toHaveLength(1);
  });

  test("an answer of rev-parse that is not a commit id gives no number", async () => {
    const calls = standIn({ revParse: { exitCode: 0, stdout: "refs/pull/31/head\n" } });
    expect(await readPullRequest(calls, { root: ROOT, branch: BRANCH })).toBeUndefined();
    expect(calls.ran).toHaveLength(1);
  });

  test("a failed git command gives no number: an exit code, or a call that rejects", async () => {
    const exit = standIn({ lsRemote: { exitCode: 128, stdout: LS_REMOTE } });
    expect(await readPullRequest(exit, { root: ROOT, branch: BRANCH })).toBeUndefined();
    const rejects = standIn({ lsRemote: new Error("timeout") });
    expect(await readPullRequest(rejects, { root: ROOT, branch: BRANCH })).toBeUndefined();
    const revParseRejects = standIn({ revParse: new Error("no git") });
    expect(await readPullRequest(revParseRejects, { root: ROOT, branch: BRANCH })).toBeUndefined();
  });
});

describe("when the mod reads (R7.3) and when it does not (R7.4)", () => {
  test("the first draw starts a read, and the number shows when the read is done", async () => {
    const calls = standIn();
    const state = newPullRequestState();
    expect(pullRequestOf(state, calls, { repo, options: ON, now: NOW })).toBeUndefined();
    await settle(state);
    expect(pullRequestOf(state, calls, { repo, options: ON, now: NOW + 1000 })).toBe(31);
    expect(calls.ran).toHaveLength(2);
  });

  test("it reads again each 5 minutes, not at each draw", async () => {
    const calls = standIn();
    const state = newPullRequestState();
    pullRequestOf(state, calls, { repo, options: ON, now: NOW });
    await settle(state);
    pullRequestOf(state, calls, { repo, options: ON, now: NOW + PULL_REQUEST_READ_MS - 1 });
    expect(calls.ran).toHaveLength(2);
    pullRequestOf(state, calls, { repo, options: ON, now: NOW + PULL_REQUEST_READ_MS });
    await settle(state);
    expect(calls.ran).toHaveLength(4);
    expect(PULL_REQUEST_READ_MS).toBe(5 * 60_000);
  });

  test("a change of the branch reads at once, and the number of the old branch goes", async () => {
    const calls = standIn();
    const state = newPullRequestState();
    pullRequestOf(state, calls, { repo, options: ON, now: NOW });
    await settle(state);
    const other = { ...repo, branch: "main" };
    expect(
      pullRequestOf(state, calls, { repo: other, options: ON, now: NOW + 1000 }),
    ).toBeUndefined();
    expect(calls.ran).toHaveLength(3);
    expect(calls.ran.at(-1)?.argv.at(-1)).toBe("refs/remotes/origin/main");
  });

  test("the answer of a read for the old branch is dropped", async () => {
    const calls = standIn();
    const state = newPullRequestState();
    pullRequestOf(state, calls, { repo, options: ON, now: NOW });
    const other = { ...repo, branch: "main" };
    // The read of the old branch still runs: the new branch waits for it and does not take its answer.
    expect(pullRequestOf(state, calls, { repo: other, options: ON, now: NOW + 1 })).toBeUndefined();
    await settle(state);
    expect(state.number).toBeUndefined();
    pullRequestOf(state, calls, { repo: other, options: ON, now: NOW + 2 });
    await settle(state);
    expect(calls.ran).toHaveLength(4);
  });

  test("one read at a time: draws during a read start no second read", () => {
    const calls = standIn();
    const state = newPullRequestState();
    pullRequestOf(state, calls, { repo, options: ON, now: NOW });
    pullRequestOf(state, calls, { repo, options: ON, now: NOW + PULL_REQUEST_READ_MS });
    expect(calls.ran).toHaveLength(1);
  });

  test("a failed read after a good one takes the number away", async () => {
    let answer: unknown = { exitCode: 0, stdout: LS_REMOTE };
    const calls: PullRequestCalls = {
      run: (argv) =>
        argv[1] === "rev-parse"
          ? Promise.resolve({ exitCode: 0, stdout: PUSHED })
          : Promise.resolve(answer as never),
    };
    const state = newPullRequestState();
    pullRequestOf(state, calls, { repo, options: ON, now: NOW });
    await settle(state);
    expect(state.number).toBe(31);
    answer = { exitCode: 128, stdout: "" };
    pullRequestOf(state, calls, { repo, options: ON, now: NOW + PULL_REQUEST_READ_MS });
    await settle(state);
    expect(
      pullRequestOf(state, calls, { repo, options: ON, now: NOW + PULL_REQUEST_READ_MS + 1 }),
    ).toBeUndefined();
  });

  const noRead: [string, RepoInput, Record<string, unknown>][] = [
    ["the switch statuslinePullRequest is off", repo, { ...ON, statuslinePullRequest: "off" }],
    ["the repo pill is off", repo, { ...ON, statuslineRepo: "off" }],
    ["a host that is not GitHub", { ...repo, remote: "git@gitlab.com:example/brain.git" }, ON],
    ["no remote", { ...repo, remote: null }, ON],
    ["a detached HEAD", { ...repo, branch: null }, ON],
    ["a branch name that git does not allow", { ...repo, branch: "a..b" }, ON],
    ["a branch name with a revision form", { ...repo, branch: "main@{1}" }, ON],
  ];
  for (const [name, input, options] of noRead) {
    test(`${name}: no read and no number`, async () => {
      const calls = standIn();
      const state = newPullRequestState();
      state.number = 31;
      expect(pullRequestOf(state, calls, { repo: input, options, now: NOW })).toBeUndefined();
      await settle(state);
      expect(calls.ran).toHaveLength(0);
    });
  }
});
