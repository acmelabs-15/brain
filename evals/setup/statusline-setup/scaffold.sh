#!/usr/bin/env bash
# A plain consumer repo, with no statusLine command and no .claude folder. The run's home is a
# throwaway folder of the runner. So the setup asks no question for a statusline of the person's
# own, and its first question is the terminal question (SPEC-010 R11.1).
# The switch goes to the settings file of the install scope (R11.8): for a project install that is
# .claude/settings.json of this repo. The install scope comes from the config folder of the run,
# which a scaffold cannot set, so the case grades the read of the scope and that no write runs
# before the terminal answer.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
