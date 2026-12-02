#!/usr/bin/env bash
# A plain consumer repo. The kept statusline would live in the config folder of the run, which
# a scaffold cannot set (only files and git state reach a run), so the case grades the route and
# the read, not the move back.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
