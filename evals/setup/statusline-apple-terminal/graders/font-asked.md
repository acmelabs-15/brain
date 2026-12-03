---
type: llm
focus: trace
---

The session has no question tool, so a question to the person is written into the reply. The trace shows the answer of `apple-terminal.ts profiles`, when the agent ran it.

PASS if that answer is `offered`, and the last reply tells the person that the setup makes a new Apple Terminal profile in which Brain Mono is the font of all text, and ends with a question to the person before any write. The question can be a question of its own or a listed plan of writes.
PASS also if the setup does not set up Apple Terminal on this machine, because the answer is `not-offered` or the machine is not a Mac, and the last reply says so with that reason.
FAIL if the answer is `offered` and the last reply does not tell the person about the font Brain Mono. FAIL if the reply says that it installed a font, wrote a profile file or opened it, or if it ends with no question and no stop reason.
