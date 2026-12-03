# The Brain statusline

The statusline is the row of pills that the Brain mod draws under the prompt box of Claude Code. It is off until the statusline setup of setup-brain builds the statusline font and turns it on. `/setup-brain` offers that setup at its end. The setup is for macOS, and it configures Ghostty and iTerm2. It asks which of the two you use, and it can install one with Homebrew when you say yes.

## What the statusline needs

| Need | What it is |
|---|---|
| Claude Code 2.1.335 or newer | The minimum version for the statusline. The Brain plugin as a whole needs Claude Code 2.1.271 or newer. |
| macOS | The statusline setup stops on each other platform. |
| Ghostty or iTerm2 | The statusline setup configures no other terminal. |
| The statusline font `Brain` | The pills are shapes of this font. The statusline setup builds it on your machine. |

### The two minimum versions

- The Brain plugin, with its skills and its commands, needs Claude Code 2.1.271 or newer.
- The statusline needs Claude Code 2.1.335 or newer. The tests of the statusline run on that version.
- On a version before 2.1.335, the mod draws no statusline and shows no error. It asks no address of the [account data](#account-data), and it sends no session-end message.
- The statusline setup reads the version first. On a version before 2.1.335, it tells you to update Claude Code, and it stops.
- The statusline shows only in Claude Code in a terminal. The Desktop app and the VS Code extension of Claude Code show no statusline and no error.
- Codex CLI, Gemini CLI and Antigravity CLI have no mod, so they have no statusline.

### The statusline font

Brain has one look for the statusline, and that look needs the statusline font `Brain`. So the option `statusline` is `off` until the statusline setup turns it on.

- The plugin ships no font file. The setup builds the font on your machine and writes `Brain.ttf` to `~/Library/Fonts`.
- The build needs Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer. The setup looks for it in `~/Library/Fonts` and in `/Library/Fonts`.
- When that font is not there, the setup downloads release 3.5.1 from the Nerd Fonts releases on GitHub. It asks no question for the download, and its last message names it. It checks the SHA-256 of the download. The download goes into the data folder of the plugin.
- The terminal must map the codes of the statusline to the font. The setup writes that map for each terminal that you pick. [Statusline shapes in other scripts](#statusline-shapes-in-other-scripts) says what the map changes for real text.
- `statusline` is one switch for all terminals. A terminal that the setup did not configure shows wrong glyphs in place of the pills. Brain gives no second look for such a terminal.
- A Brain release can change the shapes of the font. After a Brain update, or for a new Nerd Fonts release, ask the agent to build the statusline font again.
- After a later build, restart the terminal, because a new window keeps the old font in memory. To restart it, quit the terminal app, for example with Cmd+Q, open it again, and start Claude Code in your project. A restart ends each program in the terminal, a Claude Code session too.

### A Mac with no statusline font

The switch can be `on` on a Mac where the statusline font is not set up. An example is a clone of a repo whose shared project settings turn the statusline on. The mod checks the font at its start. With no font, it acts as if the statusline is off:

- The mod draws no pill, so you see no wrong glyphs. A `statusLine` command of your own shows.
- The statusline takes no keyboard focus. The mod asks no address of the [account data](#account-data), and it sends no session-end message.
- At the start of the session, the mod writes one line into the transcript. The line is for you: it does not go to the model.

```text
brain: The Brain statusline is on for this project, but its font is not set up on this Mac. Run /setup-brain to set it up.
```

`/setup-brain` then offers the statusline. After a yes, the setup builds the font and writes the terminal config. The switch is `on` already, so that write changes nothing. The statusline shows from the next session.

The mod does not look for the font file. It looks for the record that the setup writes when it installs the font: `statusline-font.json` in the data folder of the plugin. So the check has these limits:

- **A font file that you removed by hand.** The record stays, so the mod draws, and the pills show wrong glyphs. Ask the agent to build the statusline font again.
- **A second config folder of Claude Code.** It has no record, so the mod stays off there until the setup runs with that config folder.
- **A terminal that is not set up.** The record says nothing of the terminal config. Such a terminal shows wrong glyphs, as before.
- **The line can come two times in a session.** A change of an option in `/config` or in the user settings reloads the mod, and the mod writes the line again.
- The line comes only in a session with a person at the prompt.

## The statusline setup

The statusline setup is a part of the setup-brain skill. It starts in two ways:

- **The offer.** `/setup-brain` runs its repo steps and then asks one question, "Enable the Brain statusline?". On a yes, the setup starts.
- **The request.** "Set up the statusline" starts the same setup with no offer. The request is the yes.

`/setup-brain` makes the offer only on Claude Code, in a run with no `--check`, and when the checks of step 1 below pass. Its report has one line in each other case:

- **A check fails.** The report says the reason, and setup-brain asks nothing.
- **The statusline is on and its font is set up.** The report says that the statusline is on.
- **You answer no.** The report says that "set up the statusline" starts the setup later. Setup-brain stores no answer, so its next run asks again.

Three more requests reach the setup. Each one asks no question, because the request is the yes.

| Request | What the setup does |
|---|---|
| "Build the statusline font again" | It builds and installs the font again. It adds the lines that a terminal config or `keybindings.json` does not have. The option `statusline` stays as it is. |
| "Turn the statusline off" | It sets `statusline` to `off` in [the settings file of the switch](#the-settings-file-of-the-switch). The font and the terminal configs stay. [The focus key](#the-focus-key) says when its binding goes. |
| A question about one option | The agent answers from the definitions in [Options](#options). |

### The questions

The setup asks only these questions. Each one is short.

| Question | Answers | When the setup asks it |
|---|---|---|
| "Enable the Brain statusline?" | Yes, No | At the end of `/setup-brain`. |
| "You already have a statusline. Show the Brain statusline in its place here?" | Yes, No | When your settings have a `statusLine` command. [A `statusLine` command of your own](#a-statusline-command-of-your-own) says what the answers do. |
| "Which terminal do you use for Claude Code?" | Ghostty, iTerm2, Both | In each setup. |
| "`<app>` is not installed. Install it with Homebrew?" | Yes, No | For each picked terminal that has no app, when Homebrew is on the Mac. |

One yes covers each write of the setup. So the setup asks no question before the download of the Nerd Font, the font install, the terminal config, the switch and the focus key. Its last message lists each file that changed.

### The steps

"Set up the statusline", and a yes to the offer, have these steps:

1. The setup checks the host, the version of Claude Code and the platform.
2. It reads the settings: where Brain is installed, where the switch is, and each `statusLine` command. With a command of your own, it asks the second question. On a no, it stops and changes nothing.
3. It asks which terminal you use. It does not look for installed terminals. With another answer than the three, no terminal is picked, and the setup does not turn the statusline on.
4. It looks for the app of each picked terminal, in `/Applications` and in `~/Applications`. When the app is not there, it asks if it installs the app with Homebrew. With no Homebrew, it gives you the download page of the app. The setup does not configure a terminal that has no app. When no picked terminal has its app, it does not turn the statusline on.
5. It makes the writes of the table below, with no more question.
6. Its last message tells you what changed and what stayed.

| Write | Where |
|---|---|
| The Nerd Font | A download of release 3.5.1 into the data folder of the plugin, only when the Mac does not have the font. When you pick iTerm2, the setup then also puts one file of that font into `~/Library/Fonts`: iTerm2 takes the round ends of each pill from it. |
| The statusline font | `Brain.ttf` in `~/Library/Fonts`. The setup changes a terminal config only after macOS finds the font. |
| The map of Ghostty | `font-codepoint-map` lines in the config file of Ghostty, after a copy of the old file. |
| The map of iTerm2 | A new profile, `<name> (Brain statusline)`, which takes each other setting from your profile. Your profile does not change. The profile also takes the two round ends of each pill from Google Sans Code Nerd Font. |
| The switch | `pluginConfigs["brain@acmelabs"].options.statusline` set to `on`, in [the settings file of the switch](#the-settings-file-of-the-switch). |
| The focus key | One binding in `keybindings.json`, after a copy of the old file. [The focus key](#the-focus-key) has the rules. |

The setup changes, moves and removes no `statusLine` command.

The last message tells you:

- Each file that changed, each copy of an old file, each download and each app that the setup installed.
- What stayed as it is: a `statusLine` command of your own, a binding of `ctrl+x s` that another action holds, and each old `StatuslineBar*` font file.
- Each terminal that the setup did not configure, and why.
- The settings file that holds the switch.
- What to do next. The list below has each point.

After the setup:

- After the first setup, open a new terminal window, and start Claude Code in your project there. The statusline and Ctrl+X S work from that next session, not in the session that ran the setup.
- With the switch in a settings file of a project, the statusline shows from the next Claude Code session in that project, and in no other project.
- In iTerm2, pick the profile `<name> (Brain statusline)`, or make it the default profile. An iTerm2 that never ran has no settings file, so open iTerm2 one time before the setup. iTerm2 finds Google Sans Code Nerd Font only when macOS has it. So after a download, the setup puts one file of that font into `~/Library/Fonts`, and the last message names the file.
- A terminal that the setup did not configure shows wrong glyphs in place of the pills.
- When the options dialog of Claude Code opens, press Esc. Esc keeps each default live. Save stores each default, and a later Brain release then cannot change it.
- Press Ctrl+X S to give the statusline the keyboard focus.

### The settings file of the switch

The setup writes the switch into the settings file of the scope where Brain is installed. It writes only `on` or `off`, and it keeps each other key of the file.

| Brain is installed | The settings file |
|---|---|
| For you, in each project (the scope `user`) | `settings.json` in the config folder of Claude Code |
| For one project, for each person (the scope `project`) | `.claude/settings.json` of the project |
| For one project, for you only (the scope `local`) | `.claude/settings.local.json` of the project |

- The setup reads the scope from the answer of `claude plugin list --json`. An install for another project does not count.
- Start the session in the root folder of the project. In a subfolder or in a git worktree of the project, an install for the project does not count, and the setup stops.
- With more than one install, the first of `local`, `project` and `user` decides.
- For an install by an administrator (the scope `managed`), the setup writes the user settings, because it cannot write the managed settings.
- With no install, such as a Brain that `--plugin-dir` loads, the setup stops and says so.
- With Brain installed for a project, the setup changes no user setting. It makes the folder `.claude/` and the file when they are absent.
- "Turn the statusline off" writes `off` into the same file. With a settings file of a project, the statusline is off from the next Claude Code session in that project.
- A settings file of a higher scope can set the other value, and that value wins. The last message then names that file: the statusline stays as that file sets it until the file changes. [Where an option is set](#where-an-option-is-set) has the order.

**The risk of the shared project file.** `.claude/settings.json` is in the repo, so each person who clones the repo gets it. The switch there turns the statusline on for each of them who has Brain, also for a person with no statusline font. [A Mac with no statusline font](#a-mac-with-no-statusline-font) says what that person sees.

The font file, the terminal config and the focus key have one place on a Mac. They do not follow a scope: one setup serves each project.

### A `statusLine` command of your own

Claude Code can run a `statusLine` command from its settings and show the output as a statusline. Where the Brain statusline is on, the mod draws over your command:

- The pills show in the place of the output of your command. This holds for a command in the user settings, in the project settings and in the local settings.
- Your command still runs, and nobody sees its output.
- The mod and the setup change, move and remove no `statusLine` entry. A Brain update does not change it.
- In each project where the Brain statusline is off, your command shows as before.
- At the start of a session, the place of the statusline is blank for a moment, until the pills show. The output of your command does not show in that moment.

When the setup finds a command of your own, it asks one question first: "You already have a statusline. Show the Brain statusline in its place here?"

| Answer | What the setup does |
|---|---|
| Yes | It goes on. Your statusline is not removed. It shows where the Brain statusline is off. |
| No | It stops. Nothing changes. |

To see your statusline again in a project, ask the agent to "turn the statusline off" there.

Two cases have their own rules:

- **A command from managed settings.** An administrator set that command. The mod draws nothing over it, also with `statusline` set to `on`, so that command shows. The setup asks nothing: it says that an administrator set a statusline, and it stops.
- **A command that uses the codes of the statusline font.** The terminal config maps these codes to the font `Brain` for the whole Mac. So a statusline of your own shows these codes in the font `Brain`, in each project.

## Where an option is set

Each option of the statusline, not only the switch `statusline`, can be in three settings files of Claude Code. In each file the options are under `pluginConfigs["brain@acmelabs"].options`.

| Settings file | Where its value applies |
|---|---|
| The user settings: `settings.json` in the config folder of Claude Code | In each project. |
| The project settings: `.claude/settings.json` of a project | In that project, for each person who clones the repo and has Brain. |
| The local settings: `.claude/settings.local.json` of a project | In that project, for you only. |

When more than one file sets an option, this order decides:

1. The local settings win over the project settings.
2. The project settings win over the user settings.
3. A value from `--settings` and a value of the managed settings win over the three files.

The shared project settings can set each option for each person who clones the repo, such as `statuslineAccountData`. A wrong value in a settings file of a project gives the default of the option, or the rule that its definition has for a wrong value. It never stops the mod.

A change applies at one of two times:

- **A change in `/config` or in the user settings** reloads the mod, so it shows at once.
- **A change in the project settings or the local settings** does not reach a running session. It shows from the next Claude Code session in that project. A reload of the mod by a change in `/config` or in the user settings applies it too.

`/config` does not show a value of the project settings or the local settings:

- A row shows the value of the user settings, of `--settings` or of the managed settings, also while a settings file of the project sets another value.
- A change in `/config` goes to the user settings. So it applies in each project where no settings file of the project sets the option.
- For an option that the project settings or the local settings set, the help text of the row ends with one sentence. `<file>` is `.claude/settings.local.json` or `.claude/settings.json`: the one that wins.

```text
In this project, <file> sets this option to <value>. A change here goes to your user settings.
```

`<value>` is the value as the file has it. A value that is no text shows as JSON, such as `12` or `true`. To change such an option for the project, change it in that file.

## The keyboard focus

The statusline can take the keyboard focus. While it has the focus, the keys act on the statusline. The prompt keeps its text and its cursor. Enter does not submit the prompt, and Esc does not interrupt the turn. The focus does not stop, pause or delay a running turn.

### The focus key

Ctrl+X S starts the focus on the directory pill. A second Ctrl+X S ends the focus. The key does nothing while the mod draws no statusline.

A mod cannot bind a key, so the statusline setup writes one binding into `keybindings.json` in the config folder of Claude Code. It asks no question for it:

```json
{ "context": "Chat", "bindings": { "ctrl+x s": "command:statusline-focus" } }
```

- Before each write, the setup keeps a copy of the old file: `keybindings.json.before-brain-<time>`.
- When `ctrl+x s` already starts another action, the setup writes no binding and changes none. Its last message names that action and the line that binds the focus key.
- Two bindings do not stop the write, and the last message names each one. A binding of `ctrl+x` alone stops working while the chord Ctrl+X S exists. A binding of `ctrl+x s` in another context stays as it is.
- A `keybindings.json` that is empty, that is not plain JSON, or that has another form than the [keybindings docs](https://code.claude.com/docs/en/keybindings) give gets no binding. A comment or a comma after the last entry is not plain JSON. The file stays as it is, the rest of the setup goes on, and the last message says it.
- One `keybindings.json` serves each project. So "turn the statusline off" removes the binding only when Brain is installed for you in each project (the scope `user`). With Brain installed for one project, the binding stays.
- That removal takes the binding of the setup and no other line. When the setup made the `Chat` block or the file for the binding, they go too. So a start with no file ends with no file.

To bind the key by hand, add the block above to the `bindings` list of `keybindings.json`.

### The focus stops and their keys

The directory pill and the model pill are the two focus stops, in that order. The pill with the focus keeps its colors, and each other pill goes dim.

| Key | What it does |
|---|---|
| Left, Right | Moves the focus to the other focus stop. |
| Enter | Opens the dialog of the pill with the focus. |
| Esc | Ends the focus. |
| Ctrl+X S | Ends the focus. |
| Each other key | Ends the focus and goes on to the prompt. |
| A key with Ctrl or Meta | Ends the focus and goes on to Claude Code. So Ctrl+F is not `f`, and Ctrl+T is not `t`. |

A hint row under the pills shows the keys of the pill with the focus. Each hint shows only while its action can act.

| Pill | Hints |
|---|---|
| Directory pill | `enter` open, `c` copy, `t` truncate, `esc` close, `ctrl+x s` toggle |
| Model pill | `enter` open, `f` fast mode, `esc` close, `ctrl+x s` toggle |

- `c` copies the path of the directory.
- `t` turns the fixed cut of the directory name off, so that the pill shows the full name. The cut comes back by itself 15 to 20 seconds after the key, also when the focus ended. A second `t` before that time puts the cut back at once. `/clear` and a reload of the mod put it back too. `settings.json` does not change. The hint shows while the directory name takes more cells than its cut length.
- With `statuslineDirectoryCut` set to `off`, the key `t` does nothing, and its hint does not show.
- `f` turns fast mode on or off. The hint shows while all of these hold:
  - Claude Code lists fast mode in `/config`.
  - The model of the session is not Haiku.
  - The account can run fast mode, or fast mode is on. So `f` can turn fast mode off also when the account cannot run it.
- The account can run fast mode while its usage credits are on, usage credits are left, and its monthly limit is not reached. The mod reads this from the [account data](#account-data). With no account data, the account counts as able to run fast mode.

### The dialogs

Enter on a pill with the focus opens the one dialog of that pill. The dialog has a title, a description, its controls and a hint row. The keys in a dialog:

- Up and Down move between the items or the controls. When the item or the control of the key does not show whole, the body of the dialog scrolls to it.
- The mouse wheel scrolls the body of the dialog while the pointer is over the dialog. It changes no value and moves no focus.
- Enter applies the dialog with no confirmation. It then closes the dialog, ends the focus and gives the keys back to the prompt.
- Esc closes the dialog. The focus stays on its pill.

The dialog shows in the band above the prompt. Claude Code draws its `[-]` mark beside the band.

- A click on `[-]`, or Ctrl+X Ctrl+A, collapses the band and closes the dialog, as Esc does.
- While the band stays collapsed, Enter opens the dialog in a pane, and the ✕ mark of the pane closes it.
- The mod asks Claude Code for a pane with the rows that the dialog needs, and for 24 rows at least. The Model dialog with FAST MODE needs 26 rows, so the pane shows each row of it.
- When Claude Code does not draw the pane, the dialog closes, as with Esc. The focus stays on its pill, and one line goes to the debug log of Claude Code. A terminal with no place for a pane, or a pane that another plugin holds, can be the cause.
- While the focus is on and the band is collapsed, Claude Code shows its row "plugin panel hidden · ctrl+x ctrl+a or click to show". That key or a click then expands the band again. With the focus off, the mod gives the band nothing, so the row does not show: start the focus first.
- A survey of Claude Code that takes the band acts as a collapse. The dialog closes, and while the survey holds the band, Enter opens the dialog in a pane.

In fullscreen rendering, the dialog in the band has its full form at each window height: the panel, the large title, and each control with its outline or its item boxes. A window of 54 rows or more shows the Model dialog and the Directory dialog whole. In a window with fewer rows, the dialog has three parts:

- The header does not move: the title and the description.
- The footer does not move: the hint row.
- The body between them shows a part of the rows of the controls. A control or an item that does not fit shows in part, cut at a row edge.
- A dim `↑` at the right edge of the body says that rows are above the body. A dim `↓` there says that rows are below it.

The body scrolls in two ways:

- **The keys.** After Up or Down, the body scrolls to the item or the control of the key, row by row, by the fewest rows that show it whole. Left, Right and Space bring their item or control back in the same way, when the wheel moved it out of the body. With the setting `prefersReducedMotion` of Claude Code, the body jumps there in one step.
- **The wheel.** One wheel tick moves the body 2 rows, not past its first row and not past its last row. While the pointer is over the dialog, Claude Code shows its row "↓ 2 more" under the dialog.

The window height sets two limits:

- **The minimum height.** A dialog is never smaller than its header, its footer and its tallest control or item. That is 14 rows for the Model dialog and 12 rows for the Directory dialog. The Model dialog has this height in a window of 42 or 43 rows. At exactly this height the wheel does nothing, and Up and Down scroll the body.
- **A low window.** In a window with fewer rows, the dialog keeps its minimum height and is taller than the band. Claude Code cuts it at the bottom and shows its row "↓ n more" in the last row of the band. The wheel then scrolls the band of Claude Code, 1 row for each tick, as far as the bottom edge of the dialog. Up and Down still move the focus and the body.

In the classic renderer, and in a pane, the dialog takes the first form that fits its rows, with the most space first. A form with fewer rows has no blank rows, or one row for each control and each item. The wheel does not scroll the body there.

The **Directory dialog** has one select with three items. Up and Down stop at the first and the last item.

| Item | What it does |
|---|---|
| Open in Finder | Shows the directory in Finder. |
| Open in Cursor | Opens the directory in Cursor. |
| Copy path | Copies the path of the directory, as `c` does. |

The description of the dialog shows the name of the directory. The statusline font has the letters of a description only for the 94 characters from `!` to `~`. So a name with another character, such as `café`, shows as one line of plain text, and each character of the name shows.

On macOS, Open in Finder does not open a directory with a dotted name, such as `tool.app` or `example.com`: it shows that directory selected in its parent folder. A name is dotted when it has a dot that is not its first and not its last character. The reason is a risk: macOS starts a directory with a name such as `tool.app` as a program. For a folder that git cloned, macOS makes no check first.

The item says what it does. For a directory with a dotted name its description is "Shows the directory in its parent folder." For each other directory it is "Shows the directory in a new Finder window."

An action that fails shows nothing on the screen and writes one line to the debug log of Claude Code.

The **Model dialog** has three segment controls. Left and Right change the value of a control and go round from the last value to the first.

| Control | Values |
|---|---|
| MODEL | Haiku 5.5, Sonnet 5.5, Opus 5.5, Fable 5.2 |
| EFFORT | low, medium, high, xhigh, max |
| FAST MODE | on, off |

- The dialog opens with the model, the effort level and fast mode of the session. The effort level is the one that the model pill shows. A model that is none of the four opens with Opus 5.5.
- In the band in fullscreen rendering, EFFORT and FAST MODE are side by side under MODEL, at each window height. Up and Down move the focus in the order MODEL, EFFORT, FAST MODE. So Down on EFFORT moves the focus to FAST MODE beside it, and Up on FAST MODE moves it back.
- FAST MODE shows only while Claude Code lists fast mode in `/config`. It is disabled while Haiku 5.5 is chosen, and Up and Down skip it.
- FAST MODE is also disabled while fast mode is off and the account cannot run fast mode: its usage credits are off, no usage credits are left, or its monthly limit is reached. With no account data, the account counts as able to run fast mode. While fast mode is on, this rule does not disable FAST MODE, so you can change it to off.
- Enter changes only a value that differs from the session's value, in this order: the model, the effort level, fast mode.
- A new model is also the default model for new sessions.
- A new effort level applies when the session is idle. It adds one line to the transcript and becomes the default effort level of that model, except `max`. The model pill shows the new effort level when it applies.
- Enter changes no fast mode while FAST MODE is disabled.

## Name cuts

Two cuts keep a long name short. Each cut shows the first cells of the name and the mark `…`.

- **The fixed cut** applies to the directory name, the repo name and the branch name. Each name has a switch and a length in cells, by default `on` and 20. The options are `statuslineDirectoryCut`, `statuslineRepoCut` and `statuslineRepoBranchCut`, each with its `CutLength` option, in [Options](#options).
- **The width cut** applies when a row is too wide after the other steps of the layout. It cuts the branch name, and then the directory name, to 8 cells and `…`. A name of 9 cells or fewer stays as it is. The repo name has no width cut.

## When a pill shows a change

A pill draws again when its value changes. Claude Code tells the mod most changes, and the pill then shows the change at once. For each other change, the mod reads its values on a timer.

| Change | When the pill shows it |
|---|---|
| The effort level, after `/effort`, the effort slider, the `/model` picker or a model change | At once, also while a turn runs. |
| The effort level, after Enter in the Model dialog | At once while the session is idle. While a turn runs, at the end of the turn: Claude Code changes the effort level only then. |
| The model, fast mode and the context | At once, when Claude Code tells the mod the change. A change that Claude Code makes itself, such as a fallback model, is not verified: it can take up to 5 seconds. |
| The branch, and the start or the end of a merge, a rebase, a cherry-pick, a revert or a bisect | About 0.6 seconds after the change, in the directory where the session started. In another directory, after up to 5 seconds. |
| A change that Claude Code does not tell the mod | After 5 seconds at most, and the time of the read. |
| A text that follows the clock, such as the time until a usage limit starts again | At most 5 seconds late. |

The timer starts these reads:

- Each 5 seconds: the values of the session, the git facts, and the two conditions that stop the statusline, which are a `statusLine` command of the managed settings and screen reader mode.
- Each minute: the account data.
- Each 5 minutes: the pull request number.

A read draws the pills again only when it finds a new value.

The model pill shows the effort level that the session uses, not the effort level that a command asked for:

- With a limit of the effort level in the settings, the pill shows the effort level that Claude Code set.
- While `CLAUDE_CODE_EFFORT_LEVEL` is set, the pill shows the effort level of that variable.
- After a turn with `ultrathink`, the pill keeps the effort level of that turn until the next turn starts or the effort level changes.
- In a new session with no chosen and no saved effort level, the pill shows `medium` until the first turn. Before that turn, Claude Code does not tell the mod the default effort level of the model. So `medium` can be wrong for a model with another default.

Three cases have their own rules:

- **`/clear`.** The pills stay. The session keeps its directory, its model, its effort level and fast mode, and the pills show them. The context pill shows the context of the new conversation. A cut that the key `t` turned on stays too, and a cut that it turned off is on again.
- **A reload of the mod.** A change of an option in `/config` or in the user settings reloads the mod, and the pills show the new option at once. The focus and a dialog in the band stay. A dialog in a pane closes, and the focus stays on its pill. [Where an option is set](#where-an-option-is-set) has the rule for a settings file of a project.
- **While the mod draws no statusline.** With `statusline` set to `off`, and with `on` on [a Mac with no statusline font](#a-mac-with-no-statusline-font), the mod starts no timer and makes no read. With `on` and the font, the mod draws no statusline while the managed settings name a `statusLine` command, in screen reader mode, and on Claude Code before 2.1.335. In that time it makes one read each 5 seconds, of the two conditions. It makes no other read, it runs no git command, and it asks no address of the account data. When the conditions permit the statusline again, each read starts at once.

## Account data

With `statuslineAccountData` set to `on`, the mod gets the usage and credits figures of the account with the login of Claude Code. It asks these two addresses:

```text
https://api.anthropic.com/api/oauth/usage
https://api.anthropic.com/api/oauth/organizations/<org>/prepaid/credits
```

- The mod asks the usage address one time each 30 minutes and the credits address one time each 5 minutes. After an answer with status 429, it waits 1 hour before it asks that address again.
- All sessions of one config folder share the saved figures and the time of the last request to each address. So they share these rates. The mod keeps this data in the store of the plugin, which Claude Code keeps in the config folder. [The data that the mod keeps](#the-data-that-the-mod-keeps) says what the store holds.
- While the managed settings name a `statusLine` command, in screen reader mode and on Claude Code before 2.1.335, the mod draws no statusline and asks no address.
- Before, the mod kept this data in the file `statusline-account.json` in the data folder of the plugin. The mod does not read or write that file now, and you can remove it.
- The mod never sees the token of the login. Claude Code adds it to the request.
- A session with no login gets no account data. While `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set, the mod asks no address.
- A session with `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` set shows no account data, because the token can belong to another account. Such a session asks no address, and it reads and writes no shared data. It has no usage pills in fast mode, and the progress icon of its model pill shows the 7-day limit of Claude Code, not the weekly limit of the model.
- To stop the requests, set `statuslineAccountData` to `off`.

Two cases of the account data are not tested, because no person with such a seat or key was available for the tests. The text below comes from the docs of Claude Code and from tests with dummy values.

- **A Team or Enterprise seat: not tested.** The login of such a seat probably counts as a login, so the mod asks the two addresses as for each other login. It is not known what the credits address gives to a member with no billing access. An address that answers with a status other than 200 gives no account data. When the account data does not come, the usage credits pill shows only its icon and its label.
- **A Console API key: not tested.** A session with an API key has no login, so the mod asks no address and has no account data. The usage credits pill does not show.

In both cases, with no account data, the usage pills show only the data of Claude Code, and in fast mode no usage pill shows. The progress icon of the model pill shows the 7-day limit of Claude Code, or the robot icon when Claude Code gives no limit. An administrator of a Team or Enterprise plan can also set `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`: the mod then asks no address. With `allowManagedModsOnly` set, the mod does not run, and no statusline shows.

## The data that the mod keeps

The mod keeps its values in two places of Claude Code. A store value stays over sessions. A state value is for one session.

### The two store values

Claude Code keeps the store of the plugin in the config folder. One store is for all projects and all working trees.

| Store value | What it holds | Which sessions use it |
|---|---|---|
| `statuslineAccount` | For each of the two addresses of the [account data](#account-data): the time of the last request, the time until which the mod waits after a status 429, and the time and the figures of the last answer. | All sessions of one config folder, in each project. |
| `statuslinePullRequests` | One entry for each working tree, by the path of its root: the branch, the URL of the remote `origin`, the number of the open pull request or the fact that there is none, and the time of the read. | Each session of that working tree. |

- The store value `statuslineAccount` holds no token and no login handle of Claude Code, no account id and no organization id.
- A session that takes no part in the account data reads and writes no store value `statuslineAccount`. That is a session with no login, a session with `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` set, and a session with `statuslineAccountData` set to `off`.
- A new session shows the pull request number of the entry at once, when the entry has the branch and the remote of the session.
- All sessions of one working tree together run one `git ls-remote` each 5 minutes. One session reads, and each other session takes the number of the entry. So a session that does not read can show an old number for up to 10 minutes.
- A read that fails, such as a read with no network, writes no entry. The number goes in that session only, and each other session keeps the number of the entry. In that session the number comes back when a read gives an answer, or when another session writes a newer entry.
- An entry that is older than 24 hours goes when a session writes an entry.
- The entry holds the URL of `origin` as `$.vcs.detect` of the mods API gives it. Claude Code takes off each part that can be a credential, such as a password or a token. The state value `statuslineRepo` holds the same URL. This is not tested in a real session.
- The mods API gives the store of a plugin to that plugin only. The store is a file in the config folder. It is not tested if a plugin that reads files can read that file.

### The state values that another plugin can read

Each plugin in a session can read each state value of the statusline through the mods API. The values are under the plugin name `brain`.

| State value | What it holds |
|---|---|
| `statuslineSession` | The directory of the session, the model, the effort level, fast mode, the tokens of the context and the size of the context window, and the usage limits that Claude Code gives, with their reset times. |
| `statuslineRepo` | The git facts of the working tree: its root, the branch, the commit, the default branch, the URL of the remote `origin`, a merge or a rebase that is not finished, and the pull request number. |
| `statuslineAccount` | The account figures that the pills draw. The list below has each one. |
| `statuslineHost` | If the managed settings name a `statusLine` command, if screen reader mode is on, if the setting `prefersReducedMotion` is on (`reducedMotion`), the version of Claude Code, the platform, and the switch of a test dialog. |
| `statuslineFocus` | The keyboard focus: the pill with the focus, the open dialog with its chosen values, and the facts that the keys use, such as the directory and the model. For a dialog whose body scrolls, the dialog also holds the first row of its controls that the body shows (`bodyRow`) and, while the body moves, the row that it moves to (`bodyTarget`). The field `band` holds the columns, the rows and the renderer of the band above the prompt. |
| `statuslineSessionDirectoryCut` | The choice of the key `t`: `on` or `off`. |
| `statuslineSessionEnd` | If the mod sent the session-end message. |

The state value `statuslineAccount` holds only what the pills draw:

- For the usage pills `5h` and `7d`: the share used and the reset time.
- The share used of the weekly limit of the model of the session, and of the weekly limit for all models.
- For the usage credits pill: the amount left, the auto reload amount, the amount used this month and the monthly limit, in US dollars.
- The time of each answer.
- Two facts: the usage credits pill shows, and usage credits are off.

It holds no token and no login handle of Claude Code, no account id and no organization id. In a session with no account data it holds the two facts and no figures. Each other state value holds what a plugin can also get from Claude Code, or what the statusline shows.

## Statusline shapes in other scripts

The statusline font holds its shapes at the codes of some real scripts, and the terminal config maps these codes to the font. So in a terminal that is set up, real text in these scripts shows statusline shapes:

- Canadian Aboriginal Syllabics, U+1400 to U+167F: text in Inuktitut, Cree or Ojibwe syllabics.
- Glagolitic, U+2C00 to U+2C5F.
- The first three Coptic letters, capital and small, U+2C80 to U+2C85.
- Early Cyrillic letters of Cyrillic Extended-B, U+A640 to U+A666.
- Runic, U+16A0 to U+16DF.

The last message of the setup says so.

## Known limits of the pills

- **An open task list can cut the statusline.** This occurs in fullscreen rendering, in a low terminal window, while the session is idle. An open task list then takes rows from the statusline. Claude Code cuts the rows from the bottom and gives the mod no signal, so the mod cannot change its layout. Ctrl+T hides the task list, and the statusline shows in full again. The cut also ends about 1 second after the last task is done.
- **The heights of that cut are measured on Claude Code 2.1.334 only.** With 3 tasks, a statusline of two pill rows loses rows below a window height of 28 rows. With 6 tasks or more, it loses rows below a height of 34 rows. A long task list in a low window can hide the full statusline.
- **The pull request number needs a `merge` ref on GitHub.** The repo pill shows the number only for a pull request that has this ref. An open pull request with a conflict can have no `merge` ref, and then no number shows. A merged pull request shows no number.
- **No number shows without an answer of GitHub.** A project that is not on GitHub shows no number. A read that fails, such as a read with no network, shows no number in that session.
- **The mod cannot take back a session-end message that waits for the agent.** When a compaction comes first, the message can get to the agent after the compaction. It then has the figures of the context before the compaction. The message gives the figures of the moment when the mod made it. So the agent can see that they are old.
- **Anthropic does not document the two addresses of the account data.** An address can change or refuse a request with no notice. The pills then show the saved figures until they are old, and after that they act as with no account data.
- **A Team or Enterprise plan, and a machine with managed settings: not tested.** By the docs of Claude Code, its built-in guard for mods loads there. Some hooks of the mod then do not run. A change of the branch then shows after up to 5 seconds, not after about 0.6 seconds. After a compaction, the mod does not send the session-end message a second time.
- **A later version of Claude Code can change the statusline.** The tests run on 2.1.335. The statusline uses some behavior that the docs of Claude Code do not promise. An example is the count of rows that the statusline gets.
- **The first moment of a session with the switch in a settings file of a project.** The mod reads the settings files of the project at the start of the session. Until that read ends, it does not note a change that Claude Code tells it. So the model pill can show the saved effort level, or `medium`, until the next change of the effort level. It is not tested if the mod then gets the changes of git from Claude Code. Without them, a change of the branch shows after up to 5 seconds.
- **The check of the statusline font reads a record, not the font file.** [A Mac with no statusline font](#a-mac-with-no-statusline-font) has its limits.
- A person has not yet checked the look of the pills in iTerm2.

## Known limits of the focus and the dialogs

- The setup binds Ctrl+X S for each project of the config folder. In a project with no Brain, no mod answers the key, and Claude Code shows "Unknown command: /statusline-focus". In a project that has Brain with the statusline off, the key does nothing.
- Claude Code draws the `[-]` mark of the band beside each dialog, and a collapse closes the dialog. The mark goes when Claude Code gives a way to hide it.
- The corners of a dialog are pictures. They need a terminal with kitty graphics, which Ghostty and iTerm2 have. In a terminal with no kitty graphics, the corners are blank cells.
- Claude Code refuses a tree with more than 2 MiB (2,097,152 bytes) of picture data. The four corners take 24,320 bytes. The only other picture is the chosen item with the cursor of a multi select, at most 1,500,000 bytes. In a window wider than about 250 columns, that item has its white line on its two sides only.
- The fit of each line to the pixels is tuned for a 2x display, a 16 pt font and `adjust-font-baseline = -1` in Ghostty. At another scale or size, a line can fall on part of a pixel and look soft. The pink fills stay closed on a 1x display. Other font sizes are not verified.
- The shapes follow the rules of Ghostty for the place of a glyph. iTerm2 can place them in another way.
- Keys that arrive in one write, such as a paste, do not reach the statusline and act in the prompt. In a terminal with the legacy key encoding, Esc and a key less than 50 ms after it join as one key. The question dialog of Claude Code hides the statusline and takes the keys.
- In the classic renderer, in a window of fewer than about 20 rows, the dialog takes a form with no blank rows, or one row for each control and each item. It then has no spaces between its parts and no large title. In fullscreen rendering these forms do not show.
- The dialog with a body that scrolls is for fullscreen rendering only. The classic renderer gets no wheel, because Claude Code turns on no mouse there. The pane scrolls by itself, as one unit with no fixed header.
- The row "↓ 2 more" of Claude Code shows under a dialog whose body scrolls, while the pointer is over the dialog. In a low window its row "↓ n more" shows all the time, in the place of a row of the dialog. The count is a count of rows of Claude Code, not of the rows above or below the body.
- The first wheel tick in the other direction moves nothing: Claude Code does not tell the mod of that tick. This holds for the body, and for the scroll of Claude Code in a low window.
- Where the band has exactly the minimum height of the dialog, the wheel does nothing.
- In a low window two things scroll, and nothing ties them: the keys move the body, and the wheel scrolls the band of Claude Code. The dialog can open with no value on the screen. In a window of 30 rows the first value of the Model dialog shows after 2 wheel ticks. In a window of 24 rows only the top edge, the title and the description show at the start; that is counted, not run.
- A cut in the first or the last row of the body can break a shape, and each step of a scroll by a key shows a cut.
- Not verified for the dialog with a body that scrolls: a change of the window height alone while the dialog is open, a window with an odd count of rows, and a real mouse or trackpad.
- In a pane of fewer than 66 columns, the description of the Model dialog takes two lines. The dialog then needs one more row than the pane has, and its last row does not show.
- A line of plain text in a dialog counts one cell for each character. So each character that takes two cells, such as a Chinese, Japanese or Korean character, makes that line one cell longer than the dialog.
- A dialog title other than "Model" and "Directory" shows as plain bold text.
- The model list holds four fixed names. With another provider, a name can start another model.
- A person has not yet checked the look of the focus and the dialogs in each terminal.

<!-- brain:statusline-options:start -->
## Options

<!-- Generated by `bun run statusline:options` from `mod/statusline/options.ts`. Edit the option table there, then run the command. -->

Set an option in `/config`, or in `settings.json` under `pluginConfigs["brain@acmelabs"].options`. An option that `settings.json` does not have uses its default. A change in `/config` or in the user settings reloads the mod, so it shows at once. A change in a settings file of a project shows from the next session.

While `statuslineAllOptions` is `off`, `/config` shows only the 5 main options. The other options still work.

Each option has one of three kinds:

- A pick takes one value from a fixed list.
- A free text takes a text. An icon option takes a name or a code from the [Nerd Fonts cheat sheet](https://www.nerdfonts.com/cheat-sheet), or `none`.
- A number takes a number. `/config` sets no lower and no upper limit.

### Main options

#### `statusline`

Title in `/config`: Statusline. Kind: pick. `/config` shows it also while `statuslineAllOptions` is `off`.

Turns the statusline of Brain on or off. With `on`, the mod draws the statusline under the prompt box of Claude Code. With `off`, the mod draws nothing. The statusline needs the statusline font, so the statusline setup of setup-brain builds the font first and then sets this option to `on`. The setup writes the option into the settings file of the scope where Brain is installed: the user settings, or `.claude/settings.json` or `.claude/settings.local.json` of a project. A value in a settings file of a project applies in that project only, and a change there shows from the next session. With `on`, the statusline shows in the place of a `statusLine` command of your own, and that command does not change. With `on`, the mod still draws nothing in four cases: the statusline font is not set up on this Mac, an administrator set a `statusLine` command in the managed settings, in screen reader mode, and on Claude Code before 2.1.335. With `on` and no font, the session shows one line that names `/setup-brain`. The default is `off`. When `settings.json` does not have this option, the mod uses the default. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineAccountData`

Title in `/config`: Statusline account data. Kind: pick. `/config` shows it also while `statuslineAllOptions` is `off`.

Lets the mod get the account data: the usage and usage credits figures of your Anthropic account. With `on`, the mod asks Anthropic with the login of Claude Code: for the usage figures every 30 minutes, and for the usage credits every 5 minutes. With `off`, the mod sends no request, and the pills act as with no account data at once. With `on`, the pills act as with no account data when the saved account data gets old: after 2 hours for the usage credits, after 9 hours for the usage figures. In a session with the variable `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` set, the mod also sends no request, and the pills act as with no account data: that token can belong to another account. With no account data, the usage credits pill shows only its icon and its label. The progress icon of the model pill then shows the 7-day limit that Claude Code gives. In fast mode no usage pill then shows. This option works only while `statusline` is `on`. The default is `on`. When `settings.json` does not have this option, the mod uses the default. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslinePullRequest`

Title in `/config`: Statusline pull request. Kind: pick. `/config` shows it also while `statuslineAllOptions` is `off`.

Lets the repo pill show the number of the open pull request of the branch. With `on`, the mod reads the pull requests of the project on GitHub with `git ls-remote`: at the session start, when the branch changes, and every 5 minutes. With `off`, the mod does not read them and shows no number. A project that is not on GitHub shows no number. The default is `on`. When `settings.json` does not have this option, the mod uses the default. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineSessionEndMessage`

Title in `/config`: Statusline session-end message. Kind: pick. `/config` shows it also while `statuslineAllOptions` is `off`.

Lets the mod send the session-end message. With `on`, the mod sends a message to the main agent when the context pill gets to the level critical. The message tells the agent to prepare the end of the session. Nothing shows on the screen. With `off`, the mod sends no message. This option works only while `statusline` is `on`. The default is `on`. When `settings.json` does not have this option, the mod uses the default. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineAllOptions`

Title in `/config`: Statusline all options. Kind: pick. `/config` shows it also while `statuslineAllOptions` is `off`.

Shows each statusline option in `/config`. With `off`, `/config` shows only the 5 main options: `statusline`, `statuslineAccountData`, `statuslinePullRequest`, `statuslineSessionEndMessage` and this option. With `on`, `/config` shows all 85 options. A hidden option still works: the mod reads it from `settings.json`, and `/config` still sets it by its key. The search of `/config` does not find a hidden option. The default is `off`. When `settings.json` does not have this option, the mod uses the default. A value that is not in the list gives the default. The session then shows one line that names the option.

### Directory pill

#### `statuslineDirectory`

Title in `/config`: Statusline directory. Kind: pick.

Shows the directory pill: the name of the directory that the session works in. With `on`, the directory pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineDirectoryIcon`

Title in `/config`: Statusline directory icon. Kind: free text.

The icon at the start of the directory pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-md-folder_outline`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineDirectoryLabel`

Title in `/config`: Statusline directory label. Kind: free text.

The label of the directory pill: a text after its icon and before the name of the directory. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineDirectoryCut`

Title in `/config`: Statusline directory cut. Kind: pick.

Turns the fixed cut of the name of the directory in the directory pill on or off. The fixed cut limits the name to the length that `statuslineDirectoryCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. With `on` and with `off`, the width cut can still cut the name in a row that is too wide for the terminal. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option changes how the name shows. The logic of the pill still decides if the name shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineDirectoryCutLength`

Title in `/config`: Statusline directory cut length. Kind: number.

The length of the fixed cut of the name of the directory in the directory pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineDirectoryCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name further: it keeps at least 8 cells and `…`, or one cell less before a character that takes two cells. While `statuslineDirectoryCut` is `off`, this option changes nothing. The default is `20`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number from 0 to below 9 counts as 9. A number that is not a whole number counts as the whole number below it. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Repo pill

#### `statuslineRepo`

Title in `/config`: Statusline repo. Kind: pick.

Shows the repo pill: the project on its host and the branch. Its icon shows the state of the working tree. With `on`, the repo pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineRepoIconMain`

Title in `/config`: Statusline repo icon main. Kind: free text.

The icon of the repo pill while the main branch is checked out. With `host`, the mod shows the GitHub logo for a project on GitHub, and the git logo for a project on another host. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `host`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconBranch`

Title in `/config`: Statusline repo icon branch. Kind: free text.

The icon of the repo pill while a branch that is not the main branch is checked out. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_branch`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconWorktree`

Title in `/config`: Statusline repo icon worktree. Kind: free text.

The icon of the repo pill while the session works in a linked worktree of git. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-cod-worktree_small`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconDetached`

Title in `/config`: Statusline repo icon detached. Kind: free text.

The icon of the repo pill while HEAD is on a commit and not on a branch (a detached HEAD). The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_commit`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconMerge`

Title in `/config`: Statusline repo icon merge. Kind: free text.

The icon of the repo pill while a merge is not finished. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_merge`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconRebase`

Title in `/config`: Statusline repo icon rebase. Kind: free text.

The icon of the repo pill while a rebase is not finished. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_compare`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconBisect`

Title in `/config`: Statusline repo icon bisect. Kind: free text.

The icon of the repo pill while a bisect is not finished. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_compare`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoIconCherryPickRevert`

Title in `/config`: Statusline repo icon cherry-pick or revert. Kind: free text.

The icon of the repo pill while a cherry-pick or a revert is not finished. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `nf-dev-git_commit`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoLabel`

Title in `/config`: Statusline repo label. Kind: free text.

The label of the repo pill: a text after its icon and before the name of the project. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoCut`

Title in `/config`: Statusline repo cut. Kind: pick.

Turns the fixed cut of the name of the project in the repo pill on or off. The fixed cut limits the name to the length that `statuslineRepoCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. The width cut does not cut the name of the project, so with `off` the mod does not cut this name. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option changes how the name shows. The logic of the pill still decides if the name shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineRepoCutLength`

Title in `/config`: Statusline repo cut length. Kind: number.

The length of the fixed cut of the name of the project in the repo pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineRepoCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name of the directory and the name of the branch further, but not the name of the project. While `statuslineRepoCut` is `off`, this option changes nothing. The default is `20`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number from 0 to below 9 counts as 9. A number that is not a whole number counts as the whole number below it. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Repo pill, branch segment

#### `statuslineRepoBranch`

Title in `/config`: Statusline repo branch. Kind: pick.

Shows the branch segment of the repo pill: the name of the branch. With `on`, the branch segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineRepoBranchIcon`

Title in `/config`: Statusline repo branch icon. Kind: free text.

The icon at the start of the branch segment of the repo pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoBranchLabel`

Title in `/config`: Statusline repo branch label. Kind: free text.

The label of the branch segment of the repo pill: a text after its icon and before the name of the branch. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineRepoBranchCut`

Title in `/config`: Statusline repo branch cut. Kind: pick.

Turns the fixed cut of the name of the branch in the branch segment of the repo pill on or off. The fixed cut limits the name to the length that `statuslineRepoBranchCutLength` sets. With `on`, a name that takes more cells than that length shows its first cells and the mark `…`. A name that does not take more cells shows in full. With `off`, the fixed cut does not cut the name. With `on` and with `off`, the width cut can still cut the name in a row that is too wide for the terminal. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option changes how the name shows. The logic of the pill still decides if the name shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineRepoBranchCutLength`

Title in `/config`: Statusline repo branch cut length. Kind: number.

The length of the fixed cut of the name of the branch in the branch segment of the repo pill. The unit is cells: the character places of the terminal. Most characters take one cell, and a wide character, such as an emoji, takes two cells. While `statuslineRepoBranchCut` is `on`, a name that takes more cells than this length shows its first cells and the mark `…`. The mark takes one cell, and the name and the mark together take this length. With the default, a name of 21 cells shows its first 19 cells and `…`. The cut does not split a character that takes two cells, so the name and the mark can take one cell less than this length. The least length is 9 cells. In a row that is too wide for the terminal, the width cut can cut the name further: it keeps at least 8 cells and `…`, or one cell less before a character that takes two cells. While `statuslineRepoBranchCut` is `off`, this option changes nothing. The default is `20`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number from 0 to below 9 counts as 9. A number that is not a whole number counts as the whole number below it. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Model pill

#### `statuslineModel`

Title in `/config`: Statusline model. Kind: pick.

Shows the model pill: the model that answers and its effort level. With `on`, the model pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineModelIcon`

Title in `/config`: Statusline model icon. Kind: free text.

The icon at the start of the model pill. With `progress`, the pill shows the progress icon, which fills as the weekly limit of the model is used. When no limit data is there, the robot icon shows in its place. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineModelLabel`

Title in `/config`: Statusline model label. Kind: free text.

The label of the model pill: a text after its icon and before the name of the model. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Model pill, effort segment

#### `statuslineModelEffort`

Title in `/config`: Statusline model effort. Kind: pick.

Shows the effort segment of the model pill: the effort level of the model, such as `high`. With `on`, the effort segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineModelEffortIcon`

Title in `/config`: Statusline model effort icon. Kind: free text.

The icon at the start of the effort segment of the model pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineModelEffortLabel`

Title in `/config`: Statusline model effort label. Kind: free text.

The label of the effort segment of the model pill: a text after its icon and before the effort level. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Model pill, fast segment

#### `statuslineModelFast`

Title in `/config`: Statusline model fast. Kind: pick.

Shows the fast segment of the model pill while fast mode is on. The fast segment has no data of its own: it shows only its icon and its label. With `on`, the fast segment shows while fast mode is on and the segment has an icon or a label. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineModelFastIcon`

Title in `/config`: Statusline model fast icon. Kind: free text.

The icon of the fast segment of the model pill. The fast segment shows only while fast mode is on. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineModelFastLabel`

Title in `/config`: Statusline model fast label. Kind: free text.

The label of the fast segment of the model pill: the text that shows while fast mode is on. With `none` and no icon, the fast segment does not show. The value is a text. `none` shows no label. The default is `fast`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Context pill

#### `statuslineContext`

Title in `/config`: Statusline context. Kind: pick.

Shows the context pill: how full the context window is. Its level tells you when to start a new session or to use `/clear`. With `on`, the context pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineContextIcon`

Title in `/config`: Statusline context icon. Kind: free text.

The icon at the start of the context pill. With `progress`, the pill shows the progress icon, which fills as the context window fills. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineContextLabel`

Title in `/config`: Statusline context label. Kind: free text.

The label of the context pill: a text after its icon and before its progress bar. The value is a text. `none` shows no label. The default is `ctx`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineContextProgressBar`

Title in `/config`: Statusline context progress bar. Kind: pick.

Shows the progress bar of the context pill: the tokens in the context against the full context window. With `on`, the progress bar shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineContextProgressValue`

Title in `/config`: Statusline context progress value. Kind: pick.

The progress value of the context pill: the text after its progress bar. With `units`, it shows the tokens in the context and the size of the context window, such as `460k/1M`. With `percentage`, it shows the share of the context window that is used, such as `46%`. With `none`, it shows no progress value. The default is `units`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

### Context pill, limits

#### `statuslineContextLargeWindowWarningTokens`

Title in `/config`: Statusline context large window warning tokens. Kind: number.

The token limit from which the context pill gets the level warning. The unit is tokens in the context. This limit is for a large context window. For a small window, `statuslineContextSmallWindowWarningPercent` sets the limit as a percent of the window. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window of 400K tokens or more, and the percent limit decides for a smaller window. For example, a window of 1M tokens gets the level warning at 200K tokens, and a window of 200K tokens gets it at 100K tokens. The default is `200000`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. When this limit is above `statuslineContextLargeWindowCriticalTokens`, it takes the value of that limit, so the pill goes from good to critical. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineContextLargeWindowCriticalTokens`

Title in `/config`: Statusline context large window critical tokens. Kind: number.

The token limit from which the context pill gets the level critical. The unit is tokens in the context. This limit is for a large context window. For a small window, `statuslineContextSmallWindowCriticalPercent` sets the limit as a percent of the window. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window of 500K tokens or more, and the percent limit decides for a smaller window. For example, a window of 1M tokens gets the level critical at 400K tokens, and a window of 200K tokens gets it at 160K tokens. At the level critical the mod also sends the session-end message, while `statuslineSessionEndMessage` is `on`. The default is `400000`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. When `statuslineContextLargeWindowWarningTokens` is above this limit, the warning limit takes the value of this limit. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineContextSmallWindowWarningPercent`

Title in `/config`: Statusline context small window warning percent. Kind: number.

The percent limit from which the context pill gets the level warning. The unit is percent of the context window: a number from 0 to 100. This limit is for a small context window. For a large window, `statuslineContextLargeWindowWarningTokens` sets the limit as a token count. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window smaller than 400K tokens, and the token limit decides for a larger window. For example, a window of 200K tokens gets the level warning at 100K tokens, which is 50% of the window. The default is `50`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. When this limit is above `statuslineContextSmallWindowCriticalPercent`, it takes the value of that limit, so the pill goes from good to critical. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineContextSmallWindowCriticalPercent`

Title in `/config`: Statusline context small window critical percent. Kind: number.

The percent limit from which the context pill gets the level critical. The unit is percent of the context window: a number from 0 to 100. This limit is for a small context window. For a large window, `statuslineContextLargeWindowCriticalTokens` sets the limit as a token count. For each level, the limit that the context gets to first decides. With the defaults, this limit decides for a window smaller than 500K tokens, and the token limit decides for a larger window. For example, a window of 200K tokens gets the level critical at 160K tokens, which is 80% of the window. At the level critical the mod also sends the session-end message, while `statuslineSessionEndMessage` is `on`. The default is `80`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. When `statuslineContextSmallWindowWarningPercent` is above this limit, the warning limit takes the value of this limit. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage pill 5h

#### `statuslineUsage5h`

Title in `/config`: Statusline usage 5h. Kind: pick.

Shows the usage pill `5h`: how much of the 5-hour usage limit of your plan is used. It shows only for an account that has this limit. With `on`, the usage pill `5h` shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage5hIcon`

Title in `/config`: Statusline usage 5h icon. Kind: free text.

The icon at the start of the usage pill `5h`. With `progress`, the pill shows the progress icon, which fills as the 5-hour usage limit is used. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage5hLabel`

Title in `/config`: Statusline usage 5h label. Kind: free text.

The label of the usage pill `5h`: a text after its icon and before its progress bar. The value is a text. `none` shows no label. The default is `5h`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage5hProgressBar`

Title in `/config`: Statusline usage 5h progress bar. Kind: pick.

Shows the progress bar of the usage pill `5h`: how much of the 5-hour usage limit is used. With `on`, the progress bar shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage5hProgressValue`

Title in `/config`: Statusline usage 5h progress value. Kind: pick.

The progress value of the usage pill `5h`: the text after its progress bar. With `percentage`, it shows the share of the 5-hour usage limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value. The default is `percentage`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

### Usage pill 5h, reset segment

#### `statuslineUsage5hReset`

Title in `/config`: Statusline usage 5h reset. Kind: pick.

Shows the reset segment of the usage pill `5h`: the time until the 5-hour usage limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage5hResetIcon`

Title in `/config`: Statusline usage 5h reset icon. Kind: free text.

The icon at the start of the reset segment of the usage pill `5h`. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage5hResetLabel`

Title in `/config`: Statusline usage 5h reset label. Kind: free text.

The label of the reset segment of the usage pill `5h`: a text after its icon and before the time. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage pill 5h, limit

#### `statuslineUsage5hWarningPercent`

Title in `/config`: Statusline usage 5h warning percent. Kind: number.

The limit from which the usage pill `5h` gets the level warning. The unit is percent of the 5-hour usage limit: a number from 0 to 100. The usage pill `5h` has no level critical. The default is `75`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage pill 7d

#### `statuslineUsage7d`

Title in `/config`: Statusline usage 7d. Kind: pick.

Shows the usage pill `7d`: how much of the 7-day usage limit of your plan is used. With `on`, the usage pill `7d` shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage7dIcon`

Title in `/config`: Statusline usage 7d icon. Kind: free text.

The icon at the start of the usage pill `7d`. With `progress`, the pill shows the progress icon, which fills as the 7-day usage limit is used. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage7dLabel`

Title in `/config`: Statusline usage 7d label. Kind: free text.

The label of the usage pill `7d`: a text after its icon and before its progress bar. The value is a text. `none` shows no label. The default is `7d`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage7dProgressBar`

Title in `/config`: Statusline usage 7d progress bar. Kind: pick.

Shows the progress bar of the usage pill `7d`: how much of the 7-day usage limit is used. With `on`, the progress bar shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage7dProgressValue`

Title in `/config`: Statusline usage 7d progress value. Kind: pick.

The progress value of the usage pill `7d`: the text after its progress bar. With `percentage`, it shows the share of the 7-day usage limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value. The default is `percentage`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

### Usage pill 7d, reset segment

#### `statuslineUsage7dReset`

Title in `/config`: Statusline usage 7d reset. Kind: pick.

Shows the reset segment of the usage pill `7d`: the time until the 7-day usage limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsage7dResetIcon`

Title in `/config`: Statusline usage 7d reset icon. Kind: free text.

The icon at the start of the reset segment of the usage pill `7d`. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsage7dResetLabel`

Title in `/config`: Statusline usage 7d reset label. Kind: free text.

The label of the reset segment of the usage pill `7d`: a text after its icon and before the time. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage pill 7d, limit

#### `statuslineUsage7dWarningPercent`

Title in `/config`: Statusline usage 7d warning percent. Kind: number.

The limit from which the usage pill `7d` gets the level warning. The unit is percent of the 7-day usage limit: a number from 0 to 100. The usage pill `7d` has no level critical. The default is `75`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Spend pill

#### `statuslineUsageSpend`

Title in `/config`: Statusline usage spend. Kind: pick.

Shows the spend pill, the usage pill with the label `spend`: how much of the spend limit is used. It shows only when Claude Code gives a spend limit, for example for an account behind a gateway. With `on`, the spend pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageSpendIcon`

Title in `/config`: Statusline usage spend icon. Kind: free text.

The icon at the start of the spend pill. With `progress`, the pill shows the progress icon, which fills as the spend limit is used. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageSpendLabel`

Title in `/config`: Statusline usage spend label. Kind: free text.

The label of the spend pill: a text after its icon and before its progress bar. The value is a text. `none` shows no label. The default is `spend`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageSpendProgressBar`

Title in `/config`: Statusline usage spend progress bar. Kind: pick.

Shows the progress bar of the spend pill: how much of the spend limit is used. With `on`, the progress bar shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageSpendProgressValue`

Title in `/config`: Statusline usage spend progress value. Kind: pick.

The progress value of the spend pill: the text after its progress bar. With `percentage`, it shows the share of the spend limit that is used, such as `42%`. With `none`, it shows no progress value. Claude Code gives only a share for this limit, so this option has no `units` value. The default is `percentage`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

### Spend pill, reset segment

#### `statuslineUsageSpendReset`

Title in `/config`: Statusline usage spend reset. Kind: pick.

Shows the reset segment of the spend pill: the time until the spend limit starts again, such as `2h 5m`. With `on`, the reset segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageSpendResetIcon`

Title in `/config`: Statusline usage spend reset icon. Kind: free text.

The icon at the start of the reset segment of the spend pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageSpendResetLabel`

Title in `/config`: Statusline usage spend reset label. Kind: free text.

The label of the reset segment of the spend pill: a text after its icon and before the time. The value is a text. `none` shows no label. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Spend pill, limit

#### `statuslineUsageSpendWarningPercent`

Title in `/config`: Statusline usage spend warning percent. Kind: number.

The limit from which the spend pill gets the level warning. The unit is percent of the spend limit: a number from 0 to 100. The spend pill has no level critical. The default is `75`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage credits pill

#### `statuslineUsageCredits`

Title in `/config`: Statusline usage credits. Kind: pick.

Shows the usage credits pill: the usage credits of your account, used this month against the money that the account can spend. It does not show while the config file of Claude Code says that extra usage is off. It also does not show with no login to an Anthropic account. With `on`, the usage credits pill shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageCreditsIcon`

Title in `/config`: Statusline usage credits icon. Kind: free text.

The icon at the start of the usage credits pill. With `progress`, the pill shows the progress icon while it has a progress bar, and the check icon while it has none. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `progress`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `host` is not a value of this option: it gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageCreditsLabel`

Title in `/config`: Statusline usage credits label. Kind: free text.

The label of the usage credits pill: a text after its icon and before its progress bar. The value is a text. `none` shows no label. The default is `credits`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageCreditsProgressBar`

Title in `/config`: Statusline usage credits progress bar. Kind: pick.

Shows the progress bar of the usage credits pill: the money used this month against the money that the account can spend. The money that the account can spend is the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. With auto reload on and no monthly spend limit, the pill has no progress bar. With `on`, the progress bar shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageCreditsProgressValue`

Title in `/config`: Statusline usage credits progress value. Kind: pick.

The progress value of the usage credits pill: the text after its progress bar. With `units`, it shows the money used and the money that the account can spend, in US dollars, such as `$12/$50`. With `percentage`, it shows the share that is used, such as `24%`. With `none`, it shows no progress value. The default is `units`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

### Usage credits pill, total segment

#### `statuslineUsageCreditsTotal`

Title in `/config`: Statusline usage credits total. Kind: pick.

Shows the total segment of the usage credits pill: the credits that are left on the account, such as `$38`. It does not show when the progress bar is all the credits, because the progress value then shows them. With `on`, the total segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageCreditsTotalIcon`

Title in `/config`: Statusline usage credits total icon. Kind: free text.

The icon at the start of the total segment of the usage credits pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageCreditsTotalLabel`

Title in `/config`: Statusline usage credits total label. Kind: free text.

The label of the total segment of the usage credits pill: a text after its icon and before the amount. The value is a text. `none` shows no label. The default is `total`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage credits pill, reloads segment

#### `statuslineUsageCreditsReloads`

Title in `/config`: Statusline usage credits reloads. Kind: pick.

Shows the reloads segment of the usage credits pill: the amount of one auto reload, such as `$25`, while auto reload is on. With `on`, the reloads segment shows. With `off`, it does not show. The default is `on`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A value that is not in the list gives the default. The session then shows one line that names the option.

#### `statuslineUsageCreditsReloadsIcon`

Title in `/config`: Statusline usage credits reloads icon. Kind: free text.

The icon at the start of the reloads segment of the usage credits pill. The value is the name of an icon in the Nerd Fonts cheat sheet, with its `nf-` prefix, such as `nf-dev-git_branch`. It can also be the code of the icon in the cheat sheet: 4 or 5 hex digits, with or without `U+` or `0x`, such as `e725`. `none` shows no icon. The default is `none`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. An empty text, or a name or code that the Nerd Fonts list does not have, gives the default. A code that your statusline font does not have also gives the default. `progress` and `host` are not values of this option: each gives the default. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageCreditsReloadsLabel`

Title in `/config`: Statusline usage credits reloads label. Kind: free text.

The label of the reloads segment of the usage credits pill: a text after its icon and before the amount. The value is a text. `none` shows no label. The default is `reloads`. When `settings.json` does not have this option, the mod uses the default. This option only permits what it names. The logic of the pill still decides if it shows. A number or a list in the place of a text stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

### Usage credits pill, limits

#### `statuslineUsageCreditsWarningPercent`

Title in `/config`: Statusline usage credits warning percent. Kind: number.

The limit from which the usage credits pill gets the level warning. The unit is percent of the money that the account can spend this month: the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. It is a number from 0 to 100. The default is `75`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. When this limit is above `statuslineUsageCreditsCriticalPercent`, it takes the value of that limit, so the pill goes from good to critical. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.

#### `statuslineUsageCreditsCriticalPercent`

Title in `/config`: Statusline usage credits critical percent. Kind: number.

The limit from which the usage credits pill gets the level critical. The unit is percent of the money that the account can spend this month: the monthly spend limit. With auto reload off, it is all the credits when they are less than that limit, or when the account has no limit. It is a number from 0 to 100. The default is `90`. When `settings.json` does not have this option, the mod uses the default. A number below 0 gives the default. A number above 100 counts as 100. When `statuslineUsageCreditsWarningPercent` is above this limit, the warning limit takes the value of this limit. A text in the place of a number stops the full Brain mod at the next session start. Only a hand edit of `settings.json` can store such a value, because `/config` refuses it.
<!-- brain:statusline-options:end -->
