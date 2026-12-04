---
id: RES-269
status: resolved # in-progress | resolved
outcome: answered
kind: research
from: IDEA-022#04
date: 2026-12-01
---
# RES-269: Shipping the statusline font: licenses, terminals and the worktree icon

## Question
For the statusline font: under which licenses can the Brain plugin ship the font or its build script, what does a terminal without the font show, which terminals can map code ranges to a font, and at which code does a Nerd Font hold the icon `nf-cod-worktree_small`?

Needed by IDEA-022#07 (does the plugin ship the font and its build script, with setup for Ghostty, and what does a terminal without the font show) and IDEA-022#11 (the worktree icon).

## Answer
The question is answered for the two decisions. This record gives facts about licenses. It is not legal advice.

Sufficient-answer condition: the record names the license of the source font and of each icon, with what each license asks of a shipped font file and of a shipped build script. It says what a terminal draws without the font, for each code range. It says which of the 8 terminals can map a code range to a font, and it confirms the three Ghostty sizing rules. It gives the code of the worktree icon and its first Nerd Fonts release. The Findings meet each part.

### 1. Licenses
The source font is a cut-down Google Sans Code Nerd Font (Nerd Fonts 3.5.1). Its license is the SIL Open Font License 1.1 (OFL), with no Reserved Font Name. `StatuslineBar18.ttf` keeps the copyright, license and trademark records of that font.

| Icon | Code | Icon set | License of the set |
| --- | --- | --- | --- |
| nf-md-folder_outline | U+F0256 | Material Design Icons | Apache 2.0 |
| nf-md-robot_outline | U+F167A | Material Design Icons | Apache 2.0 |
| nf-fa-check_circle | U+F058 | Font Awesome Free | CC BY 4.0 for the icon, OFL 1.1 for the font |
| nf-dev-git | U+E702 | Devicons (devicons/devicon) | MIT; the Git logo is CC BY 3.0 |
| nf-dev-git_branch, _merge, _compare, _commit | U+E725, U+E727, U+E728, U+E729 | Devicons (vorillaz/devicons, kept by Nerd Fonts) | MIT |
| nf-custom-folder_git | U+E5FB | Nerd Fonts original | MIT |
| nf-cod-github | U+EA84 | Codicons | CC BY 4.0 |
| nf-cod-worktree_small | U+EC7D | Codicons | CC BY 4.0 |

The font file also holds one icon that the statusline does not use: U+100015, which looks like `md-gauge` (Apache 2.0).

If Brain ships the font file:

- The font file is a Modified Version of an OFL font. OFL condition 5 keeps it under the OFL, so the font file cannot be under MIT. The OFL permits a bundle with software under another license, and the OFL FAQ says that only the font part stays under the OFL.
- Each copy must contain the copyright notice and the OFL text. Brain must not sell the font by itself, and must not use the Google names to promote it.
- Apache 2.0 asks for a copy of the license and a notice of changes. CC BY 4.0 and CC BY 3.0 ask for credit, a link to the license, and a note that the icon was changed. MIT asks for the copyright and permission notice.
- Notices under `licenses/`: the OFL text with the Google Sans Code copyright line; the Nerd Fonts LICENSE; the Apache 2.0 text for Material Design Icons; the Font Awesome Free license; the devicon MIT license; the Codicons CC BY 4.0 notice with credit to Microsoft; and a credit for the Git logo (Jason Long, CC BY 3.0). A note must say that the icons were scaled.
- UNVERIFIED: that each icon license permits the icon inside a font that is "entirely" under the OFL. Nerd Fonts distributes its patched fonts this way, but no source in this record confirms the point.

If Brain ships only the build script:

- Brain distributes no third-party glyph. The script copies the glyphs on the user's machine, from a Nerd Font that the user installed. The conditions of the OFL, Apache 2.0 and CC BY apply to a person who distributes or shares the material.
- The script imports fontTools (MIT) and does not contain it. Then Brain needs no new notice under `licenses/`.
- Limit: the script needs a source font (SRC) with the old bar pieces. That SRC is itself a cut-down Google Sans Code Nerd Font, and it is not in the script folder. If Brain ships that SRC, the OFL duties apply again. To ship only a script, the script must start from a font of the user, or make an empty font. The script takes only the cell height and the cap height from SRC.

Conflicts:

- No license here forbids distribution beside MIT code. The conflict is the label: the font file is OFL, and CC BY material is "non-sublicensable", so the MIT license of Brain cannot cover the font file or its icons.
- Trademarks. The GitHub mark (`nf-cod-github`) is a trademark of GitHub, Inc. The Git logo (`nf-dev-git`, and the logo on `nf-custom-folder_git`) is a Mark of the Git trademark policy. No icon license grants a trademark right. The Git policy permits use that identifies or refers to Git. The GitHub brand page says not to stretch or alter the logo; the build script scales it with one factor for both axes. The font name "Statusline Bar 18" contains no Google name.
- UNVERIFIED: that the glyph `nf-custom-folder_git` contains the Git logo. A comment in `statusline.ts` says so; this record did not draw the glyph.

### 2. Without the font
"Not installed" means that no font on the machine holds the code. "Not mapped" means that the font is installed but the terminal has no map line.

| Codes | Role | What a terminal draws without the font |
| --- | --- | --- |
| U+E0B4, U+E0B6 | Pill caps | These codes are not in the statusline font. Ghostty and VS Code draw them themselves. Other terminals take them from a Nerd Font. |
| U+E0D6, U+E0D7 | Dividers | A Nerd Font draws its own glyphs (`ple-right_hard_divider_inverse`, `ple-left_hard_divider_inverse`). Ghostty stretches them to the cell. |
| U+100010-U+10001A | Icons | Not installed: no font has them. Ghostty draws U+FFFD; WezTerm draws its "Last Resort" glyph. Not mapped: macOS font fallback finds an installed statusline font. |
| U+16A1-U+16B4, U+16C0-U+16D3 | Ring | Two Runic letters. On macOS they come from Apple Symbols, also when the font is installed but not mapped. |
| U+16D8-U+16DB | Bar pieces | A row of Runic letters, from Apple Symbols on macOS. |
| U+2800 | Spacer | This code is not in the statusline font. The Braille blank comes from the terminal, a Nerd Font or Apple Braille. |

So the Runic codes need a map in each terminal: the system prefers its own Runic font. The icon codes need only an installed font on macOS, but macOS picks one of the installed versions.

UNVERIFIED: what Ghostty draws at U+E0D6 and U+E0D7 when the terminal font is not a Nerd Font. UNVERIFIED: what kitty, iTerm2, Alacritty, Apple Terminal and Warp draw for a code that no font holds. UNVERIFIED: the fallback on Linux and Windows.

### 3. Terminals
| Terminal | Map a code range to a named font | Setting | Applies to a running window |
| --- | --- | --- | --- |
| Ghostty | Yes | `font-codepoint-map` | No. Only new windows and tabs. |
| kitty | Yes | `symbol_map` | Yes. A config reload builds the symbol map again. |
| iTerm2 | Yes | Profiles, Text, Special Exceptions (needs the non-ASCII font) | UNVERIFIED |
| WezTerm | No map. An ordered font list only. | `wezterm.font_with_fallback` | The docs say most options apply at once. UNVERIFIED for fonts. |
| VS Code terminal | No map. A CSS font list only. | `terminal.integrated.fontFamily` | UNVERIFIED |
| Alacritty | No | none in the config reference | not applicable |
| Apple Terminal | No | none in the Text settings | not applicable |
| Warp | No | none in the text settings | not applicable |

In WezTerm and VS Code the first font of the list that has a glyph wins. UNVERIFIED: that the statusline font as the first font of the list works as a map there.

The three Ghostty sizing rules are confirmed in the source of Ghostty 1.4.0, the version on this machine:

1. U+E0D6 and U+E0D7 have `.size = .stretch`: Ghostty stretches the glyph to the cell in both directions. The entry also has small negative paddings (2.5% of the width, 0.5% of the height) and a limit `max_xy_ratio = 0.7`. UNVERIFIED: the exact effect of the paddings and of the limit.
2. A private-use code with no Nerd Font entry is a symbol with `.size = .fit`: Ghostty shrinks a glyph that does not fit its bounds. The bounds are 2 cells only if the next cell is empty or a space. They are 1 cell in three cases: the next cell is not a space, the cell is the last column, or the cell before holds a symbol that is not a graphics element.
3. A Runic code is not a symbol and has no entry: its constraint is `.none`, and Ghostty does not resize the glyph.

Ghostty takes these rules from the code, not from the font. If the mapped font is missing, Ghostty logs a warning and uses its normal order.

### 4. The worktree icon
- `nf-cod-worktree_small` is U+EC7D. `nf-cod-worktree` is U+EC7E.
- Nerd Fonts v3.5.0 (2026-08-02) is the first release with the two icons; it updated Codicons to 0.0.45. v3.4.0 has neither.
- The Nerd Font files on this machine are release 3.5.1, and they hold U+EC7D and U+EC7E.
- For the build script: the spec changes from `icon:0x100013:0xE5FB` to `icon:0x100013:0xEC7D`. The icon source must be a Nerd Font of release 3.5.0 or later; with an older font the script stops with a `KeyError`. The license is CC BY 4.0, the same as for `nf-cod-github`.

## Findings

### Capability check
- The skill `brain:source-driven-development` is not in the host's skill list; the Skill tool gave `Unknown skill`. The skill was loaded from its file, and its source hierarchy, retrieval safety and citation rules apply here. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:63-179, checked 2026-12-01.
- Local file reads answered: `build-font.py`, `statusline.ts` and the Ghostty config were read. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:1-221, checked 2026-12-01.
- Python fontTools is not in the system Python (`ModuleNotFoundError`). `uv run --with fonttools` answered and read the name and cmap tables; no package went into the system Python. Source: command `uv run --quiet --with fonttools python names.py /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf`, checked 2026-12-01.
- Web reads answered: `curl` got `glyphnames.json` of Nerd Fonts with HTTP 200. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/master/glyphnames.json (etag `656a0127dc1a8d5664edeaf43c9eed27d4ea9c341fc334b49db33b155df00916`), checked 2026-12-01.
- The Brain CLI 0.13.0 has no `sdd-cache` command (`unknown command: sdd-cache`). Validators in this record come from the HTTP headers. Source: command `brain sdd-cache lookup <url>`, checked 2026-12-01.

### The worktree icon
- Nerd Fonts names `cod-worktree_small` at U+EC7D and `cod-worktree` at U+EC7E. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/glyphnames.json (METADATA version 3.5.1, date 2026-08-21), checked 2026-12-01.
- Nerd Fonts v3.5.0 (published 2026-08-02) is the first release with the two names; its `glyphnames.json` has them, and the `glyphnames.json` of v3.4.0 (2025-04-24) has neither. The release note of v3.5.0 lists "Update Codicons to 0.0.45 #2027" under Breaking. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.0/glyphnames.json , https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.4.0/glyphnames.json and https://api.github.com/repos/ryanoasis/nerd-fonts/releases , checked 2026-12-01.
- The Nerd Font files on this machine are release 3.5.1 (name ID 5: `Version 7.001;Nerd Fonts 3.5.1`), and their cmap tables hold U+EC7D and U+EC7E. This was checked for `GoogleSansCodeNerdFontMono-SemiBold.ttf` and `FiraCodeNerdFont-Regular.ttf`. Source: /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf (fontTools `getBestCmap`), checked 2026-12-01.

### The font file on this machine
- `StatuslineBar18.ttf` has 62 glyphs: `.notdef` and 61 glyphs with a code. The codes are U+16A1-U+16B4, U+16C0-U+16D3, U+16D8-U+16DB, U+E0D6, U+E0D7, U+100000-U+100003 and U+100010-U+10001A. It has no glyph at U+E0B4, U+E0B6 or U+2800. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (fontTools `getBestCmap`, `getGlyphOrder`), checked 2026-12-01.
- The name table of `StatuslineBar18.ttf` keeps the records of its source font: copyright "Copyright 2026 The Google Sans Code Project Authors (github.com/googlefonts/googlesans-code)", version "Version 7.001;Nerd Fonts 3.5.1", manufacturer "Google LLC", trademark "“Google”, “Google Sans” and “Google Sans Code” are trademarks of Google LLC.", and license "This Font Software is licensed under the SIL Open Font License, Version 1.1." So the source font is a cut-down copy of a Google Sans Code Nerd Font, release 3.5.1. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (name IDs 0, 5, 7, 8, 13), checked 2026-12-01.
- The build script keeps all tables of SRC and changes only name IDs 1, 3, 4, 6 and 16. It reads the cell height and the cap height from SRC (`hhea.ascent`, `hhea.descent`, `OS/2.sCapHeight`). Source: /Users/peterkloss/.claude/statusline-font/build-font.py:70-74 and :215-220, checked 2026-12-01.
- The folder of the build script holds only `build-font.py`. The SRC font of the first build is not there; the earlier outputs `StatuslineBar4.ttf` to `StatuslineBar17.ttf` are in the user font folder, and `StatuslineBar4.ttf` holds only 4 codes. Source: /Users/peterkloss/.claude/statusline-font/ and /Users/peterkloss/Library/Fonts/StatuslineBar4.ttf, checked 2026-12-01.
- The font file holds one icon that `statusline.ts` does not name: U+100015. Its outline is closest to `md-gauge` (U+F029A) of the Nerd Font. The other ten icons match the codes in the comments of `statusline.ts`. Source: outline comparison of /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf with /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFont-SemiBold.ttf, and /Users/peterkloss/.claude/statusline.ts:307-319, checked 2026-12-01.

### Licenses: the source font
- The upstream license file of Google Sans Code is the SIL Open Font License 1.1 (OFL). Its copyright line is "Copyright 2025 The Google Sans Code Project Authors (github.com/googlefonts/googlesans-code)" and it names no Reserved Font Name. Source: https://raw.githubusercontent.com/googlefonts/googlesans-code/main/OFL.txt (etag `3b1bd05e1243d91e9d5a7ef5def867a54994c65eb0bc48199ea6e44fe633328b`), checked 2026-12-01.
- Nerd Fonts lists Google Sans Code as `OFL-1.1-no-RFN`, and says that its patched fonts are under the OFL 1.1. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/master/license-audit.md (etag `a2aa4fb0244fcbf7d4fb5ce19b3d1d8e3a3d6a966091e35b43167645eedbe1f2`) and https://raw.githubusercontent.com/ryanoasis/nerd-fonts/master/LICENSE (etag `ab73d165333e06df0e6303d560df061a8b49313b71cc24b8004052b2ffd583b4`), checked 2026-12-01.
- The OFL defines a "Modified Version" as "any derivative made by adding to, deleting, or substituting — in part or in whole — any of the components of the Original Version". Its condition 5 says: "The Font Software, modified or unmodified, in part or in whole, must be distributed entirely under this license, and must not be distributed under any other license". Source: https://raw.githubusercontent.com/googlefonts/googlesans-code/main/OFL.txt lines 39-42 and 74-78, checked 2026-12-01.
- OFL condition 2 permits a bundle: the font "may be bundled, redistributed and/or sold with any software, provided that each copy contains the above copyright notice and this license", as text files, headers or metadata fields in the font. Condition 1 forbids the sale of the font by itself. Condition 4 forbids the use of the names of the copyright holders to promote a Modified Version. Source: https://raw.githubusercontent.com/googlefonts/googlesans-code/main/OFL.txt lines 53-72, checked 2026-12-01.
- The OFL FAQ says that a program which ships an OFL font does not come under the OFL: "Only the portions based on the Font Software are required to be released under the OFL." (1.3). It says that a bundle needs "At a minimum ... the copyright statement, the license notice and the license text" (1.20), and that nobody must publish the build scripts of a derivative font (3.6). Source: https://openfontlicense.org/ofl-faq/ entries 1.3, 1.20 and 3.6, checked 2026-12-01.
- `fontTools`, the one library that `build-font.py` imports, is under the MIT license. Source: https://raw.githubusercontent.com/fonttools/fonttools/main/LICENSE (etag `f9757303a9e070a03864abadd2257742d4a1d3cb77135250227d18017c164cf9`) and /Users/peterkloss/.claude/statusline-font/build-font.py:63-68, checked 2026-12-01.

### Licenses: the icons
- Nerd Fonts 3.5.1 names the license of each icon set: Codicons 0.0.45 CC BY 4.0, Devicons 2.17.0 MIT, Font Awesome 6.5.1 CC BY 4.0, MaterialDesign Apache 2.0, "Seti and original" MIT. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/glyphs/README.md (etag `356e195553af6fb5935bc93299b136d48adf7ade7675b37e9d220fa12bdcbc68`) and /Users/peterkloss/Library/Fonts/GoogleSansCodeNF/README.md, checked 2026-12-01.
- `nf-md-folder_outline` (U+F0256) and `nf-md-robot_outline` (U+F167A) are Material Design Icons. The Pictogrammers Free License puts the icons and the fonts under Apache 2.0; it adds that some icons are "redistributed under their respective licenses". Source: https://raw.githubusercontent.com/Templarian/MaterialDesign/master/LICENSE (etag `396bbe82b4d770d72a86fe1bd5c3029f95ef7316f6db48260343eae11f6e8a13`), checked 2026-12-01.
- Apache 2.0 section 4 asks a redistributor to give a copy of the license, to mark changed files, to keep the notices of the source form, and to include the NOTICE file if the work has one. Source: https://www.apache.org/licenses/LICENSE-2.0.txt lines 90-118, checked 2026-12-01.
- `nf-fa-check_circle` (U+F058) is a Font Awesome Free icon. Font Awesome licenses the icons as SVG under CC BY 4.0 and the icons in font files under the OFL 1.1 "with Reserved Font Name: "Font Awesome"". It says "Attribution is required by MIT, SIL OFL, and CC BY licenses". Source: https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/LICENSE.txt (etag `640f59ffbcbe7c862d7ef967c65ff4f12e7c929b9600012d1578511a5bc1003c`), checked 2026-12-01.
- `nf-dev-git` (U+E702) comes from `git/git-plain.svg` of devicons/devicon, which is under the MIT license ("Copyright (c) 2015 konpa"). The devicon README says that logos are the property of their owners and that "Usage of these logos should be done according to the company/brand/service's brand policy". Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/glyphs/devicons/mapping line 7, https://raw.githubusercontent.com/devicons/devicon/master/LICENSE and https://raw.githubusercontent.com/devicons/devicon/master/README.md line 85, checked 2026-12-01.
- `nf-dev-git_branch`, `nf-dev-git_merge`, `nf-dev-git_compare` and `nf-dev-git_commit` (U+E725, U+E727, U+E728, U+E729) come from the older vorillaz/devicons set, which Nerd Fonts keeps in its own repo. The README of vorillaz/devicons says the set is "free to use and licensed under MIT". That repo has no LICENSE.md file at its default branch (HTTP 404). Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/glyphs/devicons/mapping lines 42-46, https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/glyphs/devicons/vorillaz/README.md and https://raw.githubusercontent.com/vorillaz/devicons/master/README.md line 10, checked 2026-12-01.
- `nf-custom-folder_git` (U+E5FB) is an original icon of Nerd Fonts (`git-folder_nf.svg`; the `_nf` suffix marks the "Original" set). Nerd Fonts lists that set as MIT. The same code also has the name `custom-folder_git_branch`. Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/svgs/icons.tsv lines 16-17 and https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/src/svgs/README.md, checked 2026-12-01.
- `nf-cod-github` (U+EA84), `nf-cod-worktree_small` (U+EC7D) and `nf-cod-worktree` (U+EC7E) are Codicons of Microsoft. The repo licenses its content under CC BY 4.0 (file LICENSE) and its code under MIT (file LICENSE-CODE). Its README says: "The licenses for this project do not grant you rights to use any Microsoft names, logos, or trademarks". Source: https://raw.githubusercontent.com/microsoft/vscode-codicons/main/README.md lines 96-104 (etag `ef852a25e787c9b3d5101962aad91fa0e862321e44372de205c774a4ba09896b`) and https://raw.githubusercontent.com/microsoft/vscode-codicons/main/LICENSE, checked 2026-12-01.
- CC BY 4.0 section 3(a)(1) asks a person who shares the material to keep the identification of the creator, a copyright notice, a notice that refers to the license, a notice that refers to the disclaimer of warranties, and a link to the material, and to indicate changes. Source: https://creativecommons.org/licenses/by/4.0/legalcode.txt lines 210-240, checked 2026-12-01.

### Trademarks
- The Git logo is under the Creative Commons Attribution 3.0 Unported License: "Git Logo by Jason Long is licensed under the Creative Commons Attribution 3.0 Unported License". Source: https://git-scm.com/community/logos , checked 2026-12-01.
- The Git logos are Marks of the Git trademark policy. The policy permits use without written permission "To identify the Git software as a distinct component of a software offering" and "To factually refer to the Git Project itself, its products, or its protocols". It forbids use "In any way that indicates a greater degree of association between you and the Git Project than actually exists". Source: https://git-scm.com/about/trademark sections 1, 2.2 and 2.3, checked 2026-12-01.
- The GitHub Logo Policy says: "You can add GitHub logos to your website or third-party application in some scenarios", and it sends the reader to https://github.com/logos for the rules. Source: https://docs.github.com/en/site-policy/other-site-policies/github-logo-policy , checked 2026-12-01.
- Font Awesome asks for brand icons: "Please do not use brand logos for any purpose except to represent the company, product, or service to which they refer". Source: https://raw.githubusercontent.com/FortAwesome/Font-Awesome/6.x/LICENSE.txt section "Brand Icons", checked 2026-12-01.
- The name table of `StatuslineBar18.ttf` names Google LLC as the manufacturer and keeps the Google trademark line, but the family name "Statusline Bar 18" contains no Google name. Source: /Users/peterkloss/Library/Fonts/StatuslineBar18.ttf (name IDs 1, 7, 8), checked 2026-12-01.
- Brain keeps one notice file for each upstream under `licenses/`, named `<upstream>.LICENSE`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-mod/licenses/ (3 files), checked 2026-12-01.

### Ghostty
- The Ghostty on this machine is version 1.4.0. Source: command `/Applications/Ghostty.app/Contents/MacOS/ghostty +version`, checked 2026-12-01.
- `font-codepoint-map` maps one code or a range of codes to a named font: the syntax is `codepoint=fontname`, a range is `U+ABCD-U+DEFG`, and the setting can repeat. "Changing this configuration at runtime will only affect new terminals, i.e. new windows, tabs, etc". Source: command `ghostty +show-config --default --docs` (Ghostty 1.4.0), the text above `font-codepoint-map`, checked 2026-12-01.
- The Ghostty config of this machine maps U+100000-U+10001F, U+E0D6-U+E0D7 and U+16A0-U+16DF to "Statusline Bar 18". It does not map U+E0B4, U+E0B6 or U+2800. Source: /Users/peterkloss/.config/ghostty/config:23-26, checked 2026-12-01.
- Rule 1, confirmed. The constraint of U+E0D6 and of U+E0D7 is `.size = .stretch` with `.max_constraint_width = 1`, and `stretch` means "Stretch the glyph to exactly fit the bounds in both directions, disregarding aspect ratio." The entry also has `pad_left` and `pad_right` of -0.025, `pad_top` and `pad_bottom` of -0.005, and `max_xy_ratio = 0.7` ("Maximum aspect ratio (width/height) to allow when stretching"). The renderer takes this constraint by code, before it looks at the font. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/nerd_font_tables.zig (3-level table, looked up for U+E0D6 and U+E0D7), https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/Glyph.zig lines 111-138 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/generic.zig lines 3501-3511, checked 2026-12-01.
- Rule 2, confirmed. A code with no entry in the Nerd Font table gets `.size = .fit` if it is a symbol, and `fit` means "Scale the glyph down if needed to fit within the bounds, preserving aspect ratio." U+100010 has no entry. A symbol is each private-use code (general category `other_private_use`) and each code of 8 named blocks (Arrows, Dingbats, Emoticons, Miscellaneous Symbols, Enclosed Alphanumerics, Enclosed Alphanumeric Supplement, Miscellaneous Symbols and Pictographs, Transport and Map Symbols). Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/generic.zig lines 3501-3507 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/build/uucode_config.zig (`IsSymbolComponent`), checked 2026-12-01.
- Rule 2, the width. A symbol can use 2 cells only if the next cell is empty or a space. It gets 1 cell in three cases: the next cell is not a space, the cell is the last column, or the cell before it holds a symbol that is not a graphics element. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/cell.zig lines 250-289, checked 2026-12-01.
- Rule 3, confirmed. A code that is not a symbol and has no entry in the Nerd Font table gets the constraint `.none` ("Don't constrain the glyph in any way"), and its width is the grid width of the cell. The Runic block and the Braille Patterns block are not in the symbol list, and U+16A0, U+16D8 and U+2800 have no entry in the table. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/generic.zig lines 3504-3507, https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/renderer/cell.zig lines 263-266 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/build/uucode_config.zig (`IsSymbolComponent`), checked 2026-12-01.
- U+EC7D has no entry in the Nerd Font table of Ghostty 1.4.0, but the older Nerd Font codes have one: U+E5FB, U+EA84 and U+F0256 get `.size = .fit_cover1` with `.height = .icon`. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/nerd_font_tables.zig (looked up for each code), checked 2026-12-01.
- Ghostty resolves a glyph in this order: the codepoint map, then its own sprite face, then the loaded fonts, then a fallback font from the system. If the mapped font is not found, Ghostty logs "font lookup for codepoint map failed" and continues with the next step. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/CodepointResolver.zig lines 95-118, 131-145 and 252-268, checked 2026-12-01.
- Ghostty draws U+E0B4, U+E0B6 and U+2800-U+28FF itself (`drawE0B4`, `drawE0B6`, `draw2800_28FF`). Its Powerline sprite file covers U+E0B0-U+E0D4, with no function for U+E0D6 or U+E0D7. Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/sprite/draw/powerline.zig lines 1, 235 and 328, and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/sprite/draw/braille.zig line 57, checked 2026-12-01.
- When no font holds a code, Ghostty draws the replacement character U+FFFD, or a space if no font has U+FFFD. Its fallback search on macOS refuses the font "LastResort". Source: https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/shaper/run.zig lines 229-244 and https://raw.githubusercontent.com/ghostty-org/ghostty/v1.4.0/src/font/discovery.zig lines 613-614, checked 2026-12-01.

### Without the font: the fonts of this machine
- The Nerd Fonts of this machine (release 3.5.1) hold U+E0B4, U+E0B6, U+E0D6, U+E0D7 and U+2800. They hold no code of U+16A0-U+16DB and no code of U+100000-U+10001A. This was checked for the GoogleSansCode, FiraCode, JetBrainsMono, NotoSansM and RobotoMono Nerd Fonts. Source: /Users/peterkloss/Library/Fonts/GoogleSansCodeNerdFontMono-SemiBold.ttf and /Users/peterkloss/Library/Fonts/FiraCodeNerdFont-Regular.ttf (fontTools `getBestCmap`), checked 2026-12-01.
- A Nerd Font names its own glyphs at the two divider codes `ple-right_hard_divider_inverse` (U+E0D6) and `ple-left_hard_divider_inverse` (U+E0D7). It names the pill caps `ple-right_half_circle_thick` (U+E0B4) and `ple-left_half_circle_thick` (U+E0B6). Source: https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v3.5.1/glyphnames.json , checked 2026-12-01.
- Of the macOS system fonts, only `Apple Symbols.ttf`, `Geneva.ttf` and `LastResort.otf` hold the Runic codes U+16A0 and U+16D8. Only `LastResort.otf` holds U+100010. The Apple Braille fonts and `Apple Symbols.ttf` hold U+2800. Source: fontTools `getBestCmap` on each font file in /System/Library/Fonts, /System/Library/Fonts/Supplemental and /Library/Fonts, checked 2026-12-01.
- The macOS font fallback (`CTFontCreateForString`) on this machine gives Apple Symbols for U+16A1, U+16C0 and U+16D8, also while the statusline fonts are installed. It gives one of the installed statusline fonts for U+100010 (`StatuslineBar7-Regular`) and for U+10001A (`StatuslineBar12-Regular`). With Menlo as the base font it gives LastResort for U+E0B4, U+E0B6, U+E0D6 and U+E0D7, and Apple Braille for U+2800. With the GoogleSansCode Nerd Font as the base font, these five codes stay in that font. Source: command `uv run --with pyobjc-framework-CoreText python ctfallback.py` on macOS (Darwin 27.2.0), checked 2026-12-01.
- 15 versions of the statusline font are installed, `StatuslineBar4.ttf` to `StatuslineBar18.ttf`, each with its own family name. Source: /Users/peterkloss/Library/Fonts/ (file list), checked 2026-12-01.

### Other terminals
- kitty maps code ranges to a font with `symbol_map`: "Map the specified Unicode codepoints to a particular font", with the syntax `symbol_map codepoints Font Family Name`. For private-use and some symbol codes, kitty draws a glyph larger across the cells of the spaces that follow it; `narrow_symbols` limits a code range to a number of cells. Source: https://sw.kovidgoyal.net/kitty/conf/ (options `symbol_map` and `narrow_symbols`), checked 2026-12-01.
- kitty reloads its config when the file changes (`auto_reload_config`), on ctrl+shift+f5 (ctrl+cmd+, on macOS) and on the signal SIGUSR1. The reload applies the changes, but "a handful of options cannot be dynamically changed and require a full restart". The reload code calls `set_font_family(opts)`, which builds the symbol map again, and then resizes each OS window. Source: https://sw.kovidgoyal.net/kitty/conf/ and https://raw.githubusercontent.com/kovidgoyal/kitty/master/kitty/boss.py (`apply_new_options`, commit `fc466b3c2a44adb0075ff937b0e2ad98f8a012c6`) and https://raw.githubusercontent.com/kovidgoyal/kitty/master/kitty/fonts/render.py lines 208-217, checked 2026-12-01.
- The WezTerm font docs show an ordered font list and no map from a code range to a font: "Glyphs are looked up in the first font in the list but if missing the next font is checked and so on." WezTerm adds its own default fallback, which includes the Nerd Font Symbols font, then tries the system fallback, and then draws "a special "Last Resort" glyph as a placeholder". Source: https://wezterm.org/config/lua/wezterm/font_with_fallback.html and https://wezterm.org/config/fonts.html (section Fallback), checked 2026-12-01.
- WezTerm draws some ranges itself when `custom_block_glyphs` is true (the default): Box Drawing, block elements, Braille Patterns (U+2800) and "Powerline triangle, curve and diagonal glyphs". WezTerm watches its config file and reloads it; "the majority of options will take effect immediately". Source: https://wezterm.org/config/lua/config/custom_block_glyphs.html and https://wezterm.org/config/files.html , checked 2026-12-01.
- iTerm2 has "Special Exceptions" in its profile text settings: "A special exception is a rule that maps a range of codes from another font into the terminal, possibly at a different range." The option shows when the non-ASCII font is enabled, and the rules can be exported and imported. iTerm2 also has "Use built-in Powerline glyphs". Source: https://iterm2.com/documentation-preferences-profiles-text.html , checked 2026-12-01.
- The Alacritty config reference lists these font settings: `normal`, `bold`, `italic`, `bold_italic`, `size`, `offset`, `glyph_offset` and `builtin_box_drawing`. It lists no map from a code range to a font. `builtin_box_drawing` (default true) covers U+2500-U+259F, U+1FB00-U+1FB3B and the powerline symbols U+E0B0-U+E0B3. `live_config_reload` is true by default. Source: https://alacritty.org/config-alacritty.html , checked 2026-12-01.
- The Text settings of Apple Terminal have one font for a profile ("click Change in the Font section, then select the font, typeface, and size"). The page lists no fallback font and no map from a code range to a font. Source: https://support.apple.com/guide/terminal/change-profiles-text-settings-trmltxt/mac , checked 2026-12-01.
- The Warp text settings are font type, font weight, font size, line height, thin strokes, minimum contrast and ligatures. The page lists no map from a code range to a font. After a font is installed, "you need to restart Warp for it to show on the list of options". Source: https://docs.warp.dev/terminal/appearance/text-fonts-cursor , checked 2026-12-01.
- The VS Code terminal takes `terminal.integrated.fontFamily` as a CSS font-family string: ""'Fira Code', monospace" will configure Fira Code as the primary font and monospace as the fallback when it lacks glyphs." The page lists no map from a code range to a font. With GPU acceleration on, VS Code draws these ranges itself (`terminal.integrated.customGlyphs`): Box Drawing, Block Elements, Braille Patterns (U+2800-U+28FF), Powerline Symbols (U+E0A0-U+E0D4), Progress Indicators (U+EE00-U+EE0B), Git Branch Symbols and Symbols for Legacy Computing. Source: https://code.visualstudio.com/docs/terminal/appearance (sections Text style and Custom glyphs), checked 2026-12-01.
- `build-font.py` reads an icon with `icons.getBestCmap()[src_cp]`, so a source font without the code stops the build with a `KeyError`. Source: /Users/peterkloss/.claude/statusline-font/build-font.py:104, checked 2026-12-01.
- The standalone GitHub mark "may be used in GitHub-owned environments or where the brand is already clearly established", and the page says "Don’t compress distort, skew, stretch, or alter the logo in any way." The GITHUB logo design and the INVERTOCAT logo design are trademarks of GitHub, Inc. Source: https://brand.github.com/foundations/logo (the target of https://github.com/logos), checked 2026-12-01.
- CC BY 4.0 grants a "non-sublicensable" license. Source: https://creativecommons.org/licenses/by/4.0/legalcode.txt line 139, checked 2026-12-01.

## Follow-ups
- Does each icon license permit the icon inside a font file that is entirely under the OFL? This record gives the license texts only; the question needs a legal review before Brain ships the font file.
- Which family name does a shipped or built font get? Each build on this machine has a new family name, 15 versions are installed, and macOS font fallback picks one of them for the icon codes.

## Next action
None.
