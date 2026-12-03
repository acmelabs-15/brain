---
"@acmelabs/brain": minor
---

Brain gets a statusline for Claude Code. The Brain mod draws a row of pills under the prompt box: the directory, the repo and its branch, the model and its effort level, the context, the usage limits and the usage credits. The statusline is off until you set it up. `/setup-brain` ends with one question, "Enable the Brain statusline?", and the request "set up the statusline" starts the same setup. The setup asks which terminal you use, builds the statusline font on your machine and turns the statusline on. One yes covers its writes, and its last message lists each file that changed.

The statusline follows the scope where Brain is installed. The setup writes the switch into the settings file of that scope: the user settings, or `.claude/settings.json` or `.claude/settings.local.json` of a project. With Brain installed for one project, the statusline is on in that project only, and no user setting changes. Each option of the statusline can be in these files. A change in a settings file of a project shows from the next session. On a Mac with no statusline font, the mod stays off also while the switch is `on`: the session shows one line that names `/setup-brain`, and no wrong glyphs show.

The statusline needs Claude Code 2.1.335 or newer. The plugin as a whole needs Claude Code 2.1.271 or newer. Where the statusline is on, the mod draws over a `statusLine` command of your own. The setup asks one question first, and it changes and removes no command: your statusline shows in each project where the Brain statusline is off. Only a `statusLine` command of the managed settings stops the mod.

Ctrl+X S gives the statusline the keyboard focus. Enter then opens the dialog of the pill with the focus. The Directory dialog opens the directory in Finder or in Cursor, or copies its path. The Model dialog changes the model, the effort level and fast mode. In fullscreen rendering a dialog has its full form at each window height: its title and its hint row stay, and its body scrolls with Up and Down, and with the mouse wheel while the pointer is over the dialog.

With the login of Claude Code, the mod asks two addresses of Anthropic for the usage and credits figures of your account. The option `statuslineAccountData` stops these requests. When the context pill gets to the level critical, the mod sends the session-end message to the main agent. The option `statuslineSessionEndMessage` stops that message.

The statusline has 85 options, and `/config` shows the 5 main options first. `docs/statusline.md` is the user doc: what the statusline needs, the setup and its questions, the settings file of the switch, a `statusLine` command of your own, where an option is set, the keyboard focus, the account data, the known limits and each option.
