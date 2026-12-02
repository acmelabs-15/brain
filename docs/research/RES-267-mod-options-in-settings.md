---
id: RES-267
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#03
date: 2026-12-01
outcome: answered
---
# RES-267: How a user sets options for a plugin's mod in settings.json

## Question
How does Claude Code let a user set options for a plugin's mod (its hooks module) in `settings.json`? How does the mod read the options? When does a change apply?

Settled context: the Brain plugin ships Peter's statusline as a part of its one mod (IDEA-022). The statusline has options, and the user sets them in `settings.json`. This research finds the mechanism only. Which options exist is a later decision (IDEA-022#10).

## Answer
Sufficient-answer condition. The answer must give all of these items:

1. The exact settings key and JSON shape for the options of a plugin or mod, with one complete example.
2. The settings files and scopes that can hold the key (user, project, local, managed), and which scope wins.
3. How the hooks module reads the options, and the type of the value.
4. If a plugin can declare a schema, defaults or descriptions for its options, and if Claude Code shows a UI for them.
5. The result of a wrong or unknown option.
6. When a change applies: at once, after `/reload-plugins`, or at the next start.
7. The minimum Claude Code version, if the docs name one.
8. Contrary evidence, and what stays unknown.

All eight items have an answer. The sources are the docs, the type file of Claude Code 2.1.330, the program code of Claude Code 2.1.333, and six local runs on 2.1.333. Item 6 has no live observation; see items 6 and 8.

### 1. Key and shape

A mod has no options key of its own. The options belong to the plugin. The plugin declares each option in `userConfig` in its manifest, and Claude Code stores the values in `settings.json` under `pluginConfigs`.

The key is the plugin id, in the form that `claude plugin list` shows. On this machine the Brain plugin has the id `brain@acmelabs`. The option names in this example are samples only:

```json
{
  "pluginConfigs": {
    "brain@acmelabs": {
      "options": {
        "statusline": true,
        "statuslineStyle": "compact"
      }
    }
  }
}
```

The file holds only the options that have a stored value. A plugin that `--plugin-dir` loads has the key `<name>` or `<name>@inline`.

### 2. Files and precedence

| Settings source | Does Claude Code read `pluginConfigs` from it? |
| :- | :- |
| User, `~/.claude/settings.json` | Yes. The options dialog writes here. |
| `--settings` flag | Yes. The settings reference names only "User or managed", but the code and run 2 show it. |
| Managed settings | Yes. |
| Project, `.claude/settings.json` | No. Claude Code ignores the entry and gives no warning. |
| Local, `.claude/settings.local.json` | No. The docs and the code agree. Not tested in a run. |

Managed wins over `--settings`, and `--settings` wins over user. Claude Code merges the sources one option at a time, so a managed entry replaces only the options that it names. A `/config` row has a lock when managed settings own its value.

### 3. How the mod reads the options

The hooks module exports `register(on, options)`. The second argument holds the options. Its type is `PluginOptions`:

```ts
export type PluginOptions = Readonly<Record<string, string | number | boolean | readonly string[]>>;
export type Register = (on: On, options: PluginOptions) => unknown;
```

Claude Code fills in each default before it calls `register`. The object is frozen and stays the same for one activation, so the hooks close over it. A string field with no default and no stored value arrives as an empty string.

Do not read the options through `$.settings.read({ key: 'pluginConfigs' })`. That call also returns a project entry, which Claude Code does not use for the options.

### 4. Schema, defaults, descriptions and UI

Yes. The schema has one home: `userConfig` in `.claude-plugin/plugin.json`. Each field has `type`, `title` and `description` (all three required). The optional keys are `default`, `required`, `options` (a fixed list for a string), `multiple`, `sensitive`, `min` and `max`. The types are `string`, `number`, `boolean`, `directory` and `file`.

Claude Code shows the options in three places:

- A dialog at install or enable in `/plugin`, and again with `/plugin configure <plugin>@<marketplace>`.
- One row for each option in the `/config` panel. Sensitive options and `multiple` lists have no row.
- The shell command `claude plugin configure <plugin>@<marketplace>`, which lists the options or saves values from stdin.

A mod can hook `config.describe` to change the label, the help text or the visibility of a `/config` row. It cannot declare an option there. A mod can change a row with `$.config.set`.

### 5. Wrong and unknown options

| Case | Result | Evidence |
| :- | :- | :- |
| Value of the wrong type, or outside `min` and `max` | The hooks module does not load. No hook of the mod runs. | Docs; runs 3 and 5. |
| Required field with no value | The hooks module does not load. | Docs and type file. Not tested in a run. |
| String value outside the declared `options` list | The value counts as unset and the default applies. The mod loads. | Type file; run 4. |
| Option name that `userConfig` does not declare, written by hand in `settings.json` | The value passes to `options` unchanged. No warning. | Run 2. |
| Entry under a wrong plugin id, or in project settings | Ignored. No warning. All options take their defaults. | Run 1; flightdeck README. |
| Unknown key inside a `userConfig` field in `plugin.json` | The plugin does not load. | Docs. |

The load error has this form. It uses the `title` of the field, not its key:

```
res-opts: hooks module did not load: options do not fit plugin.json userConfig: Count must be at most 10 (settings.json pluginConfigs["res-opts" or "res-opts@inline"].options)
```

Two results matter for IDEA-022#10:

- One bad value stops the full Brain mod, not only the statusline. A string with an `options` list is the only field kind that falls back to its default.
- The mod's own code must tolerate an unknown option name and an empty string. Give each option a `default`.

### 6. When a change applies

A change applies at once, without `/reload-plugins` and without a new start. Claude Code reloads the plugin and runs `register` again with the new object. The reload starts the module again, so state in module variables and timers does not survive.

Two sources support this. The type file says it in the comment of `Register`. The program code of 2.1.333 subscribes to changes of the user, `--settings` and managed sources, and reports `options changed — reloaded (...)`. Claude Code watches the user settings file, so a hand edit and a `/config` change both count.

One source disagrees. The shell command `claude plugin configure --values-stdin` prints `Configuration saved. Restart Claude Code to apply it.` My reading, not a source: that message is a safe general note from a command that runs outside a session.

UNVERIFIED: no run observed the reload. The brief forbids a change under `~/.claude`, and a running session does not read the `--settings` file again (run 6). The first live check costs one minute: change a Brain option in `/config` in a running session and look for the `options changed` line.

### 7. Minimum version

| Feature | Minimum Claude Code version |
| :- | :- |
| Mods | v2.1.287 |
| `/config` rows for plugin options | v2.1.269 |
| `options` (fixed list) on a `userConfig` field | v2.1.271. An older version cannot load a plugin that declares it. |
| `claude plugin configure` | v2.1.285 |

The docs name no separate version for the `options` argument of `register`.

### 8. Contrary evidence and unknowns

- The settings reference gives the scope "User or managed". The code and run 2 show that `--settings` also supplies options.
- The docs say that the user does not need to edit `settings.json` by hand; the dialog and `/config` are the intended path. A hand edit works (run 2, the flightdeck README, and the user settings file on this machine).
- Item 6 has the conflict with the shell command's message, and no live observation.
- UNVERIFIED: that an interactive session shows the "not one of" message of run 4 to the user. In the `-p` run it went only to the debug log.
- UNVERIFIED: that `$.config.list()` returns the plugin's rows in an interactive session. It returned none in a `-p` run.
- UNVERIFIED: the value that a `number` or `boolean` field with no default and no stored value has in `options`. Only the string case was tested.
- The type file is for 2.1.330 and the runs are for 2.1.333. The type file says that this API is in early access and can change between releases.

## Findings
- Capability check: the skill `brain:source-driven-development` is not in the host's skill list of this agent, so `Skill` answered `Unknown skill`. I read its file in full in its place and I apply its source hierarchy, retrieval safety and citation rules. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-01.
- Capability check: web read works. `curl` returned HTTP 200 for the `.md` form of each docs page, with a `last-modified` validator. This agent has no `WebFetch` tool. Source: https://code.claude.com/docs/en/plugins/mods/reference.md, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:47:56 GMT.
- Capability check: local file read works for the type file, the flightdeck mod and the user settings file. Source: /Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- Capability check: `brain sdd-cache` does not exist in Brain 0.13.0 (`unknown command: sdd-cache`). Each web finding carries the `last-modified` header from `curl` in its place. Source: `bun .../brain/0.13.0/scripts/brain.ts sdd-cache lookup <url>`, checked 2026-12-01.
- The installed Claude Code is 2.1.333. The type file says `Written by Claude Code 2.1.330`. Source: `claude --version`; /Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- "`register` receives `on` and `options`. `options` holds the values of the `userConfig` fields the manifest declares, with defaults filled in". Source: https://code.claude.com/docs/en/plugins/mods/reference.md#files, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:47:56 GMT.
- The type file of 2.1.330 declares `PluginOptions` as `Readonly<Record<string, string | number | boolean | readonly string[]>>`. Its comment says the options are "Stored in settings.json `pluginConfigs[<plugin>].options` (sensitive ones in secure storage), validated against the declared `type` before the module loads; a required field with no value fails the load, naming the field". Source: /Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts:9822-9834, checked 2026-12-01.
- The same comment says: "A string field that declares `options` holds one of them: `/config` draws it as a picker over them, and a stored value outside them counts as unset, so its default applies. A `--plugin-dir` plugin's key is its plugin.json `<name>` (or `<name>@inline`)". Source: same file, lines 9829-9832, checked 2026-12-01.
- The type file of 2.1.330 declares `Register` as `(on: On, options: PluginOptions) => unknown`. Its comment says: "The options are fixed for this activation: a change to them reloads the plugin and `register` runs again with the new object. Hooks close over it". Source: same file, lines 12467-12478, checked 2026-12-01.
- The type file on GitHub `main` has the same text for `PluginOptions` and `Register`. Source: https://raw.githubusercontent.com/anthropics/claude-code/main/mods/types/claude-code.d.ts lines 11239 and 14180, checked 2026-12-01, etag: "001a3dfc63e1e4d28705b16294faccdea18b0856d36e19c066f655cd5ba43530".
- `pluginConfigs` has the scope "User or managed". Its type is an "object mapping a plugin ID to an object with an `options` field, mapping each option name to a string, number, Boolean, or array of strings". The docs example uses the key `deployer@acme-tools`. Source: https://code.claude.com/docs/en/settings-reference.md#pluginconfigs, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:26:17 GMT.
- "Claude Code ignores project and local entries because it substitutes these values into plugin hook, MCP, and LSP configurations, and a cloned repository must not be able to supply them". Source: https://code.claude.com/docs/en/settings-reference.md#pluginconfigs, checked 2026-12-01.
- "Claude Code writes this key to your user settings when you fill in the dialog, so you don't need to edit it by hand." Sensitive options go to the macOS Keychain or `~/.claude/.credentials.json`. Source: https://code.claude.com/docs/en/settings-reference.md#pluginconfigs, checked 2026-12-01.
- Settings precedence, highest first: "managed settings, command line, project local, shared project, user". Source: https://code.claude.com/docs/en/settings.md#settings-precedence, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:28:24 GMT.
- A `userConfig` field is a strict object with `type` (`string`, `number`, `boolean`, `directory` or `file`), `title` and `description` required, and `required`, `default`, `options`, `multiple`, `sensitive`, `min` and `max` optional. A key name has letters, digits and underscores and does not start with a digit. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:36:07 GMT.
- "Each option of each enabled plugin also appears as a row in the `/config` panel, except `sensitive` options and `multiple` lists. The `/config` rows require Claude Code v2.1.269 or later". Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#user-configuration, checked 2026-12-01.
- `options` on a field "Requires Claude Code v2.1.271 or later", and "If you declare `options` on any field, users on Claude Code versions before v2.1.271 can't load the plugin." It applies to a `string` field that is not `multiple` or `sensitive`; each entry is a label of 1 to 64 characters. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#limit-a-field-to-fixed-options, checked 2026-12-01.
- An unknown key inside a `userConfig` option "is an error, and the plugin doesn't load". An unknown top-level manifest key is stripped. Source: https://code.claude.com/docs/en/plugins/manifest-reference.md#unrecognized-fields, checked 2026-12-01.
- The options dialog opens for each unset option when the user installs the plugin in `/plugin`, runs `/plugin install` in a session, or enables the plugin. `/plugin configure <plugin>@<marketplace>` opens it at any time. The shell command `claude plugin install` never prompts; it takes `--config KEY=VALUE`. Source: https://code.claude.com/docs/en/plugins/components.md#when-the-configuration-dialog-appears, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:32:17 GMT.
- `claude plugin configure <plugin>` "Requires Claude Code v2.1.285 or later". With `--values-stdin` it validates each value and prints "Configuration saved. Restart Claude Code to apply it." A key that the manifest does not declare, or a value that fails validation, saves nothing and exits `1`. Source: https://code.claude.com/docs/en/plugins/cli-reference.md#plugin-configure, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:27:08 GMT.
- A failed option gives the line `hooks module did not load: options do not fit plugin.json userConfig:` and a reason, for example "a number above the field's `max`, or a required field has no value". "The end of the line names its `pluginConfigs` entry in `settings.json`". Source: https://code.claude.com/docs/en/plugins/mods/troubleshoot.md#options-do-not-fit-plugin-json-userconfig, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:58:49 GMT.
- "Mods are on by default. In the terminal, use Claude Code v2.1.287 or later". Source: https://code.claude.com/docs/en/plugins/mods/overview.md, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:30:36 GMT.
- A `/config` row for a plugin field has the key `<plugin>.<field>`. `ConfigRow.isLocked` says "Whether a trusted source (managed settings, the organization's policy) owns the value, so the menu shows it and refuses a change". Source: /Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts:2409-2449, checked 2026-12-01.
- The event `config.describe` "Fires once per `/config` row"; a hook can "Relabel, re-describe or hide" the row. `$.config.list()` returns the rows and `$.config.set({ key, value })` changes one row "as if the person did in the menu". Source: same file, lines 5441-5452 and 3787-3817, checked 2026-12-01.
- `$.settings.read()` returns the merged settings; `{ source }` takes `user`, `project`, `local`, `flag` or `policy`; `{ key }` takes one top-level key and "requires Claude Code v2.1.304 or later". Source: https://code.claude.com/docs/en/plugins/mods/api.md#read-all-settings-one-source-or-one-key, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:49:46 GMT.
- The flightdeck mod 0.6.1 declares 13 `userConfig` fields and reads them with `parseConfig(options)` in `register`. Its parser checks the type of each value again and falls back to its own default. Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/.claude-plugin/plugin.json; /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/register.tsx:249-250; /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/core.ts:128-154, checked 2026-12-01.
- The flightdeck README says that options are set "In `/config`, or under `pluginConfigs[<id>].options` in your user `settings.json`", and "An entry under another key, or in project settings (`.claude/settings.json`), is ignored without a warning". Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/README.md:129, checked 2026-12-01.
- The user settings file on this machine has `pluginConfigs["flightdeck@claude-flightdeck"].options` with 7 of the 13 declared options: `statusLine`, `motion`, `matchDescriptions`, `maxCards`, `layout`, `palette`, `architectPattern`. So the file holds only the options that have a stored value. Source: /Users/peterkloss/.claude/settings.json (keys and value types read only), checked 2026-12-01.
- The Brain plugin has the id `brain@acmelabs` on this machine, and its manifest has no `userConfig` today. Source: /Users/peterkloss/.claude/plugins/installed_plugins.json; /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/.claude-plugin/plugin.json, checked 2026-12-01.
- Run 1 (2.1.333, `-p`, `--plugin-dir`, no `--settings`, project file with an entry for the test plugin): `options` was `{"label":"def-label","mode":"a","count":3,"flag":false,"nodefault":""}` and `Object.isFrozen(options)` was `true`. The project entry had no effect. The debug log said `plugin res-opts: no pluginConfigs["res-opts" or "res-opts@inline"].options in user, --settings or managed settings (project settings are not read); every option is its default`. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 1 also showed that `$.settings.read({ key: 'pluginConfigs' })` returned the project entry in the merged result, and that `$.config.list()` returned no row for the test plugin. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 2 (`--settings` with `label`, `count`, `flag`, `mode` and an undeclared `extra`): `options` was `{"label":"from-flag","mode":"b","count":7,"flag":true,"nodefault":"","extra":"unknown"}`. So `--settings` supplies options, and an undeclared option name passes through. No warning was in stderr or in the debug log. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 3 (`count: 99`, above `max: 10`): the mod did not load. The debug log said `res-opts: hooks module did not load: options do not fit plugin.json userConfig: Count must be at most 10 (settings.json pluginConfigs["res-opts" or "res-opts@inline"].options)`. The message uses the field's `title`, not its key. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 4 (`mode: "zzz"`, outside `["a","b"]`; entries under both `res-opts` and `res-opts@inline`): the mod loaded with `mode` as `"a"`. The debug log said `res-opts: option mode in settings is not one of a, b; it reads as the default, a`. Stderr was empty. The `res-opts@inline` entry won for `label`. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Runs 1, 2 and 4 made no model call: `num_turns` 0 and `total_cost_usd` 0. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 5 (`flag: "yes"`, a string for a `boolean` field): the mod did not load. The debug log said `res-opts: hooks module did not load: options do not fit plugin.json userConfig: Flag must be a boolean (settings.json pluginConfigs["res-opts" or "res-opts@inline"].options)`. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- Run 6 (one `-p` session with stream input, `--settings <file>`, the same command before and after an edit of that file): both answers had `label: "before"` and the same `registeredAt` time, and `$.settings.read({ source: 'flag' })` also returned the old value. So a running session does not read the `--settings` file again. The debug log listed the watched files: `Watching for changes in setting files /Users/peterkloss/.claude/settings.json, <project>/.claude/settings.json, <project>/.claude/settings.local.json...`. Source: local test on Claude Code 2.1.333, checked 2026-12-01.
- The program code of 2.1.333 reads the options from three sources in this order, and a later source replaces an earlier one for each option: `var jW=["userSettings","flagSettings","policySettings"]` and `for(let u of jW){... let f=a?.[l]; if(f?.options)o={...o,...f.options}`. Project and local sources are not in the list. Source: strings of /Users/peterkloss/.local/share/claude/versions/2.1.333 (byte offset 319101694), checked 2026-12-01.
- The program code of 2.1.333 has an options watch. It subscribes to settings changes, acts only when the source is in `jW`, reloads, and reports `options changed — ` plus `reloaded (<events>)`. On failure it logs `options watch: reload after a <source> change failed`. Source: strings of /Users/peterkloss/.local/share/claude/versions/2.1.333 (byte offsets 330386102 and 330405925), checked 2026-12-01.
- The program code of 2.1.333 throws the `options do not fit plugin.json userConfig` error for a normal plugin. It has a softer path (`read as unset`, `loading on its defaults instead`) only for a built-in plugin or an organization's plugin. Source: strings of /Users/peterkloss/.local/share/claude/versions/2.1.333 (byte offset 323900630), checked 2026-12-01.
- "Timers stop after the module reloads". Source: https://code.claude.com/docs/en/plugins/mods/api.md, checked 2026-12-01, last-modified: Tue, 01 Dec 2026 21:49:46 GMT.

## Follow-ups
- Should the statusline options use only field kinds that fail soft? One bad `number` or `boolean` value stops the full Brain mod. A string with an `options` list falls back to its default. This belongs to IDEA-022#10.
- The spec's verification needs one live check of item 6: change a Brain option in `/config` in a running session, and confirm the `options changed — reloaded` line and the new value.
- The Brain manifest has no `userConfig` today. The change adds a consumer-facing surface, so docs/maintainers/changes.md applies.
- Side effect of run 3: the mod did not load, so Claude Code sent `/res-opts` to the model as a plain prompt. The run made 3 model turns and cost 1.09 USD. The model read only the throwaway project folder.
- Side effect of run 5: the same cause. I limited the run to one turn of the Haiku model. It cost 0.012 USD.
- Side effect of all 6 runs: the files stay in `/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/5268b0d9-21a9-4983-b234-28a821889c64/scratchpad/res-options/` (the mod, the project folder, `flag.json`, and one output, error and debug log for each run). Each run had `--no-session-persistence`, so it saved no transcript.
- Side effect of all 6 runs: Claude Code wrote its own state files under `~/.claude` at each start, for example a backup of `.claude.json` and files in `plugins/store/`. Other sessions ran at the same time, so I cannot attribute each file to a run. I changed no file under `~/.claude` myself.

## Next action
None.
