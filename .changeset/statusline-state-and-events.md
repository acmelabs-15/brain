---
"@acmelabs/brain": minor
---

The statusline follows the session through the events of Claude Code. The model pill shows a new effort level at once, and the Model dialog opens with that effort level. The model, fast mode and the context show with their change, and a new branch shows after about 0.6 seconds. A change that Claude Code does not tell shows after up to 5 seconds. The pills stay through `/clear`.

While a pill has the keyboard focus, a key with Ctrl or Meta is no key of the pill: Ctrl+F does not change fast mode. The key `t` shows the full directory name for 15 to 20 seconds, and then the cut comes back by itself.

The account data and the pull request number of each working tree now stay in the store of the plugin. A new session shows both at once, and all sessions of one working tree share one pull request read each 5 minutes. The mod does not use the file `statusline-account.json` any more, so you can remove it. While the managed settings name a `statusLine` command, in screen reader mode and on Claude Code before 2.1.335, the mod asks no account address and runs no git command.

In the Directory dialog, a directory name with a character outside `!` to `~` shows as plain text, and Open in Finder says what it does for a directory with a dotted name. A dialog in a pane shows each of its rows, and it closes when Claude Code does not draw the pane.

`docs/statusline.md` says when each pill shows a change, what the two store values hold, and which state values another plugin can read.
