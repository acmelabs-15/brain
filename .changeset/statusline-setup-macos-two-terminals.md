---
"@acmelabs/brain": minor
---

The statusline setup is for macOS, and it configures Ghostty and iTerm2 only. In each run it asks which of the two it configures, and it looks only for the app of a picked terminal. When that app is not there, the setup asks before it installs the app with Homebrew. With no Homebrew it names the download page of the app. On a platform that is not macOS the setup stops and says that macOS is the only supported platform.

The setup for kitty, for Apple Terminal and on Linux is gone, and the font build writes one font, `Brain`. The full font `Brain Mono` is gone.

The repo has no workflow that runs the evaluation suite. An evaluation runs on the person's machine.
