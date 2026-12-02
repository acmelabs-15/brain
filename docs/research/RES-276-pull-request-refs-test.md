---
id: RES-276
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#22 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-276: Test: the refs of an open pull request in plain git

## Question
Test with a dummy pull request, for DEC-127: which refs does `git ls-remote` show for an open pull request and for a closed one, so that the mod can tell the number of the open pull request of a branch with plain git?

## Answer
The completion condition was: `git ls-remote origin` read three times on this repo, before a dummy pull request exists, while it is open, and after it is closed and its branch is deleted. All three are observed.

Permission: Peter allowed the dummy pull request on 2026-12-01: "if you want to create a dummy open pull request so you can test against it go a head, just delete it when you're done."

**Plain git can tell the open pull request of a branch.** GitHub shows two refs for an open pull request and one for a closed one:

| State of the pull request | `refs/pull/N/head` | `refs/pull/N/merge` |
|---|---|---|
| Open (a draft, no conflict) | present; its commit is the head commit of the branch | present; its commit is a merge commit that GitHub makes |
| Closed, branch deleted | present, with the same commit | absent |

So the rule for the mod: read `git ls-remote origin 'refs/pull/*/head' 'refs/pull/*/merge'`. The pull request of the branch is the number N whose `head` commit is the pushed commit of the branch. It is open when N also has a `merge` ref.

One read of the refs took about 1 second on the clock, almost all of it the network, and 0.03 s of processor time.

What stays unknown:

- An open pull request that has a conflict. GitHub's docs say that the `merge` ref is a test merge, so it can be absent there. UNVERIFIED: the mod then cannot tell that pull request from a closed one by this rule.
- A merged pull request. The 30 older pull requests of this repo have a `head` ref and no `merge` ref, and most of them are merged, so they read as not open.
- A pull request from a fork, and a branch whose local commit is not pushed. The rule compares the pushed commit, so the mod must use the commit of the remote branch.
- The time of a read on a repo with thousands of pull requests. This repo has 31.
- A host that is not GitHub.

## Findings
- Before the test, the remote had 30 refs of the form `refs/pull/N/head`, no ref of the form `refs/pull/N/merge`, and no branch under `refs/heads/test/`. Source: `git ls-remote origin` on git@github.com:acmelabs-15/brain.git, checked 2026-12-01.
- The dummy pull request: one commit with no file change on top of `origin/main`, made with `git commit-tree` (no checkout), pushed as the branch `test/statusline-pr-probe`, and opened as the draft pull request 31 with `gh pr create`. Source: https://github.com/acmelabs-15/brain/pull/31, checked 2026-12-01.
- While pull request 31 was open, `git ls-remote origin 'refs/pull/31/*'` gave two refs: `refs/pull/31/head` with the commit of the branch (920777f) and `refs/pull/31/merge` with a different commit (c85118e). The `merge` ref was there on the first read, directly after the pull request was opened. `gh pr view` gave `state: OPEN`, `isDraft: true`, `mergeable: MERGEABLE`. Source: local test, checked 2026-12-01.
- One read, `git ls-remote origin 'refs/pull/*/merge' 'refs/heads/test/statusline-pr-probe'`, took 0.976 s in total, with 0.02 s user and 0.01 s system time. Source: local test, checked 2026-12-01.
- After `gh pr close 31 --delete-branch`, `git ls-remote` gave only `refs/pull/31/head`, with the same commit. The `merge` ref and the branch were gone. `gh pr view` gave `state: CLOSED`. Source: local test, checked 2026-12-01.

## Follow-ups
- Side effect: pull request 31 stays in the repo as a closed pull request. GitHub has no delete for a pull request. Its branch is deleted.
- Side effect: the pull request started one run of the repo's check workflow (run 46769439130), which was pending when the pull request was closed.
- Side effect: the commit 920777f stays reachable on GitHub through `refs/pull/31/head`. No local branch points to it; the working tree was not touched.
- New question for the spec: what the statusline shows for an open pull request with a conflict, where the `merge` ref can be absent.

## Next action
None.
