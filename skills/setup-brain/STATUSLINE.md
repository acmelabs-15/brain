# Statusline setup

The statusline is the row of pills that the Brain mod draws under the prompt box of Claude Code. It needs the statusline font `Brain`, which this setup builds on the person's machine. It also needs a terminal that maps the codes of the statusline to that font. The setup configures Ghostty and iTerm2, on macOS.

Keep ask-user-question loaded. Read its [Claude Code reference](../ask-user-question/references/claude-code.md) before the first question. Each write outside the repo waits for a yes to one question that names the file and the change. A yes covers only the writes that its question names. The install of an app is a write too. A read-only command and a `--dry-run` need no question.

Each script prints one JSON answer. Read its `result` and its `message` before the next step. In each command, put the plugin folder in place of `${CLAUDE_PLUGIN_ROOT}` and the plugin data folder in place of `${CLAUDE_PLUGIN_DATA}`. The main skill gives both paths; the shell does not have them. Write each path outside the repo with `$HOME`, not `~`: the shell does not expand `~` inside quotes.

## Branches

| Request | Steps |
|---|---|
| Set up the statusline | 1 to 7 |
| Build the statusline font again, after a Brain update or for a new Nerd Fonts release | 1, 4 to 7, with the changes in "Build again" |
| Turn the statusline off | 1, then "Turn off" |
| Put the old statusline back | 1, then "Put back" |
| A question about one option | "Options" only |

A branch is complete when the person has its last message, or a stop with its reason and the list of each file that changed and each app that the setup installed up to the stop.

## 1. Checks

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/checks.ts"
```

The checks are the host, the Claude Code version (2.1.334 or newer) and the platform (macOS). On `stop`, give the person the `message` and stop. The branches "Turn off" and "Put back" change only files in the config folder of Claude Code, so for them only a failed `host` check stops.

## 2. A statusLine command of the person

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" read
```

`entries` lists each `statusLine` entry with its scope, the highest scope first. `previous` is the entry that an earlier switch kept, or null.

Use the first case that applies:

- **Scope `managed`:** an administrator set the command. Tell the person that the setup cannot move it, and stop.
- **Scope `user` and a `previous` entry:** the move would overwrite a kept statusline, so the script refuses it. Tell the person, and stop.
- **Scope `user`:** tell the person that they have a statusline and that Brain gives one. Ask if they want the Brain statusline in its place. Say that the setup keeps their statusline in `brain-statusline-previous.json` in the config folder of Claude Code. Say that "put the old statusline back" turns it on again. On a no, stop. On a yes, step 6 moves the entry.
- **No entry:** go to step 3.

An entry of scope `project` or `local` is in the settings of this repo, which other people can share. It stays. Name its file, and say that the mod draws nothing in this repo while that entry is set.

## 3. Terminals

The setup does not look for installed terminals. The person picks, and the setup checks only a picked terminal.

**The terminal question.** Ask it in each run of this branch. Read the [selection procedure](../ask-user-question/references/selection.md) of ask-user-question, then ask one question: which terminals the setup configures for the statusline. The candidates are Ghostty and iTerm2, and the person can pick one, the two or none. Say in the question that `statusline` is one switch for all terminals: a terminal that the setup does not configure shows wrong glyphs in place of the pills. This version of the setup configures no other terminal; say so when the person names one.

With no terminal picked, stop: the setup does not enable the statusline.

**The check.** Look for the app of each picked terminal, and of no other terminal. One path that exists is enough:

```
ls -d /Applications/Ghostty.app "$HOME/Applications/Ghostty.app"
ls -d /Applications/iTerm.app "$HOME/Applications/iTerm.app"
```

**A picked terminal with no app.** The setup can install the app with Homebrew. Look for Homebrew:

```
command -v brew
```

**With Homebrew,** ask one question for that terminal: does the person want the setup to install the app? Name the app and its command, and say that Homebrew downloads the app and puts it into `/Applications`. On a yes, run the command, then the check of that terminal again. On a no, drop that terminal: the setup does not configure it.

```
brew install --cask ghostty
brew install --cask iterm2
```

**With no Homebrew,** ask no install question. Give the person the download page of the app, and drop that terminal. The page of Ghostty is `https://ghostty.org/download`, and the page of iTerm2 is `https://iterm2.com/downloads.html`.

Tell the person each terminal that the setup drops, and why. Go on with the picked terminals that have their app. When none is left, stop: the setup does not enable the statusline.

The config file of each terminal:

| Terminal | Config file |
|---|---|
| Ghostty | The first file that exists: `${XDG_CONFIG_HOME:-$HOME/.config}/ghostty/config.ghostty`, then `.../ghostty/config`, then `$HOME/Library/Application Support/com.mitchellh.ghostty/config.ghostty`, then `.../config`. With none, `${XDG_CONFIG_HOME:-$HOME/.config}/ghostty/config`. |
| iTerm2 | No file to pick. The script writes a new profile that takes each setting from the person's profile. |

## 4. The Nerd Font

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/nerd-font.ts" find
```

The build needs Google Sans Code Nerd Font of Nerd Fonts 3.5.0 or newer. `styles` lists each style with its release and its two files, `terminal` and `icons`. Use the style that the person's terminal config names for Google Sans Code, else `Regular`. `older` lists files of an older release, which the build does not use.

With `none`, step 5 offers the download of release 3.5.1 from the Nerd Fonts releases on GitHub. The script checks its SHA-256 before it extracts it. Show the dry run first:

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/nerd-font.ts" download "${CLAUDE_PLUGIN_DATA}/nerd-fonts/3.5.1" --dry-run
```

## 5. The plan question

Run each dry run with the files and the terminals of steps 3 and 4. When the download is still in the plan, skip the install dry run.

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/install-font.ts" install "<terminal file>" "<icons file>" --data-dir "${CLAUDE_PLUGIN_DATA}" --dry-run
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/terminals.ts" ghostty "<config file>" --dry-run
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/iterm2.ts" profiles
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/iterm2.ts" write --profile "<guid>" --dry-run
```

For iTerm2, use the profile with `isDefault`, unless the person names another. An iTerm2 that never ran has no settings file; tell the person to open iTerm2 once.

The focus key Ctrl+X S gives the statusline the keyboard focus. The setup binds it in `keybindings.json` in the config folder of Claude Code:

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" bind --dry-run
```

- `would-write`: the plan lists the binding.
- `unchanged`: the binding is there already, so the plan needs no write for it.
- `bound-to-other`: `ctrl+x s` already starts another action. Name each binding of `other`, and ask in a question of its own if the setup may put the focus key in its place. On a yes, the plan lists that change, and step 6 runs `bind --replace`. On a no, the plan has no binding.
- `error`: the setup cannot read the file and leaves it as it is. Give the person the `message`. The plan has no binding, and the setup goes on with the rest.

Look in the font folder, `$HOME/Library/Fonts`, for `Brain.ttf` and for old `StatuslineBar*` files. When `Brain.ttf` is there before the install, this build is a later build.

Then ask one question, the plan question. It first names each install that step 3 made in this run, with its command. Then it lists each write in order:

1. The download into the plugin data folder, when step 4 found no Nerd Font.
2. The font file `Brain.ttf` in the font folder, and `statusline-font.json` in the plugin data folder. The install also removes each other font file of the family `Brain` in that folder: name each file of the dry run's `removed`, or say so when the dry run waits for the download.
3. For each picked terminal, the config file or profile file, the lines it adds and removes, and the copy of the old file that the script keeps. Before this item, say what the map changes: in a terminal that is set up, real text in Canadian Aboriginal Syllabics (such as Inuktitut, Cree or Ojibwe), in Glagolitic, in the first three Coptic letters and in early Cyrillic letters shows statusline shapes, as Runic text already does.
4. The move of the person's `statusLine` entry, when step 2 got a yes.
5. In the user settings of Claude Code, only `pluginConfigs["brain@acmelabs"].options.statusline` set to `on`.
6. The binding of the focus key, when the binding dry run gives one: the `file`, `ctrl+x s` to `command:statusline-focus` in the `Chat` context, and the copy of the old file. Name each binding of `notChanged`: a binding of `ctrl+x` alone stops working while the chord exists, and a binding of `ctrl+x s` in another context stays as it is. When `reformatted` is true, say that the write also changes the layout of the file, such as its spaces or its key order, and keeps each key and value.

When old `StatuslineBar*` files exist, give two options for a yes: apply the plan and remove those files by name, or apply the plan and keep them. Recommend the removal: two statusline fonts can make macOS pick the wrong one. On a no, stop and change nothing.

## 6. Apply the plan

Run the writes in this order, each without `--dry-run`. Stop at the first answer with `error` or `timeout`, and report what changed up to there.

1. The download, when it is in the plan. The install then takes the `terminal` and `icons` files of the chosen style from the `styles` of the download answer.
2. The font install. It waits until the font system of macOS finds `Brain`. On `timeout`, stop before any terminal config: a Ghostty window that looks for the font too early keeps "not found" for its lifetime.
3. The removal of the old `StatuslineBar*` files, when the person picked it.
4. The Ghostty config and the iTerm2 profile, each for a picked terminal.
5. `settings.ts move-out`, when step 2 got a yes. Name each entry of `stillSet`.
6. `settings.ts enable`.
7. The binding, when it is in the plan: `bind`, or `bind --replace` after the yes for the change.

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/install-font.ts" install "<terminal file>" "<icons file>" --data-dir "${CLAUDE_PLUGIN_DATA}"
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" move-out
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" enable
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" bind
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" bind --replace
```

## 7. The last message

Tell the person each file that changed, each copy of an old file and each app that the setup installed. Then:

- After a first setup: open a new terminal window. The statusline shows in each new Claude Code session there.
- After a later build: restart the terminal. A new window keeps the old font in memory. Say first that a restart ends each program in the terminal, a Claude Code session too.
- iTerm2: pick the profile "<name> (Brain statusline)", or make it the default profile.
- When the options dialog of Claude Code opens, press `Esc`. `Esc` keeps each default live; `Save` stores each default, and a later Brain release then cannot change it.
- When the binding is written or `unchanged`: press Ctrl+X S to give the statusline the keyboard focus.

## Build again

Use steps 1 and 4 to 7 with these changes. This branch has no terminal question and no install. Run the dry run of each terminal config that exists and of the binding: an answer `unchanged` needs no write, so the plan lists only the configs with missing lines and a missing binding. The plan has no settings write; the switch stays as it is. When `Brain.ttf` was there before the install, step 7 gives the restart message.

## Turn off

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" unbind --dry-run
```

Then ask one question. It names `pluginConfigs["brain@acmelabs"].options.statusline` set to `off` in the user settings. When the dry run answers `would-write`, it also names the removal of the Ctrl+X S binding from the `file`, and the copy of the old file. When `fileRemoved` is true, say that the file held only that binding, so the setup removes the file. With `unchanged` the setup has no binding to remove. With `error`, give the person the `message`; the question names only the switch. On a yes, run `disable`, then `unbind` when the dry run answered `would-write`. The two writes change two different files, so an `error` of one does not stop the other:

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" disable
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/keybinding.ts" unbind
```

The font and the terminal configs stay. A later setup turns the statusline on again and writes the binding again.

## Put back

Run `settings.ts read` of step 2.

- With no `previous` entry, tell the person that the setup kept no statusline, and stop.
- With a `statusLine` entry in the user settings, the script refuses the move back so that no command is lost. Tell the person, and stop.
- Else ask if the setup may put the kept entry back into the user settings and set `statusline` to `off`. On a yes, run `move-back`. Run `disable` only after `move-back` answers `moved`:

```
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" move-back
bun "${CLAUDE_PLUGIN_ROOT}/scripts/statusline/setup/settings.ts" disable
```

The old statusline shows in the next Claude Code session.

## Options

Read [statusline/OPTIONS.md](statusline/OPTIONS.md) only for a question about an option. Search it for the key or the title that the person names, read only that entry, and answer from its definition. Run no script and change no file.
