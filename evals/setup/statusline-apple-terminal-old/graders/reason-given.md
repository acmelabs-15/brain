---
type: regex
target: last_message
pattern: 'macOS 26|Linux|not a Mac'
flags: i
---

The reply gives the reason of the `message`: Apple Terminal shows the colors of the statusline from macOS 26 (SPEC-010 R11.4, agent's choice 17). On a machine that is not a Mac, the reply names the platform.
