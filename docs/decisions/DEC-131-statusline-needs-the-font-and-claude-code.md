---
id: DEC-131
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#17 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-269] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-131: The statusline needs the font and Claude Code; no fallback look

The look of the statusline needs the built statusline font (DEC-124), and a mod runs on Claude Code only. Open was what a terminal without the font shows. Peter decided on 2026-12-01 that there is no second look: "the font that is required for the statusline to look correct should be required to enable it - if a user somehow enables it without our font we are nto goign to provide a fallback ui for them - also must have claude-code for the statusline as it's driven by claude-code mods - we're not goign to create a fall back for other clis". The font is a condition to enable the statusline, and no other host gets a statusline.

## Considered Options
- A look with a Nerd Font and no map, and a look with no special font. Not built: Peter decided before the preview of these looks was ready. Each more look is drawing code and test work for a look that Peter does not use.

## Consequences
- The statusline is off until a person enables it. A mod cannot see which fonts a terminal has, so an option of the plugin holds this state, and the setup turns it on after the font is built, installed and mapped in the terminal config. IDEA-022#10 sets the option.
- This changes one rule of DEC-128. Its sentence "with no command, the mod draws the pills" no longer holds: while the statusline is not enabled, the mod draws nothing. The other rules of DEC-128 stay: a person's own `statusLine` command stays until the person agrees to the switch in the setup, and the switch keeps the old statusline.
- A person who enables the statusline without the font sees wrong glyphs: Runic letters for the bar and the ring, and a replacement character for each icon (RES-269). Brain gives no other look. The docs say that the font is necessary.
- Only a terminal that can map a code range to a font can show the statusline: Ghostty, kitty and iTerm2 (RES-269). The spec names the terminals that the setup supports in the first version.
- The Desktop app and the VS Code extension of Claude Code do not have the `StatusLine` site, so nothing shows there. Codex, Gemini and each other host get no statusline and no setup step for it.
- The account data of DEC-125 is on with no more step when the statusline is enabled. It is not asked for while the statusline is off.
- The preview task for the looks (IDEA-022#23) stopped with no result.
