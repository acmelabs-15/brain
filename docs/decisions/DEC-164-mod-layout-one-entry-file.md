---
id: DEC-164
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#41 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-288, RES-292] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-164: The Brain mod has one entry file with each hook, and one folder for each part

## Context
A plugin has one mod. The statusline, the views (IDEA-015), the opening question (IDEA-013) and the board tool share the mod of Brain. No other branch has mod code in the repo, so this branch sets the layout (RES-288). RES-288 gave three layouts: (A) an entry file that only starts each part, and each part registers its own hooks in its own folder; (B) one entry file that holds each hook, with the logic in files beside it; (C) several source files and one built file. Peter asked what the community does. RES-292 counted it: each of Anthropic's 7 mods and 92% of 215 public mods keep each hook in the one entry file; 8% use the form of A; 3% ship a built file.

## Decision
Peter decided on 2026-12-01: the mod has layout B, in the form of Anthropic's mods.

- One entry file holds each hook of each part. Each hook is a short call into the folder of its part.
- Each part has its own folder, with its logic and its tests: the statusline first, and the views, the opening question and the board tool later, from their branches.
- The mod has no build step. Claude Code loads the source files.

## Reasons
- It is the common practice that Peter asked for, also for a mod with more than one feature: `easel` and `diff` of Anthropic hold two or more features in this form (RES-292).
- Each part still has its own folder, so each branch works mostly in its own files.
- One public mod with 8 features moved to this same form after its entry file grew to 1,705 lines: a folder for each feature, and each hook still in the entry (RES-292).

## Alternatives
- A: each part registers its own hooks. This was the agent's first recommendation, for fewer merge conflicts. Not chosen: it is the form of 8% of the public mods.
- C: one built file. Rejected: a build step that the docs call not necessary, a generated file that can go out of date, and no mod of Anthropic has it.

## Consequences
- Each branch adds its hooks to the same entry file, so small merge conflicts can occur there. The short calls keep them small.
- Limits of Claude Code that the entry file carries (RES-288): one hook for the start of a session, which calls the start function of each part, each call with its own `try`; each part catches its own errors, because one error stops the full mod; the state declaration is `types/index.d.ts` in the plugin root; each state key and each option key starts with the name of its part.
- A change of an option reloads the mod, and the start of a session runs again. A part that must run one time, such as the opening question, keeps a flag (RES-288).
- The docs and each mod of Anthropic put the entry at `hooks/register.ts`, and the tests in `tests/` (RES-292). The folder `hooks/` of Brain holds vendored files, and the repo rule puts Bun tests in `__tests__`. The spec sets the exact folders, the file that declares `modules`, and the changes of the type check, lint, format and test commands.
- DEC-155 stays as it is. `claude plugin test` runs each Bun test of the repo too, and each fails there (RES-288); the four kinds of test of DEC-155 do not use that command.
- The views prototype has its hooks in one file of its own plugin. It moves its hooks into the entry and its logic into its folder when its branch merges (RES-288).
- The glossary gives "part" to a piece of a pill. The word for a part of the mod is "feature" (DEC-168).
- Mods are about 2 months old, so the practice is young (RES-292).
