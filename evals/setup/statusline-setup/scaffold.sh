#!/usr/bin/env bash
# A plain consumer repo. The statusline setup writes nothing in a repo, and the run's home is
# a throwaway folder of the runner, so the case needs no other file.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
