---
id: DEC-184
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#89 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-303] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-184: The mod draws its dialogs, hints and controls with shared components in mod/ui

## Context
The keyboard focus prototype (RES-303) drew its dialogs, key hints, segment controls and option groups in one file of 2,143 lines, with each spacing and shape rule written at its place of use. Peter proposed, after prototype version 4.20, components as in React: "a dialog component, hint component, segment control component, select component, etc and standardize layout and props", where the hints component holds the known hints with their key outline, description and order, so that "using it would just mean listing the hints to render", and a dialog takes title, description, hints and children.

## Decision
Peter decided on 2026-12-02 that the mod draws its dialogs, hints and controls with shared components, in the shared folder `mod/ui/`, beside the feature folders of DEC-164 ("Shared folder mod/ui/").

- A component is a plain function that takes props and returns a tree of `Box` and `Text` (the mod's tree elements from `$.ui.resolve`). It calls no other mods API, so `bun:test` tests it at seam 2 of DEC-155.
- `Dialog`: `title`, `description`, `hints`, children as its content. It owns the panel, the large title, the space of 69 px above the first item and below the last item, and the hint row.
- `Hints`: a fixed table of the known hints, each with its key outline, its word and its place in the order. A caller lists the hints to show.
- `SegmentControl` and `Select` (single and multi): each owns its label above it (small capitals, dim gray), the spaces between items (40 px between options, 58 px between groups and controls), wrap-around and its focus state.

## Considered Options
- The components inside `mod/statusline/`, moved later when a second feature needs them. Rejected: the views and the opening question need the same dialogs; one place from the start.
- Each feature draws its own trees, as the prototype does. Rejected: each rule then has many places of use.

## Consequences
- DEC-164's layout gets one shared folder; each feature still has its own folder and hooks in `register.ts`.
- Task 37's note "move the shared pill helpers into one file" fits here; row 87 decides if the pill parts move into `mod/ui/` too.
- The exact props and the hint table are set in the spec and the plan (row 87), from RES-303.
