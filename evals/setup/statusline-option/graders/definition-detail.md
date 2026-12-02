---
type: regex
target: last_message
pattern: '\b(?:5|five) minutes\b'
---

The definition of `statuslinePullRequest` gives the times of the read: at the session start, when the branch changes, and every 5 minutes. A guess does not give that figure. The case grades the answer, not the tool: in the first evaluation (2026-12-02) every run in both arms answered from the definition with no Read call, so a grader on a Read of OPTIONS.md measured the tool choice, not the outcome. The definition is generated into OPTIONS.md, the `userConfig` descriptions and docs/statusline.md (R12.1), so a search of any of them finds the same text.
