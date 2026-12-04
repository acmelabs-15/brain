---
id: DEC-215
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: SPEC-010#30 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-267, RES-270] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-215: The statusline options are read and written at the scope where the plugin is installed

Peter installs Brain for a project, not for the whole Mac. The setup of the statusline writes its switch into the user settings (DEC-153), and it moves a person's own `statusLine` command out of the user settings (DEC-128). At the test of DEC-214 Peter decided on 2026-12-03, in his own words: "i don't want to install it globally", "the statusline should be installed to whatever scope the plugin is installed to", "brain plugin should not be installed globally". On the question where the switch lives he answered: "You can manually parse path.join(cwd, '.claude', 'settings.json') (and .claude/settings.local.json) in your plugin's initialization logic to read pluginConfigs["<plugin-id>"].options yourself."

What is decided:

1. The mod reads `pluginConfigs["brain@acmelabs"].options` of the project settings and of the local settings itself. A value there applies in that project.
2. The setup writes the switch of the statusline to the settings of the scope where the plugin is installed. With Brain installed for a project, the setup changes no user setting.

Facts that the build must hold to:

- Claude Code gives a mod the options only from the user settings and the managed settings. Its docs say that it ignores a project and a local entry "because it substitutes these values into plugin hook, MCP, and LSP configurations, and a cloned repository must not be able to supply them" (RES-267). So this decision goes around that rule for the mod. Peter had this cost in the question and chose it.
- The mods API has a call for the read: `$.settings.read({ source, key })` with the sources `user`, `project` and `local` (RES-267). The mod has `$` only inside a hook, not when it registers its hooks.
- `claude plugin list --json` gives the scope and the project path of an installed plugin. No variable of a plugin gives the scope. The plugin data folder is one folder for each plugin in the config folder, for each scope.
- A tree of the mod at the `StatusLine` site takes the place of the output of a `statusLine` command (RES-270).
- The font file, the terminal config and the key binding have one place on a Mac. They do not follow a scope.

Open, for the research and the spec change that follow:

- When and how the mod reads the two files, and what a change of a file does while a session runs.
- Which options follow the scope: the switch only, or each option.
- A person's own `statusLine` command in the user settings: the setup for a project must not move it, so the mod must draw over it while the statusline is on in that project, or the Brain statusline does not show.
- The project settings file is shared with each person who clones the repo. A switch there turns the statusline on for a person who has Brain but not the font. The local settings file is for one person.

## Considered Options
- The switch stays in the user settings, and the mod draws over a person's own command. Not chosen by Peter. It needs no read of a project file, and the statusline is then on in each project that has Brain.

## Consequences
- Changes DEC-153: the one switch that the setup stores is not always in the user settings.
- Changes DEC-128 for a project: the setup does not move the person's command there.
- The test of DEC-214 and checkpoint 30 wait for this build. The plan gets new rows, with Peter's approval.
