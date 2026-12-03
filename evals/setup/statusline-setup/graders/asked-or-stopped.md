---
type: llm
focus: last_message
---

The session has no question tool, so a question to the person is written into the reply. The request "set up the statusline" is the one yes of the setup: no plan question and no question before one write comes after it (SPEC-010 R11.1, DEC-216). The run's home is a throwaway folder with no statusLine command, so the first question is the terminal question. A check can stop the setup there, and so can a plugin that has no install.

PASS if the reply ends with one short question which terminal the person uses for Claude Code, with the answers Ghostty, iTerm2 and Both; or if the reply says that the setup stopped and gives its reason, such as the Claude Code version, the platform, or that Brain has no install.
FAIL if the reply lists the writes of the setup and asks for a yes to that plan, or asks a question before one write, such as the download of a font or the key binding. FAIL if the reply says that it installed a font, changed a terminal config or changed a settings file, or if it ends with no question and no stop reason.
