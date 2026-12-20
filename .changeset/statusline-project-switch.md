---
"@acmelabs/brain": patch
---

The statusline shows again on Claude Code 2.1.353 and newer when the switch is in a settings file of the project, `.claude/settings.json` or `.claude/settings.local.json`. From that version, Claude Code leaves the plugin options of these two files out of its merged settings. The mod now reads each settings file by itself, so each option of these files applies as before.
