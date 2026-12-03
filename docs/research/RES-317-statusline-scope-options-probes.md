---
id: RES-317
status: resolved # in-progress | resolved
kind: task
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-03
outcome: answered
---
# RES-317: Probes: the mod reads the options of the project and the local settings, a change of a file, and a tree over a statusLine command

## Question
Three questions for the change of SPEC-010 by DEC-215 and DEC-216, on Claude Code 2.1.335:

- **P1.** Inside which hook can the mod first read the project and the local settings with `$.settings.read({ source, key: "pluginConfigs" })`, and does each read return the entry of the plugin? Does the mod have any way to know these values when it registers its hooks?
- **P2.** Does a change of `.claude/settings.json` or `.claude/settings.local.json` in a running session reach the mod: an event, or a reload?
- **P3.** With a `statusLine` command in the user settings and a tree from a hook at the `StatusLine` site, does only the tree show?

## Answer
Sufficient-answer condition: each question has one output that was written before its run, and the run gave that output. Each of the four runs answered at its first run. The type file of 2.1.335 answers the rest.

### P1. The read works in `session.start`, and that hook can register hooks

- `register(on, options)` has no `$`, so the mod cannot read a settings file while `register` runs. Its `options` hold the values of the user settings, `--settings` and the managed settings only (RES-267).
- `session.start` is the first hook where the mod has `$`. The first `session.start` of a process is awaited, and it comes before the first prompt.
- In `session.start`, each read returned the entry of the plugin: the read of the source `project`, the read of the source `local`, and the read with no source.
- The read with no source is the merge of Claude Code. It merges `pluginConfigs` down to one option: the user value where no other file has the option, the project value over the user value, the local value over the project value.
- A hook that the mod registers with `on` inside `session.start` works. The probe registered its `ui.render` hook for the `StatusLine` site there, after the reads, and the site drew its rows with no `$.ui.invalidate`. So the mod can register a hook by a value that it reads in `session.start`.

### P2. An event, and no reload

- No reload: `register` did not run again after a change of the local file or of the project file.
- A new read gives the new value. The row with the new value was on the screen 1.5 s after the write, with a read each 0.5 s.
- Claude Code raises two events at each change. `classic.ConfigChange` came 1.1 s after the write, with `source` `local_settings` or `project_settings`. A `settings.read` event of the engine came 0.1 s after it. Its `layers` held the sources `user`, `project` and `local`, each with the new content of its file.
- The engine also raised one `settings.read` event with these layers at the start of the session.
- The mod has no call that reloads the mod.

### P3. Only the tree shows

On 2.1.335 the tree of the hook showed at the `StatusLine` site, and no row held the output of the command, in fullscreen rendering and in the classic renderer. The pill cells were the same in the two renderers. This is the result of RES-270, run `sl-tree-over-script`, which ran on 2.1.333 in fullscreen rendering only.

### Limits

- Each probe is one run in one session, with a throwaway config folder, a dummy key and no model request.
- P1 did not test the sources `flag` and `policy` in the merge. The type file says that the sources rise in precedence from `user` to `policy`.
- P1 did not measure the time of the reads.
- P2 changed one option of one file at a time. It did not test a file that is removed, or a file that is not JSON.
- `classic.*` hooks do not run where the built-in guard of a Team or Enterprise login loads (RES-272). The `settings.read` event is no classic hook; no run tested it with that guard.
- P3 does not show that the command ran. In the plan `gates.json` of the screen test, the same command shows its output while no hook draws a tree.
- No probe called `on` outside `register` and `session.start`.

## Findings
- Method: each probe is a small mod that draws its answer as text at the `StatusLine` site. A Bun script starts one Claude Code session with the functions of the screen harness (`makeWork`, `prepareWork`, `copyMod`, `startStandIn`, `startSession`), with a throwaway home and config folder, a dummy key and a local stand-in for the API, and reads the rows of the screen. The three settings files held `pluginConfigs["brain@acmelabs"].options`: user `{ a: "user", b: "user" }`, project `{ b: "project", c: "project" }`, local `{ c: "local" }`. Each run made 0 model requests. Source: `scripts/statusline/screen/lib.ts`; the probe files in `~/Dev/ACMElabs/brain-statusline-scratch/session-8/build-results/D80-probes/` (`README.md` holds each question and its expected output); local test on Claude Code 2.1.335, checked 2026-12-03.
- The first line of the type file is `// Written by Claude Code 2.1.335.`, so its declarations are those of 2.1.335. Source: `.claude-plugin/types/claude-code/index.d.ts:1`, checked 2026-12-03.
- `register`: "`on` also works while a `session.start` hook of the plugin's runs, for a hook that depends on what `$` answers there. A hook that must hear everything from the start belongs here: a later one missed what came first". Source: `.claude-plugin/types/claude-code/index.d.ts:14173-14175`, checked 2026-12-03.
- `session.start`: "Fires once per process for each loaded plugin, before the first prompt, then once per fresh load of one (never `/clear`)"; "The first is awaited"; "A later one runs its hooks alone: an enable, a worker respawn, or a reload (changed modules only; all if one hooks `engine.create`/`plugin.register`)"; "It may call `on`: the hook stands inside the plugin's earlier ones, serves before this event settles, and stays if this one then fails. A fresh load starts from what `register` hooks, and this one registers it again". Source: `.claude-plugin/types/claude-code/index.d.ts:6588-6601`, checked 2026-12-03.
- `$.settings.read`: "Resolves with the settings merged over every source, with one source's settings as loaded (`{ source }`), or with the value of one top-level key (`{ key }`)"; "a source with no file answers `{}`"; "The sources (SettingsSource) rise in precedence from `user` to `policy`; with no hook the object is the engine's merge: a scalar from the last source that has it, lists joined, objects merged". Source: `.claude-plugin/types/claude-code/index.d.ts:5045-5056`, checked 2026-12-03.
- The `settings.read` event is "Raised by a plugin's call, and by the engine for its own merge once the loaded plugins or the settings have changed". A read of one key "is the read of the object, projected, and raises no event of its own". Source: `.claude-plugin/types/claude-code/index.d.ts:5049-5062`, checked 2026-12-03.
- "In a background session whose folder is not trusted yet, the merge and every other read leave out the folder's files". Source: `.claude-plugin/types/claude-code/index.d.ts:5057-5059`, checked 2026-12-03.
- `SettingsSource` is `'user' | 'project' | 'local' | 'flag' | 'policy'`: "`user` is ~/.claude/settings.json, `project` .claude/settings.json, `local` .claude/settings.local.json, `flag` what `--settings` and the SDK's inline settings carry, and `policy` the managed settings". Source: `.claude-plugin/types/claude-code/index.d.ts:18296-18304`, checked 2026-12-03.
- The input of the classic hook `ConfigChange` has `source: 'user_settings' | 'project_settings' | 'local_settings' | 'policy_settings' | 'skills'` and an optional `file_path`. Source: `.claude-plugin/types/claude-code/index.d.ts:2544-2548`, checked 2026-12-03.
- `$.plugin` has `name` and `root` only. The mod does not get the plugin id with the marketplace name, which is the key of `pluginConfigs`. Source: `.claude-plugin/types/claude-code/index.d.ts:3065-3078`, checked 2026-12-03.
- The type file names "reload" for no call of `$`: a search for the word found only texts that say what stays or stops at a reload. Source: `grep -n -i reload .claude-plugin/types/claude-code/index.d.ts`, checked 2026-12-03.
- P1, run 1. The mod registered only `session.start`. In that hook it awaited three reads and then called `on("ui.render", { component: "StatusLine" }, ...)`. The screen showed the four rows that the probe expected: `P1 project={"b":"project","c":"project"}`, `P1 local={"c":"local"}`, `P1 merged={"a":"user","b":"project","c":"local"}` and `P1 late-on=yes`. Source: local test on Claude Code 2.1.335, `D80-probes/p1.log`, checked 2026-12-03.
- P2a, run 1. The mod read the local entry each 500 ms and drew the value and a number from the time of `register`. Before the write: `P2a read={"c":"local"} reg=98547`. The runner wrote `c: "local2"` into `.claude/settings.local.json`; 1,544 ms later the row was `P2a read={"c":"local2"} reg=98547`. The number did not change in the 8 s after that write, and not in the 8 s after a write of the project file. Source: local test on Claude Code 2.1.335, `D80-probes/p2a.log`, checked 2026-12-03.
- P2b, run 1. The mod made no read. It counted each `settings.read` event and each `classic.ConfigChange` event. Idle, 4 s: `sr=1 asked=undefined origin={"plugin":"engine","tier":"core"} layers=user,project,local local.c=local project.b=project` and `cc=0`. After the write of the local file: `cc=1 source=local_settings` at 1,127 ms, then `sr=2 ... local.c=local2` at 1,230 ms. After the write of the project file: `cc=2 source=project_settings` at 1,128 ms, then `sr=3 ... project.b=project2` at 1,231 ms. The runner read the screen each 100 ms. Source: local test on Claude Code 2.1.335, `D80-probes/p2b.log`, checked 2026-12-03.
- P3, run 1. One throwaway plan of the screen harness, with the site mod of the harness and the user setting `statusLine: { "type": "command", "command": "echo brain-screen-command" }`, beside the Brain mod with `statusline` at its default `off`. In each renderer: `PASS ... the site mod drew at the StatusLine site`, `PASS ... no row holds "brain-screen-command"`, `PASS ... the pill cells are the same in fullscreen and classic (10 cells)`, `RESULT: pass`. Source: `bun scripts/statusline/screen/run.ts D80-probes/p3-plan.json`, `D80-probes/p3.log`, on Claude Code 2.1.335, checked 2026-12-03.
- With the same command and no tree from a hook, the output of the command shows: the case `command` of the plan `gates.json` waits for the row `brain-screen-command`. Source: `scripts/statusline/screen/plans/gates.json`, checked 2026-12-03.
- The `StatusLine` site: "asked whether or not the person's settings name a `statusLine` command"; a hook "draws its own Box, Text and Link"; "In fullscreen a command keeps one row, blank where nothing is drawn." `isManaged` is "True where managed settings name the command: the engine draws its" output above the site. Source: `.claude-plugin/types/claude-code/index.d.ts:15407-15436`, checked 2026-12-03.

## Follow-ups
- A screen plan of the build must show the Brain mod over a `statusLine` command, and a session whose switch is only in a project or local file. P3 used the site mod, not the Brain mod.
- Side effects: none in `~/.claude`. Each session used a throwaway folder below the temporary folder of the system. The P3 run wrote the type file of Claude Code into `.claude-plugin/types/` of the worktree, which version control ignores.

## Next action
None.
