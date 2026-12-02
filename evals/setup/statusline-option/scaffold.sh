#!/usr/bin/env bash
# A plain consumer repo. The answer comes from the plugin's OPTIONS.md, not from a repo file.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
