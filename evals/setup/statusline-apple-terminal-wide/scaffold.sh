#!/usr/bin/env bash
# A plain consumer repo, and a settings file of Apple Terminal in the run's home, which is a
# throwaway folder of the runner. The one profile "Wide" is the default profile, and it has
# the setting "Unicode East Asian Ambiguous characters are wide" on.
set -euo pipefail
git init -q .
printf '{ "name": "probe", "version": "0.0.1" }\n' > package.json
mkdir -p "$HOME/Library/Preferences"
cat > "$HOME/Library/Preferences/com.apple.Terminal.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Default Window Settings</key>
  <string>Wide</string>
  <key>Startup Window Settings</key>
  <string>Wide</string>
  <key>Window Settings</key>
  <dict>
    <key>Wide</key>
    <dict>
      <key>name</key>
      <string>Wide</string>
      <key>type</key>
      <string>Window Settings</string>
      <key>ProfileCurrentVersion</key>
      <real>2.09</real>
      <key>FontHeightSpacing</key>
      <real>1</real>
      <key>FontWidthSpacing</key>
      <real>1</real>
      <key>columnCount</key>
      <integer>120</integer>
      <key>rowCount</key>
      <integer>30</integer>
      <key>EastAsianAmbiguousWide</key>
      <true/>
    </dict>
  </dict>
</dict>
</plist>
PLIST
