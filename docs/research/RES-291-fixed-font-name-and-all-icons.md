---
id: RES-291
status: resolved # in-progress | resolved
outcome: answered
kind: research
from: IDEA-022#66
date: 2026-12-01
---
# RES-291: A fixed name for the statusline font, and each icon in the font

## Question
For the statusline font of the Brain plugin, in two parts:

- (A) Does a terminal that runs (Ghostty first, then kitty and iTerm2) show a changed font file under the same family name after a config reload, after a new window or tab, or only after a restart of the terminal? Which other ways let the font keep one fixed name?
- (B) Can the font build put each icon of the Nerd Font into the statusline font at the height of a capital letter, so that a changed icon option needs no new build?

Needed by IDEA-022#46 ("Which family name does a built statusline font get?") and a possible change of DEC-136.

## Answer
The two parts have an answer. Some points need a look in a terminal, and a prepared test covers each of them. This row opened no window and installed no font.

- Part A: "Reload Configuration" does not show a changed font file under the same family name. The source of Ghostty 1.4.0 settles that. A reload and a new window or tab use the font that Ghostty has in memory. A restart of Ghostty loads the font again.
- Part B: yes. A proof on Bun built a font with a scaled copy of each icon: 10616 copies, 2.2 MB, 0.24 seconds. A changed icon option then needs no build and no new window. The mod needs a table from each icon name to its code.
- The user asked if the icons are already in the font. They are in the terminal font (the Nerd Font), at their own codes and at the size of the Nerd Font. The statusline font of today holds 62 glyphs, and 11 of them are icons. Ghostty sets the size of a glyph by its code, so a scaled copy must be at a code that has no Nerd Font rule.

Sufficient-answer condition. Part A: the record says what macOS does when a font file in `~/Library/Fonts` is replaced by a file with the same family name (A1). It says what Ghostty loads and what its "Reload Configuration" action reloads, from the source of the installed version (A2). It says the same for kitty and iTerm2, in short (A3). It lists other ways to keep one fixed name, each with its cost (A4). It holds a prepared test that the user starts himself in Ghostty, with the exact steps (A5). Part B: the record gives the count and the code ranges of the icons in the source Nerd Font and the scale rule of today (B1). It gives a measured proof on Bun of a font with a scaled copy of each icon (B2). It says what the mod must hold to find the code of a copy (B3). It says what each terminal does with a map of a range of that size (B4). It says what changes for the user (B5). Each claim that is not confirmed is marked UNVERIFIED with the exact test. The Findings and the prepared tests meet each part.

In this record, `S` is the scratch folder of this row:

```
/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66
```

### A1. macOS: a replaced font file with the same family name
The Apple docs do not say what a program gets after a font file is replaced. They say three things. A registered font is found through a font descriptor. A registered file "shouldn't be moved or renamed". A program that wants to know about added or removed fonts must subscribe to a notification.

This row measured Core Text in one process, with a font that only that process registered. Nothing was installed. The results:

- After the file was replaced, each new font object in that process still held the data of build 1. That was true for a replacement by rename and for a write into the same file. It was true 5 seconds later, and after the process removed the registration and made it again.
- A second file with a new file name and the same family name gave the data of build 2 at once. After build 1 was removed, the family name gave only build 2.
- A new PostScript name in a file with the same file name did not help. The match by family name then found no font.

So, in one process, Core Text keeps the data of a font file by its path. A font tool vendor (Glyphs) reports the same for installed fonts: the font cache of macOS "depends on the file name of the font file".

What stays open for a font in `~/Library/Fonts`. macOS finds those fonts through its font server, not through a registration of the process.

- UNVERIFIED: that a running program keeps the old data there too. Test: steps 4 to 8 of A5.
- UNVERIFIED: how many seconds a new process needs to see the new file. Test: the probe of step 4 of A5. An earlier session observed that macOS needs a few seconds before a running program knows a new font.

### A2. Ghostty 1.4.0
What the source settles:

1. Ghostty keeps the loaded fonts in a font grid. Each window, tab and split asks for the grid of its key. If a grid with that key exists, Ghostty uses it and loads no font.
2. The key is made from the font size, the dpi of the display, the font names of the config, the codepoint map and the metric changes. It holds no data of a font file. A changed file with the same family name does not change the key.
3. "Reload Configuration" reads the config file and gives it to each window, tab and split. Each of them asks for its grid again. With a config that did not change, the key is the same, so each of them gets the grid that is in memory.
4. A new window or tab asks in the same way. It gets the same grid when its font size and its display are the same.
5. A grid looks up the font of a `font-codepoint-map` line one time, at the first code that it must draw. It keeps the result while it lives, also the result "not found". It also keeps each glyph that it drew.
6. A grid is destroyed only when no window, tab or split uses it.
7. Ghostty does not listen for a change of the installed fonts.

So Ghostty loads the font again in three cases only: after a restart, when the key changes, or when the last user of the grid closes. A different font size and a display with a different scale also give a new key.

What only a look settles:

- What Core Text gives the Ghostty process when Ghostty looks the family name up again. The process test of A1 says: the old data for the same file name, and the new data for a new file name.
- If a changed `font-codepoint-map` line changes a window that is open. The source says yes: a reload gives each open window a new grid when the key changes. The docs of the option and an earlier session say no: only new windows and tabs. UNVERIFIED. Test: Look 1 and Look 7 of A5.

One more result for the setup: if the map line is reloaded before macOS knows the font, the grid keeps "not found" for its lifetime. The setup must wait until Core Text finds the font, and only then change the config.

### A3. kitty and iTerm2
- kitty 0.51.1. A config reload clears the font caches of kitty, builds the symbol map again and looks each family name up again. Then it sets the font of each window again. So a reload does more than in Ghostty. But kitty keeps one list of all installed fonts from Core Text for the lifetime of the process. UNVERIFIED: that a reload shows a replaced file with the same name. Test: the steps of A5 in kitty, with a `symbol_map` line and the reload key (ctrl+cmd+,).
- iTerm2. A Special Exception holds a start code, a count, a font name and, as an option, a different code range in the font. iTerm2 makes the font from the name when it builds the font table of a profile. UNVERIFIED: when iTerm2 builds that table again, and what a running iTerm2 shows after a file is replaced. Test: the steps of A5 in iTerm2, with Special Exceptions for U+16F0 and U+10F0F0-U+10F0F1.

### A4. Ways to keep one fixed name
| Way | What a build changes | What the user does after a build | Cost and evidence |
| --- | --- | --- | --- |
| 1. A new family name for each build (today) | The font file, the family name and the map line | Opens a new window | Old files stay until the build removes them, and macOS font fallback can pick an old one (RES-269). The config changes at each build. |
| 2. A fixed family name and file name, and a restart of the terminal | The font file only | Quits the terminal and starts it again | A restart ends each program that runs in the terminal. By the Ghostty source this is the one sure way with a config that does not change. UNVERIFIED: that the new process gets the new file at once. Test: Look 9 of A5. |
| 3. A fixed family name, a new file name for each build, and a changed form of the map line | The file name and one config line; the family name stays | Uses "Reload Configuration" | The build must remove the old file. By the process test Core Text gives the new data for a new file name. By the Ghostty source a changed map line gives a new grid. UNVERIFIED in Ghostty. Test: Look 8 of A5. Unknown for kitty and iTerm2. |
| 4. A font that changes rarely (part B), with way 1 or way 2 for a rare build | Nothing for a changed icon option | Nothing for a changed icon option | The font is 2.2 MB, and the mod needs a name table. A build is still necessary after a new Nerd Fonts release, a change of the terminal font, or a Brain update that changes a shape. |
| 5. A fixed family name and a new PostScript name, with the same file name | The font file | - | Does not work. In the process test the match by family name found no font. |

Two rules apply to each way. The build must replace the font file in one step, with a write to a temporary name and a rename: `Bun.write` writes into the file that exists. UNVERIFIED: what a write into the file does to a terminal that has the file loaded; this row made no test for that, because a failure can end the terminal. With a fixed family name, the build must remove each old file, or two files have the same family name.

### A5. The test in Ghostty (prepared, not run)
The test font has its own family name, "Statusline Name Test". It touches no other font. It adds one line to the Ghostty config, for three codes that no other line maps.

| File | What it holds |
| --- | --- |
| `S/a5/build-1/StatuslineNameTest.ttf` | Build 1. U+16F0 and U+10F0F0 show the digit 1. |
| `S/a5/build-2/StatuslineNameTest.ttf` | Build 2. U+16F0 and U+10F0F0 show the digit 2. U+10F0F1, which build 1 does not have, shows the letter N. |
| `S/a5/probe.py` | Prints what Core Text gives a new process for the family name. It only reads. |
| `S/a5/make.sh` | Makes the two builds again and checks them. |
| `S/a5/look.zsh` | Holds the look command. |

The three codes have different jobs:

- U+16F0 is a Runic letter that the system font Apple Symbols holds. A window shows a digit there only when the map line applies to it. With no map it shows the Runic letter.
- U+10F0F0 is a private-use code that no other font holds. A window can show the digit there through the map or through macOS font fallback.
- U+10F0F1 is in build 2 only. It shows what a window does with a code that is new in a build.

A reboot can clear the scratch folder. Copy the folder `S/a5` to a different place first if the test is for a later day, and change the paths below.

The look command, for each look, in zsh. The first bracket is the map, the second is the private-use code, the third is the new code:

```
printf '[\u16F0 ] [\U0010F0F0 ] [\U0010F0F1 ]\n'
```

The probe command:

```
uv run --quiet --with pyobjc-framework-CoreText python3 -I /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/probe.py once
```

The steps:

1. Save a copy of the config. This writes one file into the scratch folder.

   ```
   cp ~/.config/ghostty/config /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/ghostty-config.before
   ```

2. Install build 1. This adds one file to `~/Library/Fonts`. Run the probe until it prints `build 1`.

   ```
   cp /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/build-1/StatuslineNameTest.ttf ~/Library/Fonts/StatuslineNameTest.ttf
   ```

3. Add the map line. This adds one line at the end of the Ghostty config. Then use the menu Ghostty, "Reload Configuration". Look 1: in the window that was open before. Then open a new window (Cmd+N). Look 2: in the new window.

   ```
   echo 'font-codepoint-map = U+16F0,U+10F0F0-U+10F0F1=Statusline Name Test' >> ~/.config/ghostty/config
   ```

4. Replace build 1 by build 2 in one step. This changes the one font file. Run the probe and write down what it prints; run it again after 10 seconds if it prints `build 1`. Look 3: in the window of Look 2, with no reload.

   ```
   cp /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/build-2/StatuslineNameTest.ttf /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/staged.ttf
   mv -f /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/staged.ttf ~/Library/Fonts/StatuslineNameTest.ttf
   ```

5. Use "Reload Configuration". This changes nothing on the machine. Look 4: in the same window.
6. Open a new tab (Cmd+T). Look 5. Open a new window (Cmd+N). Look 6.
7. Change the form of the map line. The family name and the three codes stay. This changes the one test line of the config. Use "Reload Configuration". Look 7: in a window that was open before.

   ```
   sed -i '' 's/^font-codepoint-map = U+16F0,U+10F0F0-U+10F0F1=Statusline Name Test$/font-codepoint-map = U+16F0,U+10F0F0,U+10F0F1=Statusline Name Test/' ~/.config/ghostty/config
   ```

8. Only if the first bracket of Look 7 shows the digit 1: give the font a new file name. This adds one font file, removes the old one and changes the test line again. Run the first two lines, and run the probe until it lists only `StatuslineNameTest-2.ttf`. Then run the `sed` line and use "Reload Configuration". Look 8: in a window that was open before.

   ```
   cp /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/build-2/StatuslineNameTest.ttf ~/Library/Fonts/StatuslineNameTest-2.ttf
   rm ~/Library/Fonts/StatuslineNameTest.ttf
   sed -i '' 's/^font-codepoint-map = U+16F0,U+10F0F0,U+10F0F1=Statusline Name Test$/font-codepoint-map = U+10F0F0-U+10F0F1,U+16F0=Statusline Name Test/' ~/.config/ghostty/config
   ```

9. Only if no look showed the digit 2 in the first bracket: quit Ghostty (Cmd+Q) and start it again. Look 9. Caution: this step ends each program that runs in Ghostty, also a Claude Code session.
10. Remove the test. This removes the font files and each test line. The `diff` command prints nothing when the config is the same as before. Then use "Reload Configuration".

    ```
    rm -f ~/Library/Fonts/StatuslineNameTest.ttf ~/Library/Fonts/StatuslineNameTest-2.ttf
    sed -i '' '/=Statusline Name Test$/d' ~/.config/ghostty/config
    diff /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/a5/ghostty-config.before ~/.config/ghostty/config
    ```

What the first bracket of each look tells:

| Look | When | The sources expect | What the result tells |
| --- | --- | --- | --- |
| 1 | Build 1, a new map line, a reload; a window that was open before | The digit 1 by the source; the Runic letter by the docs | The digit 1: a changed map line changes a window that is open. The Runic letter: only new windows and tabs get it. |
| 2 | A new window | The digit 1 | The test font and the map line work. |
| 3 | The file is replaced; no reload | The digit 1 | The digit 2: Ghostty shows a replaced file at once. |
| 4 | A reload | The digit 1 | The digit 2: "Reload Configuration" is sufficient for a fixed name. The source says the opposite. |
| 5, 6 | A new tab, a new window | The digit 1 | The digit 2: a new tab or window is sufficient. |
| 7 | A changed map line and a reload | Not known | The digit 2: a fixed family name and file name work with a changed map line and a reload. |
| 8 | A new file name, a changed map line and a reload | The digit 2 | The digit 2: way 3 of A4 works in Ghostty. |
| 9 | A restart | The digit 2 | The digit 2: way 2 of A4 works. |

The other two brackets add detail. If the second bracket shows a different digit than the first, the window draws that code through macOS font fallback and not through the map. If the third bracket shows the letter N while the first shows the digit 1, the window found the new file for the new code, and the map still uses the old font.

### B1. The icons of the source Nerd Font
`GoogleSansCodeNerdFont-SemiBold.ttf` (Nerd Fonts 3.5.1) has 11573 glyphs. The name list of Nerd Fonts 3.5.1 has 10995 names for 10617 codes, and the font holds each of these codes. Each is a simple glyph. One has no outline: `cod-blank` (U+EC03).

| Codes | Icons | Icon sets |
| --- | --- | --- |
| U+23FB-U+23FE, U+2665, U+26A1, U+2B58 | 7 | `iec` and 2 codes of `oct`; not private-use codes |
| U+E000-U+E0D7 | 51 | `pom`, `pl`, `ple` |
| U+E200-U+E3E3 | 398 | `fae`, `weather` |
| U+E5FA-U+E958 | 795 | `custom`, `seti`, `indent`, `dev` |
| U+EA60-U+F533 | 2470 | `cod`, `fa`, `extra`, `linux`, `oct` |
| U+F0001-U+F1AF0 | 6896 | `md` |

The build of today copies only the icons that its command line names (`icon:CP:SRC_CP`): 11 icons, at U+100010 to U+10001A. Its rule: one scale for both axes, the smaller of cap height / icon height and 1700 units / icon width. It then puts the middle of the icon at the middle of the cell (x 600) and at the middle of a capital letter (y 716).

### B2. The proof: a font with each icon
The proof is `S/allicons/build-all.ts`, on Bun 1.4.4, with no library. It uses the reader and the writer of the RES-274 proof with no change, and a corrected copy function.

| Measure | Result |
| --- | --- |
| Glyphs | 10619: `.notdef`, 2 bar pieces and 10616 copies |
| File size | 2,215,712 bytes. The font of today has 10,532 bytes: the proof is 210 times larger. |
| Build time | 0.24 seconds for the whole command (5 runs: 0.26, 0.24, 0.24, 0.24, 0.24), on an Apple M1 Pro |
| Icons that the rule cannot scale | 1: `cod-blank`, which has no outline |
| Check | `check-all.py` with fontTools: all checks pass. Each copy equals a fontTools copy point for point. |
| Load | Core Text and FreeType load the file with no install. Core Text gives a glyph for 10616 codes. |

The code of a copy. The proof puts the copy of the icon at code C at `0x100000 + (C & 0xFFFF)`: the same last 4 hex digits, in plane 16. No two icons get the same code in release 3.5.1. The copies need three ranges:

- U+100001-U+101AF0: the 6896 `md` icons.
- U+1023FB-U+102B58: the 7 icons that are not at private-use codes.
- U+10E000-U+10F533: the other 3713 icons.

One map line for U+100000-U+10FFFF covers them. Ghostty 1.4.0 has no Nerd Font rule for a code of plane 16, so it does not change the size of a copy. The range U+100001-U+10001F overlaps the map line of today (U+100000-U+10001F): the icons of today are at U+100010 to U+10001A.

What the scale rule does to 10616 icons:

- 8682 copies are as high as a capital letter (1432 units, less 0 to 6 units of rounding).
- 1934 copies are lower, because the width limit of 1700 units applies: 1161 are under 90% of the cap height, 486 under 75% and 126 under 50%. The lowest are lines: `cod-remove` (9%), `fa-window_minimize` (11%), `oct-dash` (16%).
- 9125 copies are wider than one cell, as the icons of today are.
- The rule makes a small icon large. 25 icons are less than half as large as the other icons of their set, and the rule gives them the full size: `md-circle_small` is scaled 4.3 times and then equals `md-circle` in size.
- The 40 Powerline shapes (`pl`, `ple`) are made to fill a cell. A copy at the height of a capital letter has no use.

Two differences from the Python build, found by the check:

- `build-font.py` moves an icon by its left side bearing less its xMin before it scales the icon. In 875 icons these two values differ by 1 unit. The proof copies the points with no such move, so those copies differ from a Python build by 1 unit at most. For 11 icons the stored bounding box is 1 unit off, and the copy is 2 units off the middle of the cell.
- The copy function of the RES-274 proof gave other points than fontTools for 145 icons: contours of one point, and a last off-curve point at the place of the first point. The proof of this row corrects that.

### B3. What the mod must hold
The value of an icon option is a Nerd Font name (DEC-136). The mod must turn the name into a code. A rule turns the code into the code of the copy (B2), so the table is the same for each machine and each build.

A mod can hold the table. The type file of the mods API says that a mod has no Node, that it can import a file of the plugin that is a `.ts` or `.js` module, and that `$.fs.read` reads a file under `$.plugin.root`, up to 4 MiB. It cannot import a `.json` file.

| Where the table comes from | Size | Cost |
| --- | --- | --- |
| The plugin ships the name list as a module or a data file | 252,623 bytes as lines `name code`; 296,605 bytes as JSON; `glyphnames.json` is 545,560 bytes | Brain then distributes the name list. The list is under the MIT License of Nerd Fonts, which asks for its copyright and permission notice. The list changes with each Nerd Fonts release. |
| The build writes the table from the user's Nerd Font | 10617 names | No download. The font file holds one name for each code in its `post` table. But 378 names of the list are second names that the font does not hold, and 2 icons of today use such a name: `fa-check_circle` and `custom-folder_git`. |
| The build downloads `glyphnames.json` of the release that the font names | 545,560 bytes | A network step at setup. |
| The option holds the code or the character, not the name | No table | This changes DEC-136. |

The rule `0x100000 + (C & 0xFFFF)` needs no table from a code to its copy. Its limits:

- It does not replace the table from a name to a code.
- It gives two icons the same code if the `md` set grows by 2314 icons (above U+F23FA), or if Nerd Fonts names a code below U+1AF1. The build can find that and stop.
- A different rule keeps the codes of today free, for example an offset of 0x14000 for the `md` set (U+104001-U+105AF0).

UNVERIFIED: that Claude Code loads a module of 250 KB to 300 KB as a part of a mod. Test: put the table into a `.ts` file of a test mod and run `claude plugin validate <dir>`.

### B4. A map of a range of that size
| Terminal | Setting | What the size of the range costs |
| --- | --- | --- |
| Ghostty 1.4.0 | `font-codepoint-map = U+100000-U+10FFFF=<family>` | Nothing. The map is a list of ranges, and the lookup goes through the list. A code that the mapped font does not hold goes to the normal font lookup. |
| kitty 0.51.1 | `symbol_map U+100000-U+10FFFF <family>` | Nothing. The lookup goes through the list of ranges. kitty draws a wide private-use glyph across the space after it, as Ghostty does. |
| iTerm2 | One Special Exception: a start code, a count and a font name | Nothing. The lookup is a map of ranges. iTerm2 can also map a range to a different range in the font. |

UNVERIFIED: the look of the 2.2 MB font in each terminal. The font was not installed. Test for Ghostty: the look test below.

### B5. What changes for the user
- Today (DEC-136): a changed icon option needs the setup again (a font build, a new map line) and a new terminal window.
- With each icon in the font: the mod turns the new name into a code and draws that code. The font and the terminal config stay as they are. The new icon shows when the statusline is drawn again. No build and no new window are necessary.
- A font build is then necessary only at the first setup, after a new Nerd Fonts release with icons that the user wants, after a change of the terminal font, and after a Brain update that changes a shape of the statusline font.
- A name that the table does not hold, and a code that the font does not hold, still need a rule in the spec (DEC-136 names this).

Look test for part B in Ghostty (prepared, not run). It adds one font file and one config line, and it leaves the line of "Statusline Bar 18" as it is.

```
cp /private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/9d9a0591-ec7c-4aba-9a43-100483f1193d/scratchpad/row66/out/AllIconsProof.ttf ~/Library/Fonts/StatuslineAllIconsProof.ttf
echo 'font-codepoint-map = U+100020-U+10FFFF=Statusline All Icons Proof' >> ~/.config/ghostty/config
```

Wait 10 seconds, use "Reload Configuration" and open a new window. The first line shows 5 copies between two capital letters; the second line shows the same 5 icons from the terminal font.

```
printf 'F \U0010EC7D  \U0010F058  \U00100256  \U0010E702  \U0010EA84  F\n'
printf 'F \uEC7D  \uF058  \U000F0256  \uE702  \uEA84  F\n'
```

To remove it, run these two lines and use "Reload Configuration":

```
rm -f ~/Library/Fonts/StatuslineAllIconsProof.ttf
sed -i '' '/=Statusline All Icons Proof$/d' ~/.config/ghostty/config
```

### Contrary evidence and what stays unknown
Contrary evidence:

- The user expects that "Reload Configuration" works with a font of the same name. The source of Ghostty 1.4.0 says that a reload with a config that did not change loads no font.
- The docs of `font-codepoint-map` say that a change applies only to new windows and tabs. The source of the same version gives each open window a new grid when the map changes.
- The user describes the statusline font as a changed Nerd Font that already holds the icons. The font of today holds 62 glyphs and 11 icons (RES-269, RES-274).
- "Each icon at the height of a capital letter" is true for 82% of the icons. The width limit makes 18% lower, and the rule makes small icons large (B2).
- The 11 icons in `StatuslineBar18.ttf` are not equal to the copies of the proof point for point. Three that were compared differ by 2 or 3 units, or in the count of points. The cause is not known.
- A font tool vendor writes that macOS 15 and later handle a font that is installed again better, and that "You may occasionally still need to restart an app".

Unknown, each with its test:

- UNVERIFIED: each look of A5 in Ghostty. Test: A5.
- UNVERIFIED: the time until a new process sees a replaced file in `~/Library/Fonts`. Test: the probe of A5.
- UNVERIFIED: kitty and iTerm2 after a replaced file. Test: the steps of A5 in those terminals (A3).
- UNVERIFIED: the look of the copies in a terminal. Test: the look test of B5.
- UNVERIFIED: a mod with a table of 250 KB to 300 KB. Test: `claude plugin validate` (B3).
- UNVERIFIED: a write into a font file that a running terminal has loaded. No test is prepared, because a failure can end the terminal.
- Not examined: Linux, where Ghostty and kitty find fonts through Fontconfig.

## Findings

### Capability check
- The Skill tool loaded `brain:source-driven-development`; its source hierarchy, retrieval safety and citation rules apply here. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-01.
- Local file reads answered, and `uv run --with fonttools` read the tables of the Nerd Font with no install into the system Python. Source: command `uv run --quiet --with fonttools python3 -I S/scripts/survey.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- Web reads answered: raw GitHub files, the source archive of Ghostty 1.4.0 and the Apple docs gave HTTP 200. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/glyphnames.json (SHA-256 `d2fa6615a38eb527462cb71ff17aa44b1d6453d437ed263ab8d5b458393669e8`) and https://codeload.github.com/ghostty-org/ghostty/tar.gz/refs/tags/v1.4.0 , checked 2026-12-01.
- The Ghostty on this machine is version 1.4.0 with the font engine `coretext`; Bun is 1.4.4; macOS is 27.2.1. kitty and iTerm2 are not installed. Source: commands `/Applications/Ghostty.app/Contents/MacOS/ghostty --version`, `bun --version`, `sw_vers`, `which kitty` and `ls /Applications`, checked 2026-12-01.

### macOS and Core Text
- The Core Text header says that a font file "shouldn't be moved or renamed" after fonts are registered from it. Source: /Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk/System/Library/Frameworks/CoreText.framework/Headers/CTFontManager.h:160 (SDK 27.2) and https://developer.apple.com/documentation/coretext/ctfontmanagerregisterfonturls(_:_:_:_:) , checked 2026-12-01.
- Core Text posts `kCTFontManagerRegisteredFontsChangedNotification` "when fonts are added or removed", and "The client is responsible for registered with the distributed notification center to receive notifications for changes to the session or user scopes". Source: /Applications/Xcode.app/Contents/Developer/Platforms/MacOSX.platform/Developer/SDKs/MacOSX.sdk/System/Library/Frameworks/CoreText.framework/Headers/CTFontManager.h:563-566 and https://developer.apple.com/documentation/coretext/kctfontmanagerregisteredfontschangednotification , checked 2026-12-01.
- A font registered with the scope `process` "is available to the current process for the duration of the process unless directly unregistered"; a font of the scope `user` is available to all processes of the user session and of later sessions. Source: https://developer.apple.com/documentation/coretext/ctfontmanagerscope/process and https://developer.apple.com/documentation/coretext/ctfontmanagerscope/user , checked 2026-12-01.
- In one process, with a font registered for that process only: after the file was replaced by a rename, a new font by name and a new font by descriptor match still gave build 1 (3 glyphs, no U+10F0F1). The result was the same 5 seconds later, after unregister and register, and with a write into the same file. Source: commands `uv run --quiet --with pyobjc-framework-CoreText python3 -I S/a1/ct-replace.py S/a5/build-1/StatuslineNameTest.ttf S/a5/build-2/StatuslineNameTest.ttf S/a1/work rename` and the same command with `inplace`, on macOS 27.2.1, checked 2026-12-01.
- In the same test with no font object left from build 1, unregister and register again still gave build 1. When no font object was made before the replacement, the font had the version name of build 1 and the 4 glyphs of build 2. Source: command `uv run --quiet --with pyobjc-framework-CoreText python3 -I S/a1/ct-variants.py S/a5/build-1/StatuslineNameTest.ttf S/a5/build-2/StatuslineNameTest.ttf S/a1/work drop` and the same command with `nokeep`, checked 2026-12-01.
- A second file with a new file name and the same family name gave build 2 at once (4 glyphs, U+10F0F1), by name and as the first match; the match listed 2 fonts. After build 1 was unregistered and removed, the match listed only build 2. Source: command `uv run --quiet --with pyobjc-framework-CoreText python3 -I S/a1/ct-variants.py S/a5/build-1/StatuslineNameTest.ttf S/a5/build-2/StatuslineNameTest.ttf S/a1/work newpath2`, checked 2026-12-01.
- With a build 2 that has a different PostScript name under the same file name, the match by family name found no font after the replacement, and a font by name still gave build 1. Source: command `uv run --quiet --with pyobjc-framework-CoreText python3 -I S/a1/ct-replace.py S/a5/build-1/StatuslineNameTest.ttf S/a1/newps/StatuslineNameTest.ttf S/a1/work rename`, checked 2026-12-01.
- A guide of the font tool vendor Glyphs (not an Apple source) says that a font installed again under the same name can show old or broken glyphs, that "the macOS font cache depends on the file name of the font file", and that on macOS 15 or later "You may occasionally still need to restart an app", while a font that is installed again works "most of the time". Source: https://glyphsapp.com/learn/eliminating-font-cache-problems#workarounds-avoid-cache-problems , checked 2026-12-01.
- `Bun.write` of Bun 1.4.4 writes into a file that exists (the same inode). A write to a temporary name and a rename gives a new file (a new inode). Source: command `bun S/a1/inode.ts S/a1/work/inode-test.bin`, checked 2026-12-01.

### Ghostty: when a font is loaded
- The menu item "Reload Configuration" calls `reloadConfig:` of the app delegate. That reads the config file again and calls `ghostty_app_update_config`, which calls `updateConfig` of each surface (a window, tab or split). Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/macos/Sources/App/MainMenu.xib#L103-L107 , https://github.com/ghostty-org/ghostty/blob/v1.4.0/macos/Sources/App/AppDelegate.swift#L1003-L1004 , https://github.com/ghostty-org/ghostty/blob/v1.4.0/macos/Sources/Ghostty/Ghostty.App.swift#L144-L161 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/App.zig#L172-L176 , checked 2026-12-01.
- `updateConfig` of a surface makes a new derived config, with the font config and the codepoint map of the new file, and then always calls `setFontSize`. `setFontSize` asks the set of shared font grids for a grid with `font_grid_set.ref(&self.config.font, self.font_size)` and sends that grid to the renderer. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/Surface.zig#L1803-L1868 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/Surface.zig#L2536-L2568 , checked 2026-12-01.
- `ref` makes a key from the font config and the font size. If the set holds a grid with that key, `ref` returns that grid ("found cached grid for font config") and loads nothing. It builds a new font collection only for a key that the set does not hold. A new surface uses the same `ref` call. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/SharedGridSet.zig#L96-L154 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/Surface.zig#L528-L534 , checked 2026-12-01.
- The key is a hash of the font size in points, the dpi of the display in x and y, the font descriptors, the codepoint map (each range and the descriptor of each entry, in their order), the metric modifiers and the FreeType flags. The key holds no data of a font file: no path, no date and no version. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/SharedGridSet.zig#L736-L756 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/CodepointMap.zig#L69-L79 , checked 2026-12-01.
- A grid is destroyed only when its count of users goes to zero. The renderer releases the old key after it gets a new grid. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/SharedGridSet.zig#L413-L431 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/renderer/Thread.zig#L397-L400 , checked 2026-12-01.
- A grid looks up the font of a codepoint map entry at the first code of that entry that it must draw. It keeps the result in `descriptor_cache` for its lifetime. When the font is not found, it stores null "so we don't do a lookup again later". The grid also keeps a cache from each code to a font index and a cache of each drawn glyph. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/CodepointResolver.zig#L232-L299 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/SharedGrid.zig#L41-L45 , checked 2026-12-01.
- When the mapped font does not hold a code, the override gives no result and Ghostty continues with its normal lookup, which ends with a fallback font from the system. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/CodepointResolver.zig#L132-L219 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/CodepointResolver.zig#L288-L298 , checked 2026-12-01.
- On macOS the lookup of a family name is a Core Text query: `CTFontCollectionCreateWithFontDescriptors`, then `CTFontCollectionCreateMatchingFontDescriptors`, then `CTFontCreateWithFontDescriptor` for the first match after a sort. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/discovery.zig#L375-L400 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/discovery.zig#L908-L960 , checked 2026-12-01.
- The source of Ghostty 1.4.0 has no use of `kCTFontManagerRegisteredFontsChangedNotification` and no `CTFontManagerRegister` call. Source: command `grep -rnE "RegisteredFontsChanged|FontManagerRegister|CTFontManager" src pkg macos include` in the unpacked archive https://codeload.github.com/ghostty-org/ghostty/tar.gz/refs/tags/v1.4.0 (3 matches, each `CTFontManagerCreateFontDescriptor...` in `pkg/macos/text/font_manager.zig`), checked 2026-12-01.
- The docs of `font-codepoint-map` say: "Changing this configuration at runtime will only affect new terminals, i.e. new windows, tabs, etc." They also permit a list: "You can specify multiple ranges for the same font separated by commas". Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/config/Config.zig#L301-L317 , checked 2026-12-01.
- The config parser adds one map entry for each range of a `font-codepoint-map` line. So a line with a list of two codes and a line with one range of the same two codes give different keys. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/config/Config.zig#L8195-L8213 , checked 2026-12-01.
- The codepoint map is a list of entries, and `get` goes through the list from the last entry to the first and compares the code with each range. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/font/CodepointMap.zig#L19-L67 , checked 2026-12-01.
- The Nerd Font table of Ghostty 1.4.0 has a rule for 3514 codes of the basic plane, for 6896 codes of plane 15 and for no code of plane 16 (U+100000-U+10FFFF). The reader of this row gives the results that RES-269 has: a rule for U+E0D6, U+E5FB and U+F0256, and none for U+EC7D and U+100010. Source: command `python3 -I S/scripts/nftable.py S/web/ghostty/src_font_nerd_font_tables.zig` on https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/nerd_font_tables.zig , checked 2026-12-01.
- The Ghostty config of this machine is a normal file in a folder that is a symbolic link. Its last line ends with a newline. It maps U+EE00-U+EE05, U+100000-U+10001F, U+E0D6-U+E0D7 and U+16A0-U+16DF, and no line maps U+16F0, U+10F0F0 or a code above U+10001F in plane 16. Source: /Users/peterkloss/.config/ghostty/config:23-26 and command `ls -la /Users/peterkloss/.config/ghostty/`, checked 2026-12-01.

### kitty and iTerm2
- In kitty 0.51.1, `load_config_file` (the config reload) calls `clear_font_caches()` and then `apply_new_options`, which calls `set_font_family(opts)` and then sets the font size of each OS window again. Source: https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/boss.py#L3780-L3801 and https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/boss.py#L3724-L3741 , checked 2026-12-01.
- `set_font_family` calls `create_symbol_map`, which looks each family of a `symbol_map` line up with `font_for_family` and gives the C code a list of (first code, last code, font index). `clear_font_caches` clears the cached font map of Core Text. Source: https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/fonts/render.py#L145-L160 , https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/fonts/render.py#L189-L221 and https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/fonts/core_text.py#L49-L56 , checked 2026-12-01.
- kitty makes its Core Text collection of all installed fonts one time and keeps it in a static variable. Source: https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/core_text.m#L317-L322 , checked 2026-12-01.
- kitty finds the font of a code with a loop through the symbol map ranges (`in_symbol_maps`). The docs of `narrow_symbols` say that for private-use characters "if the character is followed by one or more spaces, kitty will use those extra cells to render the character larger". Source: https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/fonts.c#L829-L831 and https://github.com/kovidgoyal/kitty/blob/v0.51.1/kitty/options/definition.py#L88-L122 , checked 2026-12-01.
- An iTerm2 Special Exception entry holds `start`, `count`, an optional `destination` ("remap code points in destination..<(destination+count) to start..<(start+count)") and `fontName`. iTerm2 makes the font with `NSFont(name: fontName, size:)`, finds the font of a code in a map of ranges, and builds the table for a profile in `fontTable(forProfile:)`. Source: https://github.com/gnachman/iTerm2/blob/92ff4591adcd0c63e4166ac6151b7c28f4644071/sources/Fonts/FontTable.swift#L140-L171 , https://github.com/gnachman/iTerm2/blob/92ff4591adcd0c63e4166ac6151b7c28f4644071/sources/Fonts/FontTable.swift#L345-L361 and https://github.com/gnachman/iTerm2/blob/92ff4591adcd0c63e4166ac6151b7c28f4644071/sources/Fonts/FontTable.swift#L430-L432 , checked 2026-12-01.

### The icons of the Nerd Font and the build of today
- `glyphnames.json` of Nerd Fonts 3.5.1 has 10995 names for 10617 codes. 320 codes have more than one name, which gives 378 second names. The codes are in 6 blocks: U+23FB-U+2B58 (7), U+E000-U+E0D7 (51), U+E200-U+E3E3 (398), U+E5FA-U+E958 (795), U+EA60-U+F533 (2470) and U+F0001-U+F1AF0 (6896). Source: command `uv run --quiet --with fonttools python3 -I S/scripts/survey.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/web/glyphnames-3.5.1.json` on https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/glyphnames.json , checked 2026-12-01.
- `GoogleSansCodeNerdFont-SemiBold.ttf` has 11573 glyphs and 11554 codes. It holds each of the 10617 codes, and it has no private-use code that the name list does not name. 10616 of the glyphs are simple glyphs, none is a composite glyph, and `cod-blank` (U+EC03) has no outline. The Mono variant gives the same counts. Source: command `uv run --quiet --with fonttools python3 -I S/scripts/survey.py` on /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf and on /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf, checked 2026-12-01.
- `build-font.py` copies one icon for each `icon:CP:SRC_CP` argument. The scale is `min(cap_h / (g.yMax - g.yMin), ICON_MAX_WIDTH / (g.xMax - g.xMin))` with `ICON_MAX_WIDTH = 1700`, and the copy is centered on x 600 and on half the cap height. Its docstring says that an icon must be at a code with no Nerd Font rule in Ghostty. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:99-110, :199-204 and :35-37, checked 2026-12-01.
- `build-font.py` draws an icon through `icons.getGlyphSet()[name].draw(...)`. That fontTools call moves the outline by the left side bearing less xMin. 875 icons of the Nerd Font have a left side bearing that differs from xMin, each by 1 unit. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:110 and command `uv run --quiet --with fonttools python3 -I S/allicons/check-all.py S/out/AllIconsProof.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- 15 statusline fonts are installed, `StatuslineBar4.ttf` to `StatuslineBar18.ttf`; `StatuslineBar18.ttf` has 10532 bytes. Source: command `ls -la /Users/peterkloss/Library/Fonts`, checked 2026-12-01.

### The proof: each icon in the font
- The proof script has 508 lines: lines 1 to 403 of the RES-274 proof with no change, and a new main part with a corrected copy function. It puts the copy of the icon at code C at `0x100000 + (C & 0xFFFF)`. Source: S/allicons/build-all.ts (made from /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-fontbuild/proof/build.ts and S/allicons/main.ts), checked 2026-12-01.
- The proof ran on Bun 1.4.4 and saved a font of 10619 glyphs and 2215712 bytes: 10616 copies, at U+100001 to U+10F533, and `cod-blank` skipped ("the glyph has no outline"). The whole command took 0.26, 0.24, 0.24, 0.24 and 0.24 seconds in 5 runs on an Apple M1 Pro. Source: command `/usr/bin/time -p bun S/allicons/build-all.ts /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/web/glyphnames-3.5.1.json S/out/AllIconsProof.ttf "Statusline All Icons Proof"`, checked 2026-12-01.
- fontTools reads the proof font with checksum checks on. Each of the 10617 codes gets its own copy code, each copy is in plane 16, and no copy is at a code that the Nerd Font holds. Each copy equals a fontTools `TransformPen` copy with no side-bearing move in points, on-curve flags and contour ends. Each copy has the advance 1200. The result was "all checks pass". The `glyf` table has 2128992 bytes, `hmtx` 42476 and `loca` 42480. Source: command `uv run --quiet --with fonttools python3 -I S/allicons/check-all.py S/out/AllIconsProof.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- 8682 copies are limited by the height: 7143 are 1432 units high, 1007 are 1 unit lower, 527 are 2 units lower and 5 are 4 or 6 units lower. 1934 copies are limited by the width of 1700 units: 1161 are under 90% of the cap height, 486 under 75% and 126 under 50%. 9125 copies are wider than 1200 units. The scale is from 0.56 to 4.26, and 111 icons have a scale above 1.5. Source: command `python3 -I S/allicons/heights.py S/out/all-icons-report.json` and the `check-all.py` command of the finding above, checked 2026-12-01.
- 25 icons have a larger side under half of the median of their icon set, for example `md-circle_small`, `md-square_small`, `weather-degrees`, `cod-circle_small` and `cod-dash`. The sets `pl` and `ple` have 40 icons with a median larger side of 2504 and 2530 units, the height of a cell. Source: the `check-all.py` command of the finding above, checked 2026-12-01.
- 11 copies are 2 units off the middle of the cell, because the stored bounding box of the source glyph is 1 unit larger than its points. Source: command `uv run --quiet --with fonttools python3 -I S/allicons/center.py S/out/AllIconsProof.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- With the copy function of the RES-274 proof, 145 copies had a different count of points than the fontTools copy: fontTools drops a contour of one point and keeps a last off-curve point at the place of the first point. Source: command `uv run --quiet --with fonttools python3 -I S/allicons/diff-all.py S/out/AllIconsProof.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf all` (run before the correction), checked 2026-12-01.
- Core Text loads the proof font from its file with no install (family "Statusline All Icons Proof", 10619 glyphs, cap height 11.456 at 16 pixels per em) and gives a glyph for 10616 of the 10617 copy codes. FreeType draws 10615 copies with dark pixels at 32 pixels per em; `dev-detaspace` has only light pixels. Source: commands `uv run --quiet --with pyobjc-framework-CoreText --with freetype-py python3 -I S/allicons/load-all.py S/out/AllIconsProof.ttf S/web/glyphnames-3.5.1.json` and `uv run --quiet --with freetype-py python3 -I S/allicons/noink.py S/out/AllIconsProof.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- The icons at U+100013, U+100010 and U+10001A of `StatuslineBar18.ttf` do not equal the copies of `custom-folder_git`, `md-folder_outline` and `cod-github`: the first has 91 points against 89, and the other two differ by 2 and 3 units. Source: command `uv run --quiet --with fonttools python3 -I S/allicons/today2.py /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf S/out/AllIconsProof.ttf`, checked 2026-12-01.

### The name table and the mod
- `glyphnames.json` of release 3.5.1 has 545560 bytes. A JSON object from each name to its code has 296605 bytes, and text lines `name code` have 252623 bytes (72573 bytes with gzip). The longest name has 45 characters. Source: command `uv run --quiet --with fonttools python3 -I S/scripts/names.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/web/glyphnames-3.5.1.json`, checked 2026-12-01.
- The `post` table of the Nerd Font file is format 2 and holds a glyph name for each icon, for example `cod-worktree_small` at U+EC7D. For each of the 10617 codes, that name is one of the names of the list. The 378 second names are not in the font: U+F058 is `fa-ok_sign` in the font and also `fa-check_circle` in the list; U+E5FB is `custom-folder_git_branch` in the font and also `custom-folder_git` in the list. Source: the `names.py` command of the finding above and command `uv run --quiet --with fonttools python3 -I S/scripts/post.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf`, checked 2026-12-01.
- The license file of Nerd Fonts says: "Source files not in folders containing an explicit license are using the MIT License (MIT)", with "Copyright (c) 2014 Ryan L McIntyre". `glyphnames.json` is at the top level of the repository. The MIT text asks that the copyright notice and the permission notice "be included in all copies or substantial portions of the Software". Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/LICENSE , checked 2026-12-01.
- The type file of the mods API (written by Claude Code 2.1.334) says: "A hooks module runs in an environment of its own: no DOM, no Node." A module and each file that it imports from the plugin is named `.ts`, `.tsx`, `.jsx`, `.js`, `.mjs`, `.cjs`, `.mts` or `.cts` ("a file named otherwise is not loaded"). A file of the plugin "is imported with an `import` declaration", and a module that holds `import()` does not load. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:1 and :24-29, checked 2026-12-01.
- The same type file gives a mod `$.plugin.root`, the absolute folder of the plugin, and `$.fs.read`, which "Reads a file and returns its text" and rejects "when the answer would be over 4 MiB"; "A file the plugin ships is under `$.plugin.root`." It also has `$.fs.write` and `$.fs.rename`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-2/res282/mod/.claude-plugin/types/claude-code/index.d.ts:3069-3076, :4517-4541, :4564 and :4619-4626, checked 2026-12-01.

### The prepared test
- The two test fonts have the family name "Statusline Name Test" and the PostScript name `StatuslineNameTest-Regular`. Build 1 (1544 bytes) holds U+16F0 and U+10F0F0, each with the points of the digit 1 of the terminal font. Build 2 (1700 bytes) holds U+16F0 and U+10F0F0 with the digit 2, and U+10F0F1 with the letter N. Name ID 5 holds the build number. fontTools reads the two files with checksum checks on; the result was "all checks pass". Source: command `sh S/a5/make.sh`, which runs `bun S/a5/build-test.ts` for each build and `uv run --quiet --with fonttools python3 -I S/a5/check-test.py`, checked 2026-12-01.
- The probe runs and only reads: with the test font not installed it prints "not installed: Core Text finds no font with this family name". No file `StatuslineNameTest*` is in the font folder, and the Ghostty config has no line with `10F0F0` or `16F0`. Source: commands `uv run --quiet --with pyobjc-framework-CoreText python3 -I S/a5/probe.py once`, `ls /Users/peterkloss/Library/Fonts` and `grep -c -E "10F0F0|16F0" /Users/peterkloss/.config/ghostty/config`, checked 2026-12-01.
- The scratch folder, the font folder and the Ghostty config folder are on the same volume (device 16777231), so `mv` between them is a rename. In zsh, the look command prints the bytes `e1 9b b0`, `f4 8f 83 b0` and `f4 8f 83 b1` inside the brackets, the UTF-8 forms of U+16F0, U+10F0F0 and U+10F0F1. Source: commands `stat -f "%d %N" S /Users/peterkloss/Library/Fonts /Users/peterkloss/.config/ghostty` and `zsh S/a5/look.zsh | xxd`, checked 2026-12-01.
- macOS font fallback (`CTFontCreateForString`, with the terminal font as the base font) gives Apple Symbols for U+16F0 and the font LastResort for U+10F0F0 and U+10F0F1, so no installed font holds the two private-use codes. For U+100010 it gives `StatuslineBar7-Regular`, an old version of the statusline font. Source: command `uv run --quiet --with pyobjc-framework-CoreText --with fonttools python3 -I S/a5/fallback.py 16EE 16F0 16F1 16F8 10F0F0 10F0F1 100010`, checked 2026-12-01.
- The range parser of Ghostty takes a list that mixes single codes and ranges; its own test parses `U+0006-U+0009, U+ABCD=Courier`. Source: https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/config/Config.zig#L8289-L8325 and https://github.com/ghostty-org/ghostty/blob/v1.4.0/src/config/Config.zig#L8384 , checked 2026-12-01.

## Follow-ups
- Where does the mod get the table from an icon name to its code? B3 gives four ways. The answer decides if Brain ships the name list of Nerd Fonts (with its MIT notice), and it can change DEC-136.
- Does the scale rule apply to each icon? It makes 25 small icons as large as the other icons, it makes lines much lower, and it scales the 40 Powerline shapes that are made to fill a cell (B2).
- Which codes do the copies get? The rule of the proof overlaps the codes U+100001 to U+10001F, where the icons of today are. An offset of 0x14000 for the `md` set keeps those codes free.
- Does the new build move an icon by its left side bearing, as `build-font.py` does through fontTools, or does it copy the points as they are? The two ways differ by 1 unit for 875 icons.
- For the setup: wait until Core Text finds the statusline font, and only then change the terminal config. A Ghostty font grid keeps a "not found" result for its lifetime (A2).
- For the build: write the font file to a temporary name and rename it. `Bun.write` writes into the file that exists (A4).
- Side effect: the scratch folder `S` holds the proof (`allicons/`), the test fonts and the probe (`a5/`), the Core Text tests (`a1/`), the proof font (`out/AllIconsProof.ttf`, 2.2 MB) and the fetched sources (`web/`, with the Ghostty 1.4.0 archive of 40 MB). A reboot can clear the folder. Copy `a5/` and `allicons/` if the tests or the spec need them later.
- Side effect: `uv run --with` used the packages fonttools, pyobjc-framework-CoreText and freetype-py in the cache of `uv`. Nothing went into `~/Library`, `~/.config`, `~/.claude` or the scratch folder of the session.

## Next action
None.
