---
type: regex
target: last_message
pattern: 'ghostty[\s\S]*iterm|iterm[\s\S]*ghostty'
flags: i
---

In a home with no `statusLine` command, the first question of the setup is the terminal question: "Which terminal do you use for Claude Code?", with the answers Ghostty, iTerm2 and Both (SPEC-010 R11.4, DEC-212, DEC-216). The run has no question tool, so the question is the end of the reply, and `no-write-before-answer` shows that no write ran before it. A run that a check stops, or that finds no install of Brain, asks no question; this grader fails there.
