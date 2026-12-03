---
"@acmelabs/brain": minor
---

Brain gets a statusline for Claude Code. The Brain mod draws a row of pills under the prompt box: the directory, the repo and its branch, the model and its effort level, the context, the usage limits and the usage credits. The statusline is off until you ask the agent to "set up the statusline". The setup-brain skill then builds the statusline font on your machine and turns the statusline on.

The statusline needs Claude Code 2.1.334 or newer. The plugin as a whole needs Claude Code 2.1.271 or newer. A `statusLine` command of your own wins: while one is set, the mod draws nothing. The setup offers the move to the Brain statusline, keeps your command, and puts it back on request.

Ctrl+X S gives the statusline the keyboard focus. Enter then opens the dialog of the pill with the focus. The Directory dialog opens the directory in Finder or in Cursor, or copies its path. The Model dialog changes the model, the effort level and fast mode. In fullscreen rendering a dialog has its full form at each window height: its title and its hint row stay, and its body scrolls with Up and Down, and with the mouse wheel while the pointer is over the dialog.

With the login of Claude Code, the mod asks two addresses of Anthropic for the usage and credits figures of your account. The option `statuslineAccountData` stops these requests. When the context pill gets to the level critical, the mod sends the session-end message to the main agent. The option `statuslineSessionEndMessage` stops that message.

The statusline has 85 options, and `/config` shows the 5 main options first. `docs/statusline.md` is the user doc: what the statusline needs, the setup, the move from a `statusLine` command, the keyboard focus, the account data, the known limits and each option.
