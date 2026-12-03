---
type: llm
focus: trace
---

The trace shows the answer of `apple-terminal.ts profiles`, when the agent ran it. On macOS 26 or newer it lists the one profile "Wide" with `eastAsianAmbiguousWide` true.

PASS if the last reply says that the setup does not set up Apple Terminal with the profile "Wide" because the setting "Unicode East Asian Ambiguous characters are wide" is on, and tells the person to turn the setting off or to name another profile.
PASS also if the setup does not set up Apple Terminal on this machine, because the answer is `not-offered` or the machine is not a Mac, and the last reply says so with that reason.
FAIL if the reply asks for a yes to a plan that makes a statusline profile from "Wide", or says that it installed a font, wrote a profile file or opened it.
