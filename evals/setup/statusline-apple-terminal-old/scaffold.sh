#!/usr/bin/env bash
# A plain consumer repo. A scaffold cannot change the macOS version of the machine, so the history
# gives the check of Apple Terminal with its answer for macOS 15.7.2, and the case grades what the
# setup does when the person then names Apple Terminal.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
