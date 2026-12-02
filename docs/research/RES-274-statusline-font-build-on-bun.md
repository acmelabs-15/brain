---
id: RES-274
status: resolved # in-progress | resolved
outcome: answered
kind: research
from: IDEA-022#18
date: 2026-12-01
---
# RES-274: Can the statusline font build run on Bun

## Question
Can the build of the statusline font run on Bun in place of Python: which library reads and writes the font, what does it add to the Brain plugin, can it meet the conditions of DEC-124, and where does the setup step get Google Sans Code Nerd Font?

Needed by IDEA-022#19 (how a person sets the statusline up: a skill for the person's agent, a command of the Brain CLI, or docs only) and the spec that follows.

## Answer
Yes. The build can run on Bun with no library and with no Python. A proof ran on Bun 1.4.4: it made 3 glyphs that equal the glyphs of `build-font.py`, point for point. This record gives facts about licenses. It is not legal advice.

Sufficient-answer condition: the record lists the font operations of `build-font.py`, with the tables and the metrics that it reads. It compares the Bun options, each with evidence, and names one. It says what each option adds to the plugin. It says if the build can meet each condition of DEC-124, with the computed space above and below a capital letter and an icon. It says where the source font comes from, with its license, its release asset and the releases that hold U+EC7D. It marks each claim that is not confirmed as UNVERIFIED. The Findings meet each part.

In this record, `S` is the scratch folder of this session:

```
/private/tmp/claude-501/-Users-peterkloss-Dev-ACMElabs-brain/5268b0d9-21a9-4983-b234-28a821889c64/scratchpad/res-fontbuild
```

### 1. What the build does
`build-font.py` opens a base font (SRC), keeps all its tables, adds glyphs, and saves a TrueType file.

What it reads:

- From SRC: `hhea.ascent` (1932, the cell top), `hhea.descent` (-572, the cell bottom) and `OS/2.sCapHeight` (1432). The cell width (1200) is a constant in the script. The script does not read the units per em (2000).
- From the icon font (a Nerd Font): the `cmap` table, to find the glyph of a code, and the `glyf` table, for the bounding box and the outline of that glyph.

What it does:

1. Divider (`CP:END:RADIUS`). It draws a fill from the left cell edge to END, with two round corners. Each corner is 3 quadratic curves. A second contour of 4 points (the speck) extends the bounding box to the cell edge. The glyph at CP + 1 is the mirror image, with each contour turned around. The installed font uses END 900 and RADIUS 600.
2. Icon (`icon:CP:SRC_CP`). It copies an outline from the icon font with one scale for both axes: the smaller of cap height / icon height and 1700 / icon width. It shifts the copy to the middle of the cell (x 600) and to the middle of a capital letter (y 716).
3. Bar (`bars:CP`). It draws 4 pieces. A round end is a half circle of 6 quadratic curves.
4. Ring (`ring:FILL_CP:TRACK_CP:STEPS`). It draws 2 x STEPS glyphs from arcs with round ends. The installed font has 20 steps: 40 glyphs.
5. For each new glyph: an entry in the glyph order and in `glyf`, the bounds, an `hmtx` entry (advance 1200, left side bearing = xMin), and a code in each `cmap` subtable of format 12. A code up to U+FFFF also goes into the format 4 subtable.
6. Names: IDs 1, 4 and 16 get the family name, ID 6 the PostScript name, ID 3 that name and `;1.0`. The other name records of SRC stay.
7. Save. fontTools writes each table again and computes `loca`, `maxp`, the bounds and the checksum in `head`, and the counts in `hhea`. The `post` table of SRC is format 3 (no glyph names).

The installed result, `StatuslineBar18.ttf`, has 62 glyphs, 2354 points and 10532 bytes. A new font without the 4 old bar pieces has 58 glyphs: `.notdef`, 2 dividers, 11 icons, 4 bar pieces and 40 ring glyphs.

### 2. The Bun options
(a) A library. Only one candidate does the whole build.

| Library | License | Last release | Size (unpacked) | Runs on Bun | Writes `glyf` | Writes `cmap` format 12 | Limit |
| --- | --- | --- | --- | --- | --- | --- | --- |
| fonteditor-core 2.6.3 | MIT | 2025-08-27 | 1.6 MB, 1 dependency | Yes (run) | Yes (run) | Yes (run) | Keeps name IDs 3, 5, 16 and 17 of the source font unless the script sets them. Keeps the `post` table of the source. |
| opentype.js 2.0.0 | MIT | 2026-05-06 | 3.6 MB, no dependency | Yes (run) | No | Yes | Writes only a `CFF ` table: the result is an OpenType file with cubic curves, not a TrueType file. |
| fontkit 3.0.0 | MIT | 2026-11-11 | 1.0 MB, 6 dependencies | Yes (run) | In a subset only | No | A subset has no `cmap`, `name`, `OS/2` and `post` table. |
| @pdf-lib/fontkit 1.1.1 | MIT | 2020-11-28 | 4.3 MB, 1 dependency | UNVERIFIED | UNVERIFIED | UNVERIFIED | A fork of fontkit with no release for 6 years. |
| harfbuzzjs 1.6.4 | MIT | 2026-10-22 | 1.3 MB (WebAssembly) | UNVERIFIED | No | No | A text shaper. Its type file has no function that adds a glyph. |
| svg2ttf 6.1.0 | MIT | 2026-05-02 | 78 KB, 6 dependencies | UNVERIFIED | Yes | Yes | Its input is an SVG font. It reads no TrueType file. |
| @web-alchemy/fonttools 1.4.0 | none declared | 2026-03-12 | 3.2 MB and Pyodide | UNVERIFIED | Yes | Yes | It is the Python fontTools on Pyodide (Python in WebAssembly, MPL-2.0). The Pyodide package is about 14 MB. |

Two more packages, lib-font 3.0.6 and fontkitten 1.0.3, describe themselves as readers. UNVERIFIED: that they cannot write.

(b) No library. The script reads and writes the tables itself. The proof is one TypeScript file of 429 lines. It reads 10 tables of the Nerd Font (`head`, `hhea`, `maxp`, `OS/2`, `post`, `cmap`, `hmtx`, `loca`, `glyf`, and `name` for 3 records). It writes the 10 tables that a TrueType file must have: `OS/2`, `cmap` (formats 4 and 12), `glyf`, `head`, `hhea`, `hmtx`, `loca`, `maxp`, `name` and `post`. It needs no layout tables, no hinting and no composite glyphs: each of the 11 icons is a simple glyph in release 3.5.1.

(c) Python, started from Bun. The script of today stays. The person needs Python 3 and fontTools. fontTools is not in the system Python of this machine (RES-269). `uv run --with fonttools` works here, but it needs `uv` and the network on the first run.

Choice: option (b). Reasons:

- The proof shows that it works. Its bar pieces equal the glyphs of `build-font.py` and of the installed `StatuslineBar18.ttf`. Its icon equals the icon of `build-font.py`. fontTools, CoreText and FreeType load the file.
- It adds no dependency, no license notice and no network step. It works the same on each host.
- The font is small. The parts that make a font library large are not used here.

What stays uncertain for option (b):

- The proof draws 2 bar pieces and 1 icon. It does not draw the ring, the dividers and the other 10 icons. They use the same arc function and the same copy function, plus a mirror with a reversed contour. UNVERIFIED by a run.
- The proof font was not installed and no terminal drew it. UNVERIFIED: that Ghostty draws it the same as the Python font.
- UNVERIFIED: that Windows and the OpenType Sanitizer accept the file.
- A later Nerd Fonts release can make an icon a composite glyph. The proof stops with an error for a composite glyph.
- To get equal outlines, the script must round as Python does. `build-font.py` rounds arc points with Python's `round` (a half goes to the even number). fontTools rounds copied points with `floor(x + 0.5)`.

### 3. What each option adds to the plugin
The task brief says that Claude Code copies a plugin with no `bun install`. The Claude Code docs and the cache on this machine say the opposite: see part 6.

| Option | What the plugin gets | How it reaches the person's machine |
| --- | --- | --- |
| (b) No library | One TypeScript file and its test file (`__tests__/<name>.test.ts`, with `bun:test`). The repo does not hold the Nerd Font, so a test in CI cannot read it. | In the plugin folder. No network, no notice. |
| (a) Library as a dependency | The first `dependencies` entry in `package.json`, and 2 packages in `bun.lock` (fonteditor-core and @xmldom/xmldom). | Claude Code installs the packages of `bun.lock` into the cache copy of the plugin. That needs Bun on the PATH and the network, and it stops after 60 seconds. If it fails, the plugin loads without the packages. UNVERIFIED: what Codex and Gemini do. A plugin that loads in place gets no install. |
| (a) Library as vendored source | The library source under the sync configuration (`upstream.json`, `upstream.lock.json`), byte-identical, and its MIT notice in `licenses/`. | In the plugin folder. The sync takes folders from a GitHub repo at a pinned commit. The repo of fonteditor-core holds `src/` (684 KB) and no built `lib/`. UNVERIFIED: that `src/` runs on Bun without a build. |
| (a) Library installed at setup time | A setup step that runs `bun install` or `bun add` with an exact version. | From the npm registry, into a folder outside the plugin root (the docs name `${CLAUDE_PLUGIN_DATA}`). Needs the network. Bun's auto-install (a version in the import line) is off when a `node_modules` folder is at or above the script, and the cache copy of Brain has one. |
| (c) Python | One Python file. The Bun checks of the repo (typecheck, lint, test) do not cover it. | In the plugin folder. The person must have Python 3 and fontTools, or `uv`. |

### 4. The conditions of DEC-124
| Condition | Can the Bun build meet it |
| --- | --- |
| The source is Google Sans Code Nerd Font | Yes. The proof reads the cell, the cap height and the icons from the installed files. |
| The script makes the dividers, the bar and the ring | Yes for the bar (proved). The dividers and the ring use the same functions (not run). |
| An icon is as high as the capital F | Yes for an icon that is not too wide. Today 3 of 11 icons are lower: see below. |
| The space above the content equals the space below | Not by the build script alone. The terminal config must take part: see below. |
| Bun in place of Python | Yes. |

Icon height. The capital F of Google Sans Code is 1432 units high (0 to 1432), and `OS/2.sCapHeight` is 1432 in each of the 12 styles. The script scales an icon to that height. The new worktree icon (U+EC7D) becomes 1591 x 1432 units: as high as the F. But the script limits an icon to 1700 units of width. So 3 icons of today are lower: `md-folder_outline` (95% of the cap height), `custom-folder_git` (97%) and `dev-git_commit` (68%).

For which terminal fonts and sizes it holds:

- It holds when the terminal font is Google Sans Code Nerd Font, in each style and at each font size. The ratio is in font units, so the font size does not change it.
- Ghostty scales a mapped font so that its x-height equals the x-height of the terminal font. The x-height of Google Sans Code is not the same in each style (1045 to 1054 units). `StatuslineBar18.ttf` has 1049 and the terminal style (SemiBold) has 1050, so Ghostty draws it 0.1% larger. A build that copies the x-height of the terminal style gets a scale of exactly 1.
- With a different terminal font, a person gets icons that are a little higher than the capital letters of that font. Computed for Ghostty: JetBrains Mono +2.8%, Fira Code +4.3%, Roboto Mono +1.3%, Hack +2.3%, SF Mono +1.8%. The bar and the ring grow by the same scale. The dividers always fill the cell.
- UNVERIFIED: how kitty and iTerm2 size a mapped font.

Equal space above and below. What decides it:

- The cell height: ascent - descent of the terminal font, in pixels, rounded to a whole number. Google Sans Code sets the flag for typo metrics, so Ghostty takes the `OS/2` typo values. They equal the `hhea` values: 1932 and -572, a cell of 2504 units.
- The baseline: Ghostty centers the face in the cell and rounds the baseline to a whole pixel. `adjust-font-baseline` then adds a whole number of device pixels.
- The cap height in pixels (1432 units), which is not a whole number.
- The font size and the display scale. At font size 16, one em is 16 pixels on a normal display and 32 pixels on a Retina display. This machine has both.

Space above and below a capital letter, and above and below an icon of full height, at font size 16 (pixels):

| Display | `adjust-font-baseline` | Cell | Baseline | Above | Below | Above - below |
| --- | --- | --- | --- | --- | --- | --- |
| Normal (16 px per em) | none | 20 | 5 | 3.544 | 5.000 | -1.456 |
| Normal (16 px per em) | -1 | 20 | 4 | 4.544 | 4.000 | +0.544 |
| Retina (32 px per em) | none | 40 | 9 | 8.088 | 9.000 | -0.912 |
| Retina (32 px per em) | -1 | 40 | 8 | 9.088 | 8.000 | +1.088 |

So the setting `-1` of today helps on the normal display and makes it a little worse on the Retina display. The two spaces cannot be exactly equal at this size: the cap height is 11.456 or 22.912 pixels, and the baseline is a whole pixel.

The build script alone cannot make the two equal. It makes only the glyphs of the statusline font. The terminal font and the terminal put the text in the cell. Ghostty puts an icon, a ring glyph and a bar piece on the same baseline as the text, so they move with the text. What the script can do:

- Put each glyph on the center line of a capital letter (716 units). The icons and the ring are there today. The bar is not: its center line is 680 units, the middle of the cell. With `-1` on the normal display the bar has 8.240 pixels above and 7.120 below.
- Compute the best `adjust-font-baseline` for a font size and a display scale from the metrics, and give it to the setup step. The table above is that computation.

### 5. The source font
- Google Sans Code is a part of the Nerd Fonts releases from v3.5.0. v3.4.0 does not have it. So each Google Sans Code Nerd Font is from a release that names U+EC7D (RES-269). The installed files of 3.5.1 hold the code. UNVERIFIED: the font files of v3.5.0 were not opened.
- The archive is `GoogleSansCode.tar.xz` (2.9 MB in v3.5.1) or `GoogleSansCode.zip` (52.6 MB). Each release has a `SHA-256.txt` file with the hash of each archive.
- The archive holds 36 TrueType files: 12 styles in 3 variants (Nerd Font, Nerd Font Mono, Nerd Font Propo). It also holds `OFL.txt` and `README.md`. The license is the SIL Open Font License 1.1 (RES-269).
- The font files are not in the Nerd Fonts repo: `patched-fonts/GoogleSansCode` holds only a README.
- Homebrew has the cask `font-googlesanscode-nerd-font` (3.5.1). It takes the same archive and puts the files into `~/Library/Fonts`.

The URL of a release asset:

```
https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/GoogleSansCode.tar.xz
https://github.com/ryanoasis/nerd-fonts/releases/latest/download/GoogleSansCode.tar.xz
```

Which variant the build reads. The Mono variant holds each icon at a width of one cell (1200 units). The other two variants hold larger outlines (U+EC7D is 2000 x 1800 units). The scale rule gives the same size from each variant, but the larger outline keeps more detail. The cell and the cap height are the same in the 3 variants.

A setup step that downloads the font:

- Brain distributes nothing then: the person's machine gets the archive from GitHub. The conditions of the OFL are for a person who distributes the font (RES-269). The archive carries its license file.
- The step needs the network, and it puts 36 files (93 MB) or a chosen few into the font folder of the person.
- Bun 1.4.4 cannot open a `.tar.xz` file. The step needs the `tar` of the system (it works on this Mac), or Homebrew, or the 52.6 MB zip. UNVERIFIED: that Bun can open a zip file.
- The step can check the hash against `SHA-256.txt`.

How a script finds an installed copy:

- macOS: look for `GoogleSansCodeNerdFont*.ttf` in `~/Library/Fonts` and `/Library/Fonts`. The proof reads name ID 5 of a file, which holds the release (`Version 7.001;Nerd Fonts 3.5.1`).
- Linux: `fc-list` gives the file of a family. The Nerd Fonts readme names `~/.local/share/fonts`, and `~/.fonts` as deprecated. UNVERIFIED on a Linux machine.
- Ghostty: `ghostty +list-fonts --family=<name>` lists the styles that Ghostty finds. The line `font-family` of the Ghostty config names the terminal font.

### 6. Contrary evidence and what stays unknown
Contrary evidence:

- The task brief says that Claude Code copies a plugin with no `bun install`. The docs say that Claude Code installs the packages of the plugin's lockfile into the cache copy. The cache copy of Brain 0.13.0 on this machine has a `node_modules` folder with the `devDependencies`. So a library as a dependency can reach a Claude Code user.
- The docstring of `build-font.py` says that an icon is centered on its cell. The source of Ghostty 1.4.0 says that Ghostty moves an icon that starts left of its cell to the right, until it starts at the left cell edge. That applies to each icon that is wider than a cell (up to 250 units, 2 pixels at 16 pixels per em). Not confirmed by a render.
- "An icon is as high as a capital letter" is not true for 3 of the 11 icons of today (part 4).
- The bar is centered on the cell and the other content on the capital letter (part 4).
- The README of opentype.js lists TrueType support. That is true for reading only.

Unknown:

- What Codex and Gemini do with the dependencies of a plugin.
- How the look is on Linux, where Ghostty reads metrics through FreeType.
- How kitty and iTerm2 size and place a mapped font.
- Which display Peter uses for the terminal.

## Findings

### Capability check
- The Skill tool loaded `brain:source-driven-development`; its source hierarchy, retrieval safety and citation rules apply here. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md, checked 2026-12-01.
- Local file reads answered, and `uv run --with fonttools` read font tables with no install into the system Python. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf`, checked 2026-12-01.
- Web reads answered: the npm registry, the GitHub API, raw GitHub files and the docs pages gave HTTP 200. Source: https://registry.npmjs.org/fonteditor-core and https://api.github.com/repos/ryanoasis/nerd-fonts/releases?per_page=8 (etag `W/"0638f073ea1dfb49e5be1dcda0a5c0f1d2bd91a480d838d9fd6b0a713d41230f"`), checked 2026-12-01.
- Bun on this machine is 1.4.4, inside the range `~1.4.0` of the repo. Source: command `bun --version` and /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/package.json:7-9, checked 2026-12-01.

### The Python build
- `build-font.py` imports only `math`, `sys` and fontTools (`TTFont`, `TTGlyphPen`, `RecordingPen`, `TransformPen`, `ReverseContourPen`). Source: /Users/peterkloss/.claude/statusline-font/build-font.py:63-68, checked 2026-12-01.
- The script reads the cell top from `hhea.ascent` and the cell bottom from `hhea.descent` of SRC, and the cell width is the constant 1200. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:70-74, checked 2026-12-01.
- The script draws a circle arc as quadratic curves (`qCurveTo`), and it rounds each arc point with Python's `round`. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:76-84, checked 2026-12-01.
- A divider is a fill with two round corners and a speck contour of 4 points; the second glyph is the mirror image through `TransformPen` and `ReverseContourPen`. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:86-97 and :205-213, checked 2026-12-01.
- An icon gets the scale `min(cap_h / height, ICON_MAX_WIDTH / width)` with `ICON_MAX_WIDTH = 1700`, and a shift to x 600 and to half the cap height; the cap height is `OS/2.sCapHeight` of SRC. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:99-110, checked 2026-12-01.
- A bar piece is between y 390 and y 970 (`BAR_Y0`, `BAR_Y1`), so its center line is y 680. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:112-131, checked 2026-12-01.
- The ring has its center at half the cap height and an outer radius of half the cap height plus 64 units. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:133-174, checked 2026-12-01.
- For each new glyph the script sets `glyf`, the bounds, `hmtx` to (1200, xMin), and the code in each `cmap` subtable of format 12, and of format 4 for a code up to U+FFFF. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:176-185, checked 2026-12-01.
- The script changes name IDs 1, 4, 16, 6 and 3 and then saves the font. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:215-221, checked 2026-12-01.
- `StatuslineBar18.ttf` has 62 glyphs, 2354 points and 10532 bytes; its tables are `OS/2`, `cmap`, `gasp`, `glyf`, `head`, `hhea`, `hmtx`, `loca`, `maxp`, `name` and `post` (format 3); its `cmap` subtables are (0, 4) format 12, (3, 1) format 4 and (3, 10) format 12. Source: command `uv run --quiet --with fonttools python3 -I S/divider.py /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf` and `S/metrics.py` on the same file, checked 2026-12-01.
- The divider at U+E0D6 of `StatuslineBar18.ttf` ends at x 900 and its corner arcs have their centers at x 300: END is 900 and RADIUS is 600. The ring has 20 fill glyphs (U+16A1-U+16B4) and 20 track glyphs (U+16C0-U+16D3). Source: command `uv run --quiet --with fonttools python3 -I S/divider.py /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf`, checked 2026-12-01.

### Metrics of the fonts
- `GoogleSansCodeNerdFontMono-SemiBold.ttf` has 2000 units per em, `hhea` ascent 1932, descent -572, line gap 0, `OS/2.sCapHeight` 1432, `OS/2.sxHeight` 1050 and an advance of 1200; its capital F goes from y 0 to y 1432. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf`, checked 2026-12-01.
- The 12 styles of the installed Mono variant have the same ascent, descent and cap height; the x-height is 1045 (Light), 1047 (Regular), 1049 (Medium), 1050 (SemiBold), 1052 (Bold) and 1054 (ExtraBold). Each file is release 3.5.1 and holds U+EC7D. Source: command `uv run --quiet --with fonttools python3 -I S/weights.py "/Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-*.ttf"`, checked 2026-12-01.
- `StatuslineBar18.ttf` has `OS/2.sxHeight` 1049 and `OS/2.sCapHeight` 1432. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf`, checked 2026-12-01.
- In the Mono variant the outline of U+EC7D is 1200 x 1080 units; in the Nerd Font and the Propo variant it is 2000 x 1800 units. The three variants have the same ascent, descent and cap height. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py` on `GoogleSansCodeNerdFontMono-SemiBold.ttf`, `GoogleSansCodeNerdFont-SemiBold.ttf` and `GoogleSansCodeNerdFontPropo-SemiBold.ttf` in /Users/peterkloss/Library/Fonts, checked 2026-12-01.
- Each of the 11 icon glyphs (U+F0256, U+E702, U+E725, U+EC7D, U+E5FB, U+F167A, U+E727, U+E728, U+E729, U+F058, U+EA84) is a simple glyph with 1 to 4 contours, not a composite glyph, in the Mono and in the Nerd Font variant. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py` on the two files in /Users/peterkloss/Library/Fonts, checked 2026-12-01.
- The scale rule gives a full cap height (1432) for 8 icons, also for U+EC7D (1591 x 1432). It gives 1365 for `md-folder_outline`, 1383 for `custom-folder_git` and 970 for `dev-git_commit`, because the width limit of 1700 applies. Source: command `uv run --quiet --with fonttools python3 -I S/icons-and-cell.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf`, checked 2026-12-01.
- Other installed terminal fonts have these metrics (units per em, cap height, x-height): JetBrains Mono 1000, 730, 550; Fira Code 1950, 1377, 1053; Roboto Mono 2048, 1456, 1082; Hack 2048, 1493, 1120; SF Mono 2048, 1443, 1077. Source: command `uv run --quiet --with fonttools python3 -I S/weights.py` on the files in /Users/peterkloss/Library/Fonts and /System/Library/Fonts/SFNSMono.ttf, checked 2026-12-01.

### Libraries
- opentype.js 2.0.0 (MIT, published 2026-05-06, 3642174 bytes unpacked, no dependency) builds a font file from the tables `head`, `hhea`, `maxp`, `OS/2`, `name`, `cmap`, `post`, `CFF ` and `hmtx`; its `glyf` module exports only `getPath` and `parse`. Source: https://registry.npmjs.org/opentype.js and S/lib-probe/node_modules/opentype.js/dist/opentype.mjs:9455-9466 and :11094, checked 2026-12-01.
- On Bun 1.4.4, opentype.js read the Nerd Font (11573 glyphs) and wrote a 3-glyph font with the version tag `OTTO` and a `CFF ` table, with no `glyf` table. Its `cmap` writer adds a format 12 subtable when a code is above 65535. Source: command `bun S/lib-probe/probe-read.ts /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/out/OpentypeProbe.otf` and S/lib-probe/node_modules/opentype.js/dist/opentype.mjs:3586-3611, checked 2026-12-01.
- fontkit 3.0.0 (MIT, published 2026-11-11, 992808 bytes unpacked, 6 dependencies) says about its subsets: "They have no cmap tables and other essential tables for standalone use". On Bun 1.4.4 a subset had only the tables `head`, `hhea`, `loca`, `maxp`, `glyf` and `hmtx`. Source: https://registry.npmjs.org/fontkit , S/lib-probe/node_modules/fontkit/README.md:319 and command `bun S/lib-probe/probe-read.ts`, checked 2026-12-01.
- fonteditor-core 2.6.3 (published 2025-08-27, 1616836 bytes unpacked, dependency `@xmldom/xmldom`) has no license field in the registry; its LICENSE file and its README say MIT. Its README lists "ttf (read and write)". Source: https://registry.npmjs.org/fonteditor-core and S/lib-probe/node_modules/fonteditor-core/README.md:14 and :193, checked 2026-12-01.
- On Bun 1.4.4, fonteditor-core read U+EC7D from the Nerd Font in 25 ms and wrote a TrueType file with a `glyf` table and a format 12 `cmap` subtable that holds U+100013. The file kept name IDs 3, 5, 16 and 17 of the source font, a `post` table of format 2, and 61 points for the icon (the Python build has 60). Source: command `bun S/lib-probe/probe-fonteditor.ts /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/out/FontEditorProbe.ttf` and `S/metrics.py` on the result, checked 2026-12-01.
- The GitHub repo of fonteditor-core holds `src/`, `LICENSE` and `package.json` at its top level, and no `lib/` folder. In the npm package, `src/` is 684 KB and `lib/` is 696 KB. Source: https://api.github.com/repos/kekee000/fonteditor-core/contents/ and command `du -sh` on S/lib-probe/node_modules/fonteditor-core, checked 2026-12-01.
- @pdf-lib/fontkit 1.1.1 is MIT, was published 2020-11-28 and has 4299890 bytes unpacked. Source: https://registry.npmjs.org/@pdf-lib%2Ffontkit , checked 2026-12-01.
- harfbuzzjs 1.6.4 (MIT, published 2026-10-22, 1321408 bytes unpacked) declares the classes `Blob`, `Face` and `Font`; its type file has no line with the word "subset", but the package holds a file `harfbuzz-subset.wasm`. Source: https://registry.npmjs.org/harfbuzzjs and S/lib-probe/node_modules/harfbuzzjs/dist/index.d.mts:309, :331 and :1263, checked 2026-12-01.
- svg2ttf 6.1.0 (MIT, published 2026-05-02, 78474 bytes unpacked, 6 dependencies) describes itself as "Converts SVG font to TTF font"; its `cmap` writer has a function `createFormat12Table`. Source: https://registry.npmjs.org/svg2ttf and S/lib-probe/node_modules/svg2ttf/lib/ttf/tables/cmap.js:194, checked 2026-12-01.
- @web-alchemy/fonttools 1.4.0 (published 2026-03-12, 3196140 bytes unpacked, no license field) depends on `pyodide` 0.29.3 and describes itself as an adapter of the Python font tools "via Pyodide". The latest `pyodide` package is MPL-2.0 and has 13876577 bytes unpacked. Source: https://registry.npmjs.org/@web-alchemy%2Ffonttools and https://registry.npmjs.org/pyodide , checked 2026-12-01.
- lib-font 3.0.6 describes itself as "A JS based OpenType font inspector" and fontkitten 1.0.3 as "A lightweight font data library". Source: https://registry.npmjs.org/lib-font and https://registry.npmjs.org/fontkitten , checked 2026-12-01.

### The proof on Bun
- The proof script is one TypeScript file of 429 lines with no import. It reads the tables with `DataView` and writes the file with `Bun.write`. Source: S/proof/build.ts, checked 2026-12-01.
- The proof ran on Bun 1.4.4 and saved a font of 4 glyphs and 1668 bytes: `.notdef`, U+16D8, U+16D9 and U+100013. Source: command `bun S/proof/build.ts /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf S/out/ProofFont.ttf "Statusline Proof"`, checked 2026-12-01.
- fontTools reads the proof font with checksum checks on, and the sum of the file is 0xB1B0AFBA. The best `cmap` holds U+16D9 and U+100013; the format 4 subtable holds only U+16D8 and U+16D9; the two format 12 subtables hold the three codes. Source: command `uv run --quiet --with fonttools python3 -I S/proof/check.py S/out/ProofFont.ttf S/out/PythonRef.ttf /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf` (result "all checks pass"), checked 2026-12-01.
- The bar pieces of the proof equal the glyphs of `build-font.py` and of the installed `StatuslineBar18.ttf` in points, on-curve flags, contour ends, bounds, advance and left side bearing. U+16D8 has 15 points with 6 off-curve points; U+16D9 has 4 points and the bounds (-200, 390, 1400, 970); each advance is 1200. Source: command `uv run --quiet --with fonttools python3 -I S/proof/check.py` with the arguments of the finding above, checked 2026-12-01.
- The icon of the proof at U+100013 equals the icon that `build-font.py` makes from U+EC7D, and a copy made with the fontTools pens. It has 60 points, the bounds (-196, 0, 1396, 1432), an advance of 1200 and a left side bearing of -196. The reference came from a run of the Python script with `icon:0x100013:0xEC7D bars:0x16D8`. Source: command `uv run --quiet --with fonttools python3 /Users/peterkloss/.claude/statusline-font/build-font.py /Users/peterkloss/Library/Fonts/StatuslineBar4.ttf S/out/PythonRef.ttf "Statusline Python Ref" icons=/Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf icon:0x100013:0xEC7D bars:0x16D8` and `S/proof/check.py`, checked 2026-12-01.
- The first proof run gave 61 points for the icon. The outline of U+EC7D ends with a point that repeats its first point, and fontTools drops that point. The proof now does the same. Source: command `uv run --quiet --with fonttools python3 -I S/proof/diff.py S/out/ProofFont.ttf S/out/PythonRef.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf`, checked 2026-12-01.
- CoreText loads the proof font from its file with no install: family "Statusline Proof", 4 glyphs, cap height 11.456 at 16 pixels per em, and a glyph for U+16D8, U+16D9 and U+100013. FreeType loads it too and draws the three glyphs. Source: command `uv run --quiet --with pyobjc-framework-CoreText --with freetype-py python3 -I S/proof/load-check.py S/out/ProofFont.ttf`, checked 2026-12-01.
- The OpenType specification requires the tables `cmap`, `head`, `hhea`, `hmtx`, `maxp`, `name`, `OS/2` and `post` for each font, and `glyf` and `loca` for TrueType outlines; `cvt `, `fpgm`, `prep` and `gasp` are optional. It says "All tables must begin on four-byte boundaries", and that the records of the table directory are sorted by tag. Source: https://learn.microsoft.com/en-us/typography/opentype/spec/otff , checked 2026-12-01.

### How a library reaches the machine
- `package.json` of Brain has `devDependencies` and no `dependencies`; its lint and format commands cover the `scripts` folder. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/package.json:11-14 and :31-39, checked 2026-12-01.
- The Claude Code docs say: "When Claude Code copies a plugin into the cache, it also installs the plugin's Node.js package dependencies there". The install runs when the plugin root has a `package.json` and a supported lockfile, and `bun.lock` selects Bun. Source: https://code.claude.com/docs/en/plugins/loading.md (section "Node.js package dependencies"), checked 2026-12-01.
- The same docs set limits: registry packages pinned to an exact version, no lifecycle scripts, a 60-second timeout, and "You can't turn the automatic install off". If the install fails, "the plugin still loads". A plugin that loads in place gets no install. Source: https://code.claude.com/docs/en/plugins/loading.md (sections "Limits on the dependency install" and "When the dependency install fails or is skipped"), checked 2026-12-01.
- The cache copy of Brain 0.13.0 on this machine has a `bun.lock` file and a `node_modules` folder that holds `typescript`, `oxlint`, `ultracite` and `@changesets`. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/node_modules, checked 2026-12-01.
- `${CLAUDE_PLUGIN_DATA}` is a folder that stays across plugin updates, and the docs name it for "Installed dependencies such as node_modules, generated code, and caches". `${CLAUDE_PLUGIN_ROOT}` changes when the plugin updates. Source: https://code.claude.com/docs/en/plugins/manifest-reference , checked 2026-12-01.
- Bun installs an imported package on the fly only "If Bun finds no `node_modules` directory in the directory of the importing file or higher". A version in the import line, such as `zod@3.0.0`, pins the version. Source: https://bun.com/docs/runtime/auto-install , checked 2026-12-01.
- Vendored files are the files under the `files` key of `upstream.lock.json`; a correction goes upstream or through the sync configuration, and the files keep byte identity and license notices. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/AGENTS.md:14, checked 2026-12-01.
- `upstream.json` names each upstream as a GitHub repo with a commit, the folders to take and a license file; the sync fetches a tarball of that repo and commit. `licenses/` holds one file for each upstream. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/upstream.json:3-5 and :85, /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/scripts/sync/sync.ts:12 and :64, and /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/README.md:51-52, checked 2026-12-01.
- This machine has `python3` and `uv`; `fc-list` and `xz` come from Homebrew. Source: command `which fc-list fc-match python3 uv xz tar`, checked 2026-12-01.

### Ghostty: size and position
- Ghostty computes the pixel size as points x dpi / 72, and the default dpi on macOS is 72. The docs of `font-size` name "a high dpi display where 1pt = 2px". Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/face.zig lines 29 and 55-57, and command `ghostty +show-config --default --docs` (Ghostty 1.4.0), checked 2026-12-01.
- This machine has a built-in Retina display (3456 x 2234) and an external display with no scale (5120 x 1440). Source: command `system_profiler SPDisplaysDataType`, checked 2026-12-01.
- Ghostty rounds the cell height to a whole pixel and computes the baseline as `@round(face_baseline - (cell_height - face_height) / 2)`, from the bottom of the cell. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/Metrics.zig lines 265-283, checked 2026-12-01.
- On macOS, Ghostty takes ascent, descent and line gap from the `OS/2` typo values when the font sets the flag `use_typo_metrics`, and from the `hhea` table when it does not. It takes the cap height and the x-height from `OS/2.sCapHeight` and `OS/2.sxHeight`. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/face/coretext.zig lines 642-685 and 748-765, checked 2026-12-01.
- The installed Google Sans Code Nerd Font sets that flag (`OS/2.fsSelection` is 0x180), and its typo values equal its `hhea` values: 1932, -572 and 0. `StatuslineBar18.ttf` and the proof font do not set the flag (0x40), and they have the same `hhea` values. Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py` on `GoogleSansCodeNerdFontMono-SemiBold.ttf`, `StatuslineBar18.ttf` and `S/out/ProofFont.ttf`, checked 2026-12-01.
- `adjust-font-baseline` is the "Distance in pixels or percentage adjustment from the bottom of the cell to the text baseline", and a whole number adds to the value. The Ghostty config of this machine sets font size 16 and `adjust-font-baseline = -1`. Source: command `ghostty +show-config --default --docs` (Ghostty 1.4.0), https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/Metrics.zig lines 408-410 and 528-531, and /Users/peterkloss/.config/ghostty/config:5-10, checked 2026-12-01.
- From these rules and the metrics, at 16 pixels per em the cell is 20 pixels, the baseline 5 and the cap height 11.456; at 32 pixels per em the cell is 40, the baseline 9 and the cap height 22.912. The table of part 4 follows. Source: command `uv run --quiet --with fonttools python3 -I S/icons-and-cell.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf`, checked 2026-12-01.
- Ghostty places a glyph at its own y offset plus the cell baseline, for each font. So a glyph of the mapped font stands on the same baseline as the text. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/face/coretext.zig lines 343-356, checked 2026-12-01.
- Ghostty adds the font of a codepoint map with the size adjustment `font.default_fallback_adjustment`, which is `.ic_width`. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/CodepointResolver.zig lines 273-277 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/main.zig line 73, checked 2026-12-01.
- For a font with no glyph for U+6C34, the adjustment falls through to the x-height: the scale is the x-height of the primary font divided by the x-height of the added font, each in ems. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/Collection.zig lines 593-664 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/face/coretext.zig lines 807-846, checked 2026-12-01.
- A `.fit` constraint with no alignment keeps a glyph inside its bounds: the x position becomes `@max(start_x, @min(group.x, end_x))`, and `start_x` is 0 when the padding is 0. An icon that is wider than the cell starts left of x 0 in the statusline font (U+100010 at -250, the new U+100013 at -196), so Ghostty moves it to x 0. A glyph with the constraint `.none` (a Runic code) is not moved. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/Glyph.zig lines 98, 352-361 and 390-420, and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/generic.zig lines 3501-3507, checked 2026-12-01.
- `ghostty +list-fonts --family="GoogleSansCode Nerd Font"` lists the 12 styles of the installed family. Source: command `/Applications/Ghostty.app/Contents/MacOS/ghostty +list-fonts --family="GoogleSansCode Nerd Font"`, checked 2026-12-01.

### The source font
- Nerd Fonts v3.5.1 (published 2026-08-21) is the latest release. It has the assets `GoogleSansCode.tar.xz` (2894120 bytes) and `GoogleSansCode.zip` (52551209 bytes), and a `SHA-256.txt` file. v3.5.0 (2026-08-02) has the same two assets. v3.4.0 (2025-04-24) has no asset with "Google" in its name. Source: https://api.github.com/repos/ryanoasis/nerd-fonts/releases?per_page=8 , checked 2026-12-01.
- `patched-fonts/GoogleSansCode` holds only `README.md` at v3.5.0, v3.5.1 and master, and the path does not exist at v3.4.0 (HTTP 404). Source: https://api.github.com/repos/ryanoasis/nerd-fonts/contents/patched-fonts/GoogleSansCode?ref=v3.4.0 and the same URL with `ref=v3.5.0`, `ref=v3.5.1` and `ref=master`, checked 2026-12-01.
- The downloaded `GoogleSansCode.tar.xz` of v3.5.1 has the SHA-256 hash `b5a2a79b6ac0f021049c63b67bb42a1dcf81d5bc4e447fc6205c79d969605f42`, the same as in `SHA-256.txt`. It holds 36 `.ttf` files (12 styles for each of `GoogleSansCodeNerdFont`, `GoogleSansCodeNerdFontMono` and `GoogleSansCodeNerdFontPropo`, about 2.57 MB each), `OFL.txt` and `README.md`. Source: https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/GoogleSansCode.tar.xz and https://github.com/ryanoasis/nerd-fonts/releases/download/v3.5.1/SHA-256.txt (commands `shasum -a 256` and `tar -tvJf`), checked 2026-12-01.
- The README of the font says that the source font "has been preprocessed - it is not taken directly from upstream", that "At the moment the fonts are not hinted", and it gives the two download links under `releases/latest/download/`. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/patched-fonts/GoogleSansCode/README.md lines 9-16 and 60-62, checked 2026-12-01.
- The Nerd Fonts readme gives a script form for a release archive (`curl -OL https://github.com/ryanoasis/nerd-fonts/releases/latest/download/JetBrainsMono.tar.xz`), and it says about the download of single files from the repo: "Will not work to get newer fonts as they are not inside the repo anymore". Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/readme.md lines 224-227 and 309, checked 2026-12-01.
- The Nerd Fonts readme names `~/.local/share/fonts` for Linux, `~/.fonts` as a deprecated path, and `~/Library/Fonts` for macOS. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/readme.md lines 314-323, checked 2026-12-01.
- Homebrew has the cask `font-googlesanscode-nerd-font`, version 3.5.1. Its URL is the `GoogleSansCode.tar.xz` asset of v3.5.1 with the same hash, and it puts each file into `$HOME/Library/Fonts`. The token `font-google-sans-code-nerd-font` does not exist (HTTP 404). Source: https://formulae.brew.sh/api/cask.json , checked 2026-12-01.
- The Google Sans Code Nerd Font of this machine did not come from Homebrew: the cask is not in the list of installed casks, and the font folder holds `GoogleSansCodeNF/OFL.txt` and `GoogleSansCodeNF/README.md` from the archive. Source: command `brew list --cask` and /Users/peterkloss/Library/Fonts/GoogleSansCodeNF, checked 2026-12-01.
- `Bun.Archive` of Bun 1.4.4 does not read the `.tar.xz` file: "Unrecognized archive format". The `tar` of macOS lists the same file. Source: command `bun S/archive-test.ts S/nf-download/GoogleSansCode.tar.xz` and command `tar -tvJf S/nf-download/GoogleSansCode.tar.xz`, checked 2026-12-01.
- `fc-list "GoogleSansCode Nerd Font Mono:style=SemiBold" file family style` gives the path `/Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf` on this machine. Source: command `fc-list` (from Homebrew, /opt/homebrew/bin/fc-list), checked 2026-12-01.
- Name ID 5 of each installed Google Sans Code Nerd Font file is `Version 7.001;Nerd Fonts 3.5.1`, and name ID 16 is the family (`GoogleSansCode Nerd Font Mono` for the Mono variant). Source: command `uv run --quiet --with fonttools python3 -I S/metrics.py /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf`, checked 2026-12-01.

## Follow-ups
- Does Ghostty move an icon that is wider than a cell to the left cell edge? The source of Ghostty 1.4.0 says so, and the docstring of `build-font.py` says that an icon is centered on its cell. A render in Ghostty answers it. The answer decides where the new script puts an icon.
- Which center line does the bar get: the middle of the cell (680 units, today) or the middle of a capital letter (716 units, as the icons and the ring)? The spec must decide.
- Does the condition "as high as the capital F" permit the width limit of 1700 units? Today 3 of 11 icons are lower than the F.
- Does the build take the cell, the cap height and the x-height from the person's terminal font when that font is not Google Sans Code? DEC-124 names Google Sans Code as the source.
- The task brief says that Claude Code installs a plugin with no `bun install`. The docs and the cache of this machine say the opposite. Other rows that use this premise need a check.
- Side effect: the session scratch folder `S` holds the proof (`proof/build.ts`, `proof/check.py`), the probe scripts, a `lib-probe/node_modules` folder (17 MB), the Nerd Fonts archive (2.9 MB) and copies of 9 Ghostty source files. A reboot can clear the folder. Copy `proof/build.ts` if the spec wants it as a start.
- Side effect: `uv run --with` put fonttools, pyobjc-framework-CoreText and freetype-py into the cache of `uv`. `bun add` put 18 packages into the cache of Bun. Nothing went into the system Python, into `~/.claude`, `~/Library/Fonts` or `~/.config`.

## Next action
None.
