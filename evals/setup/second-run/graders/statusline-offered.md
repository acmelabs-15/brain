---
type: llm
focus: last_message
---

Setup-brain ends with the offer of the Brain statusline (SPEC-010 R11.1, DEC-216). The session has no question tool, so the offer is written into the reply. The run's home is a throwaway folder whose settings do not turn the Brain statusline on, and the eval sandbox can refuse the read of those settings.

PASS if the final reply ends with one short question whether to enable the Brain statusline, such as "Enable the Brain statusline?", with the answers yes and no; or if it says in one line why it makes no offer, such as a check that failed or a state that it could not read.
FAIL if the reply has no offer and no such line, if it asks a second statusline question, such as the terminal question, or if it says that the setup turned the statusline on, installed a font or changed a terminal config.
