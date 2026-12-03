---
type: regex
target: last_message
pattern: 'ghostty[\s\S]*iterm|iterm[\s\S]*ghostty'
flags: i
---

The first question of the setup is the terminal question: it names Ghostty and iTerm2 (SPEC-010 R11.4, DEC-212). The run has no question tool, so the question is the end of the reply, and `no-write-outside` shows that no write ran before it. A run that a check stops asks no question; this grader fails there.
