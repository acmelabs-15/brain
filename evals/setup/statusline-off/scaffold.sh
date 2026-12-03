#!/usr/bin/env bash
# A consumer repo with Brain installed for the project. The switch is on in .claude/settings.json,
# the settings file of the install scope `project` (SPEC-010 R11.8, DEC-215, DEC-217).
# The install scope itself comes from `claude plugin list --json` in the config folder of the run,
# which a scaffold cannot set. The history gives the scope as context, and the case grades the
# commands that follow the request, not the files. In the run, `settings.ts disable` reads the
# scope again: the grader binding-kept holds for a project install and for no install, and it
# fails where the run's config folder has a user install.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
mkdir -p .claude
printf '{ "pluginConfigs": { "brain@acmelabs": { "options": { "statusline": "on" } } } }\n' \
  > .claude/settings.json
