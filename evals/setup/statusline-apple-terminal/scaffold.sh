#!/usr/bin/env bash
# A plain consumer repo, and a settings file of Apple Terminal in the run's home, which is a
# throwaway folder of the runner. The default profile "Basic" has the East Asian setting off.
# The script reads this file; the settings of the real Apple Terminal are out of reach.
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
  <string>Basic</string>
  <key>Startup Window Settings</key>
  <string>Basic</string>
  <key>Window Settings</key>
  <dict>
    <key>Basic</key>
    <dict>
      <key>name</key>
      <string>Basic</string>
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
    </dict>
  </dict>
</dict>
</plist>
PLIST
