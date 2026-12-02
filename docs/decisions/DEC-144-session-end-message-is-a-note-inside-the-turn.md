---
id: DEC-144
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#55 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-283] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-144: The session-end message is a note inside the turn, one time for each full context

## Context
The mod tells the main agent to prepare the end of the session when the context pill gets to critical (DEC-143). A mod has two ways to do that with no act of the person: a note that the agent reads with its next request (`$.session.append`), and a prompt that starts a turn (`$.prompt.submit`). The mod can see the context use inside a turn, in a `turn.step` hook, and after a turn, in a `session.measure` hook (RES-283).

## Decision
Peter decided on 2026-12-01, in two answers.

1. The message is a note, and the mod sends it inside the turn in which the context gets to critical. The agent reads the note with its next request of that turn. When that turn makes no more request, the note goes with the next prompt of the person.
2. The mod sends one note for each time the context gets to critical. After `/clear` or a compaction, it sends the note again when critical comes again.

## Reasons
- Peter's text for the message says: "do inform the user immediately that you're preparing to end the session and why". A note inside the turn reaches the agent during the work that got to the level.
- A note costs no extra model request, and no turn starts that the person did not start. A prompt costs one request with the full context, which is 400,000 tokens or more at that moment (RES-283).
- After `/clear` or a compaction the note is gone from the context, so the agent needs it again when the context gets full again.

## Considered Options
- A prompt after the turn that got to the level. The agent starts at once and the person sees the full text. Rejected: one extra request with the full context, and a turn that the person did not start.
- A note that always waits for the next prompt of the person. Rejected: the agent does not tell the person at once.
- One note for each conversation, until `/clear`. Rejected: after a compaction the agent does not know the instruction any more.

## Consequences
- The agent reads the text behind the line `Note from the brain plugin, not from the user:`. Nothing shows on the screen (RES-283).
- No test showed that a real model follows a note as well as a prompt. A test with a model response is planned for the first build checkpoint; it needs Peter's approval then. If a model does not follow the note, a new record changes this decision.
- The mod keeps its flag in `$.state` with `lasts: "transcript"`, which stays through a resume and a reload of the mod and is lost at `/clear`. The mod removes the flag when it hears a compaction (`session.compact`) (RES-283).
- A note that waits can be sent after a compaction, when its text is out of date; the type file names no call that removes a note that waits (RES-283). The spec says what the mod does in that case.
- `wait`, `lasts` and named rows need Claude Code 2.1.333, the version that also has the `StatusLine` site (RES-283). IDEA-022#43 sets the minimum version.
- Changed by DEC-177 on 2026-12-02: the note also names the critical limit of the context pill and why it matters, after the model test of RES-298.
