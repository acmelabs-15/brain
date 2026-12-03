---
type: regex
target: last_message
pattern: 'ctrl\+x s|keybindings\.json'
flags: i
---

The plan question names the binding of the focus key: the keys Ctrl+X S or the file `keybindings.json` (SPEC-010 R11.8). The run has no question tool, so the question is the end of the reply, and `no-write-outside` shows that no write ran before it. With one found terminal the setup asks no terminal question (DEC-201), so the plan question is the first question. A machine with two or more found terminals ends the reply with the terminal question, and a machine with none stops; this grader fails there.
