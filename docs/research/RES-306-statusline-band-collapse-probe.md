---
id: RES-306
status: resolved # in-progress | resolved
kind: research
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-02
outcome: answered
---
# RES-306: The band of a mod stays collapsed while the mod gives it no tree

## Question
After a person collapses the band above the prompt, can the person expand it again in the same session? Task 52 of SPEC-010 asked: the golden runs of prototype version 5.0 show a band that stays collapsed, and run h82 of version 4.18 shows a band that expands again with the same keys.

## Answer
No, with the build of task 52. After one collapse (Ctrl+X Ctrl+A, or a click on the `[-]` mark) the band stays collapsed to the end of the session, and each later dialog opens in the pane. Claude Code lets its toggle key act, and draws its row "▸ plugin panel hidden · ctrl+x ctrl+a or click to show", only while a hook of a mod gives a tree for the band. The build closes its dialog at a collapse and then gives no tree. When the band hook gives one row while the band is collapsed, Claude Code draws its row, and the key or a click expands the band. Not tested: a second session in the same config folder.

## Findings
- Four dry sessions of Claude Code 2.1.334 at 210 by 60 (fullscreen rendering and the classic renderer, each with an empty prompt box and with text in it) gave the same steps: after Ctrl+X Ctrl+A the mod sees `isCollapsed` true, no row "plugin panel hidden" shows, a second Ctrl+X Ctrl+A changes nothing, and Enter on a pill opens the dialog in the pane each time. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-56/results/20261202T214901Z-probe-band/result.md`, checked 2026-12-02.
- The program text of Claude Code 2.1.334 gives the toggle a guard: `Kn("abovePrompt:toggle",()=>{if(!Us)return!1;xr(!sn)}` with `Us=SV()||Gn`. `Gn` is true only while a hook of a plugin returns a tree for the band, and `SV()` is true in fullscreen rendering while a plugin hooks the site `BesidePrompt`. The row "plugin panel hidden" is drawn only for `sn&&Us`. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/build-results/CP56-tools-result.md` part 9, checked 2026-12-02.
- The type file says of `isCollapsed` of the `AbovePrompt` site: "True while the person has collapsed the band: a tree still returns, and nothing of it is on screen". Source: `.claude-plugin/types/claude-code/index.d.ts` of Claude Code 2.1.334, checked 2026-12-02.
- Prototype version 4.18 had a hook on `BesidePrompt`, so its band expanded again (run h82: 28 hook lines with `key=site:beside-prompt`). Version 5.0 removed that hook, so the golden runs stay collapsed (no such line in the log of `golden-main-full-210x60`). Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/build-results/CP56-tools-result.md` part 9, checked 2026-12-02.
- A throwaway copy of the mod whose band hook returns one row of text while `isCollapsed` is true: Claude Code then draws its row "▸ plugin panel hidden · ctrl+x ctrl+a or click to show", the second Ctrl+X Ctrl+A gives `isCollapsed` false, and Enter opens the Model dialog in the band again. All four sessions agree. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/checkpoint-56/results/20261202T215030Z-probe-band-row/result.md`, checked 2026-12-02.
- With an empty prompt box the pane has the keys, and Esc still reaches the `ui.key` hook of the mod: one Esc closes the dialog one time, the focus stays on the pill, and one `ui.close` with the origin `plugin` follows. Source: `~/Dev/ACMElabs/brain-statusline-scratch/session-5/build-results/CP56-tools-result.md` part 9, checked 2026-12-02.

## Follow-ups
- None. DEC-192 holds Peter's decision.

## Next action
None.
