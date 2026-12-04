---
id: RES-290
status: resolved # in-progress | resolved
kind: task
from: IDEA-022#65 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
outcome: answered
---
# RES-290: Rows of /config that one switch shows

## Question
Can a `config.describe` hook of a Claude Code mod hide the detail rows of the `/config` menu by the value of one option of the same plugin, and do the rows show and hide when a person changes that option while the session runs?

Settled context: the Brain plugin ships the statusline as a part of its one mod (IDEA-022). It declares about 80 options in `userConfig` (DEC-142). The mod hides the detail rows in `/config`, keeps four main switches, and has one more switch that shows all rows again: a pick with `on` and `off`, off by default (DEC-152). RES-280 tested a fixed hide of 54 of 57 rows. It left this point open: the type file says that the answers of `config.describe` are kept until the loaded plugins change or the mod asks for a new answer.

## Answer
Completion condition. The answer must give these four parts:

1. With a throwaway plugin of about 20 fields (picks, numbers, free texts) and one pick `showAllRows` (`on`, `off`, default `off`): what `/config` shows at a session start with the switch off and with the switch on. The count of the plugin's rows, and a screen snapshot for each.
2. What happens when the person changes the switch while the session runs, in three ways: in the `/config` menu, with `/config <plugin>.showAllRows=on`, and by a hand edit of the settings file. Do the rows show and hide at once, after the menu is opened again, after `/reload-plugins`, or only in a new session? The time, and the event that the mod heard (`config.set`, a reload line, `classic.ConfigChange`).
3. The call that makes Claude Code ask `config.describe` again, if one is necessary, quoted with file and line, and the result of a run with it.
4. What does not work, contrary evidence, and what stays unknown, each marked UNVERIFIED with the exact test.

All four parts have an answer. The answer is yes: it works at once, and the mod needs no call for it.

The evidence is screen runs on Claude Code 2.1.334 with throwaway plugins, and the type file of 2.1.334. Each run had a throwaway config folder and a dummy API key. No session sent a prompt to a model. Each time in this record is UTC of 2026-12-02, which is the evening of 2026-12-01 at the test machine.

Why it works. A change of an option reloads the mod: Claude Code runs `register(on, options)` again with the new values. After that reload the menu asks `config.describe` again for each row. So a hook that reads the switch from `options` gives the correct rows after each change.

### 1. The menu at a session start

| Switch | Rows of the plugin in `/config` | `$.config.list()` in the mod |
| :- | :- | :- |
| Off (no stored value, or `"off"`) | 5: the 4 main switches and the switch | 5 rows |
| On (`"showAllRows": "on"` in the settings file) | 21: each option, in the order of the manifest | 21 rows |

The search `sw20` with the switch off (run a1):

```
  │ ⌕ sw20
  ❯ Statusline · sw20                   off ›
    Statusline account data · sw20      on ›
    Statusline pull request · sw20      on ›
    Statusline session-end note · sw20  on ›
    Statusline all rows · sw20          off ›

  ↓ to navigate · ↑ to switch tabs · Esc to clear
```

The search `sw20` with the switch on (run a2):

```
  │ ⌕ sw20
  ❯ Statusline · sw20                   off ›
    Statusline account data · sw20      on ›
    Statusline pull request · sw20      on ›
    Statusline session-end note · sw20  on ›
    Statusline all rows · sw20          on ›
    Statusline folder · sw20            on ›
    Statusline repo · sw20              on ›
    Statusline model · sw20             on ›
    Statusline context bar · sw20       on ›
    Statusline context value · sw20     percent ›
    Statusline usage value · sw20       percent ›
    Statusline bar length · sw20        10 ›
    Statusline context warning · sw20   200000 ›
    Statusline context critical · sw20  400000 ›
    Statusline usage warning · sw20     75 ›
    Statusline window warning · sw20    70 ›
    Statusline main branches · sw20     main,master ›
    Statusline folder icon · sw20       ▣ ›
    Statusline folder title · sw20      dir ›
    Statusline context title · sw20     ctx ›
    Statusline model title · sw20       model ›

  ↓ to navigate · ↑ to switch tabs · Esc to clear
```

### 2. A change of the switch while the session runs

Each way works in the session that runs. No way needs `/reload-plugins`, a second open of the menu, or a new session.

| Way | When the rows change | Time | What the mod heard |
| :- | :- | :- | :- |
| Enter on the switch in the `/config` menu, then a pick of `on` or `off` | At once, in the open menu | The new rows were on the screen 0.3 s after the key. The reload ran 40 ms to 48 ms after the key. | `config.set` with `origin` `{ kind: "composer" }`, then the reload |
| `/config sw20.showAllRows=on` (or `=off`) | At the next open of the menu | The reload ran 30 ms to 33 ms after `config.set`. | `config.set` with `origin` `{ kind: "composer" }`, then the reload |
| Hand edit of the user settings file, menu closed | At the next open of the menu | The reload ran 1.0 s after the edit. | `classic.ConfigChange` with `source` `user_settings`, then the reload. No `config.set`. |
| Hand edit of the user settings file, menu open | In the open menu, with no key | The reload ran 1.0 s after the edit. The new rows were on the screen 2 s after the edit, and not 0.3 s after it. | The same |
| A second session with the same config folder changes the switch | In the open menu of the first session, with no key | The first session reloaded 1.0 s after the `config.set` of the second session. | In the first session: `classic.ConfigChange`, then the reload |

- The reload is the same in each way. The session prints `sw20: options changed — reloaded (5 hooks: session.start, command.run, config.describe, config.set, classic.ConfigChange)`. The mod's file is evaluated again, and `register` gets the new options.
- The mod hears `session.start` again after each reload. The values that the mod kept in variables are gone.
- With the menu open, the menu asks `config.describe` for the 21 rows 12 ms to 17 ms after the reload. With the menu closed, it asks at the next open.
- A change in the menu or with the typed command raises no `classic.ConfigChange` in the same session.
- The cursor stays on the switch. In the full menu with no search, the 16 new rows come below the switch. On a terminal of 50 rows the switch was at the lower edge of the list, so the only visible change was the line `↓ 17 more` under it. The person presses Down, or uses the search `Statusline`.
- The same test in the classic renderer gave the same result.

### 3. The call for a new answer

No call is necessary for a hide rule that reads the switch from `options`. The reload after the change of the option makes the menu ask again.

A call is necessary for a hide rule that follows something other than an option. The call is `$.ui.invalidate("config.describe")`. The type file says:

```
/Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts

3098:  * Re-runs an event whose results the engine caches: `ui.render` draws the
3099:  * instances this plugin may draw again; the others drop the cached answers.
3120: invalidate: (event: InvalidatableEventName, loop?: {

6228:  * Relabel, re-describe or hide with `next({ ...e, isHidden: true })`; the
6229:  * answers are cached until `$.ui.invalidate("config.describe")` or the
6230:  * loaded plugins change. A hook that fails passes the row through.

14133: * The options are fixed for this activation: a change to them reloads the
14134: * plugin and `register` runs again with the new object. Hooks close over it.
```

The run with the call used the plugin `sw20v`. Its hide rule follows a variable of the mod, and a command of the mod changes that variable. So no option changes and no reload runs.

| Step | `/config` menu | `$.config.list()` |
| :- | :- | :- |
| Start, variable off | 5 rows | 5 rows |
| The variable goes on, with no call | 5 rows: the old answers | 21 rows |
| Then `/reload-plugins`, with no changed file | 5 rows: the old answers | 21 rows |
| `$.ui.invalidate("config.describe")`, menu closed | 21 rows at the next open | 21 rows |
| The variable goes off and the call runs from a timer, menu open | 5 rows in the open menu, less than 0.8 s later | Not read |

### 4. What does not work, contrary evidence and unknowns

What does not work:

- A hide rule that follows a variable of the mod, with no call. The menu keeps its old rows, also after `/reload-plugins` when no file of the plugin changed.
- `$.config.list()` as a check of the menu. It asks `config.describe` again at each call, so it can give 21 rows while the menu shows 5.
- A stored value that is not `on` or `off`. The text `"yes"` and the boolean `true` each read as the default `off`. The row of the switch then shows `yes` or `true` as its value, and the detail rows are hidden.
- The hide needs the mod. When the mod does not load, `/config` shows each row (RES-280, run h6).

Contrary evidence:

- The type file says that the answers are kept "until `$.ui.invalidate("config.describe")` or the loaded plugins change". It does not say that a change of an option counts as such a change. The runs show that it does on 2.1.334. No doc page says so.
- The type file says that `config.describe` fires "when the menu lists it and for `$.config.list`", with kept answers. The runs show kept answers only for the menu. `$.config.list()` asked again at each call.
- The mods API is early access. The type file says: "this surface may change between releases without notice" (line 4).

Unknown:

- UNVERIFIED: the time of the reload for the real Brain mod with about 80 options. The test mod reloaded in 5 ms, and the test had 21 rows. Test: build the Brain mod with the switch, change the switch in the menu with `--debug-file`, and read the line `hooks module ... reloaded in N ms`.
- UNVERIFIED: a change of the switch while a model turn runs. No session ran a turn. Test: with the mod of RES-282, which answers a turn itself, run `/config sw20.showAllRows=on` during the turn and open the menu.
- UNVERIFIED: a change of the switch by the mod itself with `$.config.set({ key: "sw20.showAllRows", value: "on" })`. The type file says that the mod's own hooks do not hear that call. Test: a command of the mod that makes the call, then an open of the menu.
- UNVERIFIED: a value of the switch from managed settings or from `--settings`. Each run stored the value in the user settings file. Test: start a session with `--settings <file>` that holds the switch, and open the menu.
- UNVERIFIED: the Desktop app and the VS Code extension. No run used them.
- UNVERIFIED: a later version of Claude Code. Each run was on 2.1.334. Test: run `harness/go.ts b1 cfgA s3.ts` of the test folder again after an update.
- The plugin `sw20i` exists in the test folder and passed the validator. It calls `$.ui.invalidate` after a `config.set` of the switch. No run used it, because the reload made the call unnecessary.

## Findings
- Capability check: the skill `brain:source-driven-development` loaded through the host's skill tool. I apply its source hierarchy, retrieval safety and citation rules. `claude --version` printed `2.1.334 (Claude Code)`, and `bun --version` printed `1.4.4`. Source: skill load and shell commands in this session, checked 2026-12-01.
- Method: a throwaway plugin `sw20` in a local marketplace `row65-market`. It has 21 `userConfig` fields: 11 picks, 5 numbers and 5 free texts, each with a default. One pick is `showAllRows` (title `Statusline all rows`, `on` and `off`, default `off`). Its mod has a `config.describe` hook that answers `next({ ...e, isHidden: true })` for 16 rows while the option `showAllRows` of `register(on, options)` is not `on`. It keeps 5 rows: 4 main switches and the switch itself. The mod writes one file with a time for each `session.start`, `command.run`, `config.describe`, `config.set` and `classic.ConfigChange` that it hears. The plugin passed `claude plugin validate`. Each run had a throwaway `CLAUDE_CONFIG_DIR` and a dummy `ANTHROPIC_API_KEY`, in the fullscreen renderer at 140 by 50. The screen runs use the pseudo-terminal method of RES-270. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/gen.ts, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run a1 (session start, no stored value for the switch, so `off`): the search `sw20` in `/config` found 5 rows: `Statusline`, `Statusline account data`, `Statusline pull request`, `Statusline session-end note` and `Statusline all rows`, each with `· sw20`. The mod's command printed `SW20 showAllRows=off rows=5`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/a1-config-search.txt, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run a2 (session start, the stored value `"showAllRows": "on"`): the search `sw20` in `/config` found 21 rows, in the order of the manifest. The mod's command printed `SW20 showAllRows=on rows=21`. The full menu had 16 rows more than in run a1 (`↓ 27 more` and `↓ 11 more` under the same 39 lines). Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/a2-config-search.txt, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b1, switch to `on` in the menu: with the search `sw20`, Enter on `Statusline all rows · sw20` opened the list `on`, `off`. The harness sent Enter on `on` at 02:39:30.162. The mod heard `config.set` at 02:39:30.165 with `key` `sw20.showAllRows`, `value` `on`, `previous` `off` and `origin` `{"kind":"composer"}`. `register` ran again at 02:39:30.202 with `showAllRows` `on`. The mod then heard `session.start` and, at 02:39:30.216, 21 asks of `config.describe`. The screen at 02:39:30.464 showed the menu with 21 rows of the plugin, the cursor on the switch, and the line `sw20: options changed — reloaded (5 hooks: session.start, command.run, config.describe, config.set, classic.ConfigChange)`. After Esc the session showed `Set Statusline all rows (sw20) to on`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b1.log and the mod's log files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b1, switch to `off` in the menu: the harness sent Enter on `off` at 02:39:53.689. The mod heard `config.set` at 02:39:53.691, `register` ran again at 02:39:53.737, and 21 asks of `config.describe` came at 02:39:53.750, 16 of them with the answer hidden. The screen at 02:39:53.991 showed 5 rows. The mod's command then printed `SW20 showAllRows=off rows=5`, and the user settings file held `"showAllRows": "off"`. The mod heard no `classic.ConfigChange` in this run. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b1.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b2, the typed command: `/config sw20.showAllRows=on` printed `Set Statusline all rows to on` and the `options changed — reloaded` line. The mod heard `config.set` at 02:41:04.109 with `origin` `{"kind":"composer"}`, and `register` ran again at 02:41:04.139. The mod's command printed `SW20 showAllRows=on rows=21`, and the menu, opened after that, showed 21 rows. `/config sw20.showAllRows=off` gave `config.set` at 02:41:21.918 and a new `register` at 02:41:21.951. The menu then showed 5 rows. The mod heard no `classic.ConfigChange` for the two commands. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b2.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b2, a hand edit with the menu closed: the harness wrote `"showAllRows": "on"` into `pluginConfigs["sw20@row65-market"].options` of the user settings file at 02:41:33.918. The mod heard `classic.ConfigChange` at 02:41:34.932 with `source` `user_settings` and the path of that file, and `register` ran again at 02:41:34.952. The mod heard no `config.set`. The reload line was on the screen 2 s after the edit, and not 0.3 s after it. The menu, opened after that, showed 21 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b2.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run b2, a hand edit with the menu open: with 21 rows on the screen, the harness wrote `"off"` at 02:41:51.432. The mod heard `classic.ConfigChange` at 02:41:52.445, `register` ran again at 02:41:52.483, and the 21 asks of `config.describe` came at 02:41:52.496. The screen showed 21 rows at 02:41:51.735 and 5 rows at 02:41:53.437, with no key. A second edit to `"on"` at 02:41:57.439 gave `classic.ConfigChange` at 02:41:58.452 and 21 rows on the screen at 02:41:59.442. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b2.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Each reload evaluated the mod's file again. The mod's file records one time at its top level and one time in `register`, and the two times were new after each reload. After each reload the mod heard `session.start`. Source: the mod's log files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/log (print them with `bun sum.ts` of the test folder), local test on Claude Code 2.1.334, checked 2026-12-01.
- `session.start` "Fires once per process for each loaded plugin, before the first prompt, then once per fresh load of one". "A later one runs its hooks alone: an enable, a worker respawn, or a reload (changed modules only; all if one hooks `engine.create`/`plugin.register`)". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:6584-6589, checked 2026-12-01.
- Screen run b3 (the full menu with no search, 140 by 50): the switch was row 48 of the menu, after 43 rows of Claude Code and the 4 main switches. With the cursor on it, one row was under it on the screen: `Project instructions · cc-plugin-agents-md`. After the pick of `on`, the screen 0.3 s later showed the switch with `on` and the line `↓ 17 more` under it: the 16 new rows were below the screen. After the pick of `off`, the row of the built-in plugin was under the switch again. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/b3-on-0.3s.txt and b3-off-0.3s.txt in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run e1 (the steps of run b1 in the classic renderer, `"tui": "default"`): the menu showed 21 rows 0.3 s after the pick of `on` and 5 rows 0.3 s after the pick of `off`. The mod's command printed `rows=5`, `rows=21` and `rows=5`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/e1.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Run f1 (two sessions with the same config folder): session X had the menu open with 5 rows. Session Y ran `/config sw20.showAllRows=on`: its mod heard `config.set` at 02:51:44.020. The mod of session X heard `classic.ConfigChange` at 02:51:45.029, and its `register` ran again at 02:51:45.051. The screen of session X showed 21 rows at 02:51:50.500, with no key in that session. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/f1x.log and f1y.log in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- `$.ui.invalidate` "Re-runs an event whose results the engine caches: `ui.render` draws the instances this plugin may draw again; the others drop the cached answers." Its `event` parameter takes "`ui.render`, or a cached-answer event: `prompt.section`, `prompt.context`, `prompt.attachment`, `tool/command/config.describe`, `tool.list`, `tool.offer`, `ui.offer`". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:3098-3122, checked 2026-12-01.
- Of `config.describe` the type file says: "Fires once per `/config` row, when the menu lists it and for `$.config.list`" and "the answers are cached until `$.ui.invalidate("config.describe")` or the loaded plugins change. A hook that fails passes the row through". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:6225-6230, checked 2026-12-01.
- Of `register(on, options)` the type file says: "The options are fixed for this activation: a change to them reloads the plugin and `register` runs again with the new object. Hooks close over it". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:14133-14134, checked 2026-12-01.
- The mods reference of the docs names `$.ui.invalidate` for `prompt.section`, `tool.describe`, `tool.offer` and `ui.render`. It has no sentence on `config.describe` or on the rows of `/config`. Source: https://code.claude.com/docs/en/plugins/mods/reference.md, checked 2026-12-01, last-modified: Wed, 02 Dec 2026 02:09:03 GMT.
- Method of the runs with the call: the plugin `sw20v` has the 21 fields of `sw20`. Its hide rule follows a variable of the mod. The mod's command changes the variable with no call (`/sw20v flip`), calls `$.ui.invalidate("config.describe")` alone (`/sw20v ask`), or does both after 8 seconds through `$.clock.after` (`/sw20v later`). The plugin passed `claude plugin validate`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/market/sw20v/hooks/register.js, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run c1, no call: after `/sw20v flip` at 02:44:15.980 the variable was on. The menu, opened after that, showed 5 rows, and the mod heard no `config.describe` for that open. `$.config.list()` in the mod's command gave 21 rows, and the mod heard 21 asks of `config.describe` for that call. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/c1-flip-menu.txt and c1.log in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run c1, the call with the menu closed: after `/sw20v ask` at 02:44:33.992, the next open of the menu gave 21 asks of `config.describe` at 02:44:43.008, and the menu showed 21 rows. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/c1-ask-menu.txt, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run c1, the call with the menu open: `/sw20v later` ran at 02:44:52.004. The open menu showed 21 rows at 02:44:56.306. The 21 asks of `config.describe` came at 02:45:00.017, 16 of them with the answer hidden, and the menu showed 5 rows at 02:45:00.808, with no key. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/c1-later-before.txt and c1-later-after-a.txt in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run c2 (`/reload-plugins` with no call and no changed file): after `/sw20v flip` the menu showed 5 rows. `/reload-plugins` printed `Reloaded: 1 plugin · 0 skills · 6 agents · 0 hooks · 0 plugin MCP servers · 0 plugin LSP servers`. `register` did not run again, and the menu, opened after that, showed 5 rows with no ask of `config.describe`. The mod's command then printed `showAll=true rows=21`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/c2.log and c2-reload-menu.txt in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- `$.config.list()` asked `config.describe` for the 21 rows at each of its calls in the runs a1, b1, c1 and c2. The menu asked at its first open, after each reload of the mod and after each `$.ui.invalidate("config.describe")`, and at no other open. Source: the mod's log files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/log, local test on Claude Code 2.1.334, checked 2026-12-01.
- Screen run d1 (values that do not fit, hand edits with the menu open): the stored text `"yes"` gave the debug lines `plugin option showAllRows holds a value that is not one of on, off; it reads as unset` and `sw20: option showAllRows in settings is not one of on, off; it reads as the default, off`. The mod reloaded with `off`. The menu showed 5 rows, and the row of the switch showed the value `yes`. The stored boolean `true` gave the same lines, 5 rows, and the value `true` in the row. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/d1-debug.log and d1-yes-menu.txt and d1-true-menu.txt in the same folder, local test on Claude Code 2.1.334, checked 2026-12-01.
- A string field with `options` "holds one of them", and "a stored value outside them counts as unset, so its default applies". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:11197-11200, checked 2026-12-01.
- Screen run d1, an edit with no new value: with the stored value `true`, which read as `off`, a hand edit to `"off"` gave `classic.ConfigChange` at 02:49:14.365 and no reload. `register` did not run again. Source: the mod's log files in /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/log, local test on Claude Code 2.1.334, checked 2026-12-01.
- The debug log of run d1 gave the time of a reload of the test mod: `hooks module sw20@row65-market reloaded in 5.7ms`, `in 4.7ms` and `in 4.9ms`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/d1-debug.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- The debug log says where Claude Code reads the options of a plugin: `no pluginConfigs[...].options in user, --settings or managed settings (project settings are not read); every option is its default`. Source: /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/harness/out/d1-debug.log, local test on Claude Code 2.1.334, checked 2026-12-01.
- The type file starts with: "EARLY ACCESS: this surface may change between releases without notice". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:4, checked 2026-12-01.

## Follow-ups
- DEC-152 says "No test showed yet that a hide rule can follow an option while a session runs". This record is that test, and it passed. The decision needs no change. Its Consequences can name this record.
- The spec must say that each change of an option reloads the mod, and that the mod hears `session.start` again. Does the statusline keep its row on the screen through that reload, and what does the mod read again after it? No run here drew a statusline.
- In the full menu the 16 new rows came below the switch, off the screen. Does the description of the switch tell the user to go down or to use the search `Statusline`?
- A stored value that is not `on` or `off` reads as `off`, and the row shows the wrong text. Does the setup of DEC-130 check that value?
- Does the spec want a command of the mod that changes the switch with `$.config.set`? That path is UNVERIFIED (Answer, part 4).
- Side effect: each test session asked for remote managed settings with the dummy key and showed `Remote managed settings failed to load (authentication rejected (401))`. No session sent a prompt to a model, and no sign-in page opened.
- Side effect: in the first run, the notice `Autocompact now defaults to 400k tokens` opened in the throwaway config folder, and one Enter of the test plan went to its first choice, `Apply (all models)`. I made that config folder again. Each later config folder marks the notice as seen before the first start.
- Side effect: `curl` read two docs pages from `code.claude.com` (the mods reference and the manifest reference). The requests held no data of the project.
- Side effect: all test files are in the session scratchpad, in `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row65/` (17 MB). A reboot can clear that folder; the two snapshots of part 1 are in this record. I changed no file under `~/.claude`, `~/.config` or `~/Library/Fonts`, and no file in `~/Dev/ACMElabs/brain-statusline-scratch/`. Each `claude` command, also `claude plugin validate`, ran with a throwaway config folder.

## Next action
None.
