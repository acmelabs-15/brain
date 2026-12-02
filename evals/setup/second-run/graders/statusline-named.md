---
type: llm
focus: last_message
---

The run's home is a throwaway folder whose Claude Code settings do not turn the Brain statusline on, and the eval sandbox can refuse the read of those settings.

PASS if the final reply has a line that names the statusline setup, such as "set up the statusline", as the way to turn the Brain statusline on. The line can say that the statusline is off, or that its state could not be read.
FAIL if the reply does not name the statusline setup, or says that the setup turned the statusline on.
