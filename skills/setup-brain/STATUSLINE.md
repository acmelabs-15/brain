# Statusline setup

The statusline is the row of pills that the Brain mod draws under the prompt box of Claude Code. It needs the statusline font `Brain`, which this setup builds on the person's machine. It also needs a terminal that maps the codes of the statusline to that font. The setup configures Ghostty and iTerm2, on macOS.

**Questions.** Keep ask-user-question loaded, and read its [Claude Code reference](../ask-user-question/references/claude-code.md) before the first question. This file gives each question of the setup: its text and its options, each option with its description. The questions are short on purpose. Use each text and each option label word for word, and add no sentence and no recommendation. Ask no other question. The yes to the offer of setup-brain, or the request itself, covers each write, each download and each change of the steps below. The last message tells the person each thing that changed.

**Commands.** Each script prints one JSON answer. Read its `result` and its `message` before the next step. In each command, put the plugin folder in place of `${CLAUDE_PLUGIN_ROOT}` and the plugin data folder in place of `${CLAUDE_PLUGIN_DATA}`. The main skill gives both paths; the shell does not have them. Run each command in the project folder, where the session started: `settings.ts` finds the project by its working folder. Write each path outside the repo with `$HOME`, not `~`: the shell does not expand `~` inside quotes.

## Branches

| Request | Steps |
|---|---|
| A yes to the offer of setup-brain | 3 to 7. Steps 1 and 2 are the two commands that setup-brain ran before the offer: use their answers. |
| Set up the statusline | 1 to 7 |
| Build the statusline font again, after a Brain update or for a new Nerd Fonts release | 1, 5, 6 and 7, with the changes in "Build again" |
| Turn the statusline off | 1, then "Turn off" |
| A question about one option | "Options" only |

A branch is complete when the person has its last message, or a stop with its reason and the list of each file that changed and each app that the setup installed up to the stop.

## 1. Checks

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/checks.ts"
```

The checks are the host, the Claude Code version (2.1.335 or newer) and the platform (macOS). On `stop`, give the person the `message` and stop. The branch "Turn off" changes only files of Claude Code, so for it only a failed `host` check stops.

## 2. The settings read

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" read --data-dir "${CLAUDE_PLUGIN_DATA}"
```

On `no-install` or `error`, give the person the `message` and stop. Else the answer has:

- `install`: the `scope` where Brain is installed for this project, and the settings `file` of that scope. Step 6 writes the switch of the statusline into that file.
- `entries`: each `statusLine` entry of the settings of Claude Code, with its `scope`. A `statusLine` entry is a statusline of the person's own, or of an administrator.

## 3. A statusline of the person's own

Use the first case that applies to `entries`:

- **An entry of scope `managed`:** an administrator set a statusline, and the Brain statusline does not draw over it. Tell the person so, ask nothing, and stop.
- **An entry of scope `user`, `project` or `local`:** ask this one question, also for more than one entry. On a no, stop: nothing changed.
  - Question: `You already have a statusline. Show the Brain statusline in its place here?`
  - `Yes`: "Yours is not removed. It shows where the Brain statusline is off."
  - `No`: "Nothing changes."
- **No entry:** go to step 4.

Each `statusLine` entry stays as it is. The Brain statusline draws over it in the projects where the Brain statusline is on.

## 4. Terminals

The setup configures only a terminal that the person picks. Ask this question in each run of this step:

- Question: `Which terminal do you use for Claude Code?`
- `Ghostty`: "The setup adds font lines to your Ghostty config."
- `iTerm2`: "The setup adds one iTerm2 profile for the statusline."
- `Both`: "The setup configures the two."

An answer that names neither Ghostty nor iTerm2 picks no terminal. Then say that this version configures only Ghostty and iTerm2, and stop: the setup does not enable the statusline.

**The check.** Look for the app of each picked terminal, and of no other terminal. One path that exists is enough:

```
ls -d /Applications/Ghostty.app "$HOME/Applications/Ghostty.app"
ls -d /Applications/iTerm.app "$HOME/Applications/iTerm.app"
```

**A picked terminal with no app.** The setup can install the app with Homebrew. Look for Homebrew:

```
command -v brew
```

**With Homebrew,** ask this one question for that terminal, with `Ghostty` or `iTerm2` in place of `<app>`. On a yes, run the command of the app, then the check of that terminal again. On a no, drop that terminal: the setup does not configure it.

- Question: `<app> is not installed. Install it with Homebrew?`
- `Yes`: "Runs" and the command of the app, such as "Runs `brew install --cask ghostty`."
- `No`: "The setup does not configure <app>."

```
brew install --cask ghostty
brew install --cask iterm2
```

**With no Homebrew,** ask no install question. Drop that terminal, and give the person the download page of the app. The page of Ghostty is `https://ghostty.org/download`, and the page of iTerm2 is `https://iterm2.com/downloads.html`.

**A picked iTerm2 that has its app.** Read its profiles:

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/iterm2.ts" profiles
```

Keep the `guid` of the profile with `isDefault` for step 6, unless the person named another profile. An `error` means that iTerm2 has no settings file, because it never ran. Then drop iTerm2, and tell the person to open iTerm2 one time and to say "set up the statusline" again.

Go on with the picked terminals that are left. When none is left, tell the person each dropped terminal and why, and stop: the setup does not enable the statusline.

The config file of each terminal:

| Terminal | Config file |
|---|---|
| Ghostty | The first file that exists: `${XDG_CONFIG_HOME:-$HOME/.config}/ghostty/config.ghostty`, then `.../ghostty/config`, then `$HOME/Library/Application Support/com.mitchellh.ghostty/config.ghostty`, then `.../config`. With none, `${XDG_CONFIG_HOME:-$HOME/.config}/ghostty/config`. |
| iTerm2 | No file to pick. The script writes a new profile that takes each setting from the person's profile. |

## 5. The Nerd Font

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/nerd-font.ts" find
```

The build needs Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer. `styles` lists each style with its release and its two files, `terminal` and `icons`. Use the style that the person's terminal config names for Google Sans Code, else `Regular`. `older` lists files of an older release, which the build does not use.

With `none`, download release 3.5.1 from the Nerd Fonts releases on GitHub into the plugin data folder. The script checks its SHA-256 before it extracts it. Then take the two files of the style from the `styles` of the download answer.

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/nerd-font.ts" download "${CLAUDE_PLUGIN_DATA}/nerd-fonts/3.5.1"
```

## 6. The writes

First look in the font folder. No output means that it has neither file:

```
ls "$HOME/Library/Fonts" | grep -E "^(Brain\.ttf|StatuslineBar)"
```

- `Brain.ttf` there before the install: this build is a later build, and step 7 gives the restart message.
- `StatuslineBar*` files are old statusline fonts. They stay, and step 7 names them.

Run the writes in this order. Stop at the first answer with `error` or `timeout`, and report what changed up to there. The binding is the one exception: it never stops the setup.

1. **The font.** The install builds `Brain.ttf` into the font folder, removes each other font file of the family `Brain` there (`removed`), and writes `statusline-font.json` into the plugin data folder. It then waits until the font system of macOS finds `Brain`. On `timeout`, stop before any terminal config: a Ghostty window that looks for the font too early keeps "not found" for its lifetime.
   - **With iTerm2 picked, add `--iterm2` at the end of the install command.** iTerm2 takes the two round ends of each pill from the font of the `terminal` file, and it finds a font only when macOS has it. So the install also puts that one file into the font folder when macOS does not have the font, as after the download of step 5. The answer says what happened in `nerdFont`: `present`, `installed` or `timeout`, with the `file`. A `timeout` there does not stop the setup.
2. **The config of each picked terminal:** the Ghostty config file of step 4, and the iTerm2 profile with the `guid` of step 4 and the `terminal` file of step 5. Each script keeps a copy of the old file and names it in `backup`.
3. **The switch.** `enable` writes `on` into the settings file of the install scope, and into no other file. `unchanged` means that the switch was `on` already, such as in a cloned repo that shares it.
4. **The focus key.** `bind` writes `ctrl+x s` to `command:statusline-focus` in the `Chat` context of `keybindings.json`, in the config folder of Claude Code. With `bound-to-other`, another action has those keys, and with `error` the script cannot read the file. In the two cases the file stays as it is, and the setup is complete without the binding.

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/install-font.ts" install "<terminal file>" "<icons file>" --data-dir "${CLAUDE_PLUGIN_DATA}"
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/terminals.ts" ghostty "<config file>"
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/iterm2.ts" write --profile "<guid>" --nerd-font "<terminal file>"
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" enable
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" bind
```

## 7. The last message

Tell the person each point that applies:

- **What changed:** each file that the setup wrote, each copy of an old file, the download of the Nerd Font, and each app that the setup installed. With `installed` in `nerdFont`, name its `file`: the setup put that font file into the font folder for iTerm2. Where an answer has `reformatted: true`, the write also changed the layout of that file, such as its spaces or its key order, and kept each key and value.
- **What stayed:**
  - The statusline of the person's own. It shows in each project where the Brain statusline is off.
  - Each old `StatuslineBar*` font file, by name.
  - With `bound-to-other`: each binding of `other`, and the line that binds the focus key, `"ctrl+x s": "command:statusline-focus"` in the `Chat` context.
  - With an `error` of the binding: the `message`.
  - Each binding of `notChanged`. A binding of `ctrl+x` alone stops working while the chord exists, and a binding of `ctrl+x s` in another context stays as it is.
- **When it works:** the statusline and Ctrl+X S work from the next Claude Code session in this project, not in this session.
- **The switch:** the settings file that holds it, the `file` of the `enable` answer. For the `scope` `project` or `local`, the statusline shows in this project and in no other project. When `switch.value` of that answer is `off`, the higher file `switch.file` sets `off`, and the statusline stays off until that file changes.
- **Each dropped terminal,** and why.
- **The terminal window:**
  - After a first setup: open a new terminal window, and start Claude Code in this project there.
  - After a later build: restart the terminal app, because a new window keeps the old font in memory. Say how: quit the app, for example with Cmd+Q, open it again, and start Claude Code in this project. Say first that this ends each program in the terminal, this Claude Code session too.
  - iTerm2: pick the profile "<name> (Brain statusline)", or make it the default profile.
- **The pill ends in iTerm2,** only with `timeout` in `nerdFont`: the setup put the font `file` into the font folder, but macOS did not give that font in time. So iTerm2 can show a box with "?" at each end of a pill. Give the `file`.
- **The glyphs:** a terminal that is not set up shows wrong glyphs in place of the pills. In a terminal that is set up, real text in Canadian Aboriginal Syllabics (such as Inuktitut, Cree or Ojibwe), in Glagolitic, in the first three Coptic letters and in early Cyrillic letters shows statusline shapes, as Runic text already does.
- **The keys:** when the options dialog of Claude Code opens, press `Esc`. `Esc` keeps each default live; `Save` stores each default, and a later Brain release then cannot change it. When the binding is `written` or `unchanged`: in the next session, Ctrl+X S gives the statusline the keyboard focus.

## Build again

Use steps 1, 5, 6 and 7 with these changes. The request is the yes: this branch asks no question, picks no terminal and installs no app.

Step 6 writes the font, then only the terminal configs that an earlier setup wrote. An answer `unchanged` means that the config was complete.

**Ghostty.** Count the blocks of the setup in the config file of the table in step 4:

```
grep -c "brain statusline: start" "<config file>"
```

With a count of 1 or more, write that config. With 0, or with no config file, leave Ghostty as it is.

**iTerm2.** When `$HOME/Library/Application Support/iTerm2/DynamicProfiles/brain-statusline.json` exists, iTerm2 counts as picked: add `--iterm2` to the font install, and write each profile of that file again, with the `terminal` file of step 5. The `guid` of a write is the `Dynamic Profile Parent GUID` of the profile.

**The switch** stays as it is: skip `enable`.

**The focus key.** Run `bind`, so that a setup from before the focus key gets the binding.

## Turn off

The request is the yes: ask no question.

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" disable
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" unbind
```

Run `disable`. It writes `off` into the settings file of the install scope. On `no-install` or `error`, give the person the `message`.

Run `unbind` only when the `scope` of the `disable` answer is `user`. One `keybindings.json` serves each project, so for another scope the binding of the focus key stays. `unbind` removes only the binding of the setup, after a copy of the old file. The two writes change two different files, so an `error` of one does not stop the other.

Then tell the person:

- The `file` that now sets the switch to `off`, or with `unchanged` that it was `off` already.
- When `switch.value` of the `disable` answer is `on`: the higher file `switch.file` still sets `on`, so the statusline stays on in this project until that file changes.
- For the `scope` `project` or `local`: the statusline is off from the next Claude Code session in this project.
- The binding: removed from its `file`, with the `backup`; or that the file held only that binding and is removed (`fileRemoved`); or that it stays, and why.
- The font and the terminal configs stay. "Set up the statusline" turns the statusline on again.

## Options

Read [statusline/OPTIONS.md](statusline/OPTIONS.md) only for a question about an option. Search it for the key or the title that the person names, read only that entry, and answer from its definition. Run no script and change no file.
