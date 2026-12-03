---
id: DEC-195
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: SPEC-010 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-307, RES-308] # the RES files this decision rests on
decided: 2026-12-02 by Peter
---
# DEC-195: The UI values of the statusline are state atoms, and the store keeps what must stay over sessions

## Context
The effort segment of the model pill showed an old effort level, because the mod had no one rule for where a value comes from and where it lives (RES-307). Peter asked for one model for each value of the statusline. RES-308 lists each value with the events that can update it. The first draft of SPEC-010 R16 kept each value that Claude Code owns in the memory of the mod, and the main session recommended that.

## Decision
Peter decided in the chat on 2026-12-02, after that recommendation (his words):

- "I think we should be using $.state atoms for the values that are used in the UI so that the UI automatically redraws/rerenders when they are changed".
- "I think we should be using the $.store of the mod for values that make sense to keep over sessions - senarios could be the store is checked for a value on session start and if it has it, it is used to rehydrate the $.state atom value - work-trees could potentially be another, though not totally sure about that".
- "the whole point of mapping all of those values to events was so we would know which events to use to update an atom $.state and which ones to use to update $.store values - some might update both".

So each value that the UI of the statusline shows or reads is a `$.state` value, read in a draw as an atom, so that a write draws the site again. The store holds each value that must stay over sessions, and `session.start` writes a stored value into its atom. Each value has a named list of the native events that update its atom, its store value, or both. The classic file watch stays for the git changes (Peter, the same day).

## Alternatives
- The memory of the mod for each value that Claude Code owns, with `$.ui.invalidate` for the draw, and state values only for what the person set (the first draft of R16). Not taken. It needs the least code, and `/clear` cannot make it wrong; it gives no automatic draw and no one model for each value.
- A mod that owns the effort level and rewrites each model request (option E of RES-307). Not taken: the pill then shows what the mod asked for.

## Consequences
The facts of RES-307 and RES-308 that the design of R16 must handle:

- A `$.state.set` is refused while a render hook draws. A value that the mod learns in a draw, such as the effort level from the draw of the `Welcome` site and the collapse of the band, needs a write after the draw (6 to 10 ms through `$.clock` in the probe).
- `/clear` removes each state value, and the session keeps its directory, model, effort level and fast mode. No `session.start` follows; `session.load` is the event. The mod must write each atom again there.
- Each plugin can read each state value. The account facts hold the login fact and the credits figures.
- A state value holds JSON only. A read that runs, a timer and the name list stay in the memory of the mod.
- Each read of a state value is a call to Claude Code: 0.13 to 9.8 ms for one in a draw, and 25.2 ms for the slowest of 1080 keys with one read and one write. No key passed the 50 ms bound of the `ui.key` hook.
- The store is one file of the plugin for each project and each worktree. A value for one project needs a key that names the project.
- Which values the store holds is not decided here. R16 proposes the list, and Peter approves it with the spec part.
