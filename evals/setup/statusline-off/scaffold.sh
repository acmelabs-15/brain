#!/usr/bin/env bash
# A plain consumer repo. The binding and the switch live in the config folder of the run, which a
# scaffold cannot set and the run's sandbox cannot read or write. So the history gives the dry run
# and the question, and the case grades the commands that follow the yes, not the files.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
