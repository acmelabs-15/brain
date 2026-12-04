---
id: DEC-170
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#76 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-284, RES-285, RES-287, RES-291] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-170: One test with the login runs before the spec, and the spec and the plan time each other test

Some tests of the research did not run, because each one needs Peter's approval, his login, another person, or Peter at the keyboard. Peter decided on 2026-12-01 that a test runs now when the agent thinks that it must run now, and that the spec and the build plan decide when each other test runs. His words: "If you think a test should be run now, we should run it now, otherwise I think the spec and possibly the build phases should decide when the rest of them run."

The agent named one test that must run before the spec, and Peter saw its cost in the question: one session and one request to the usage address with his login. It reads the entries of `limits` in the usage answer (RES-284, follow-up 1). Only this test changes a rule of the spec: it shows if the mod can match the model of the session to its weekly limit by a model id. It is IDEA-022#77.

| Test | Source | When |
|---|---|---|
| The entries of `limits` in the usage answer | RES-284 | Before the spec (IDEA-022#77). |
| The end time of the login token, for one day | RES-284 | The spec and the plan decide. |
| A session past a token renewal | RES-284 | The spec and the plan decide. |
| The handle with a custom base URL | RES-284 | The spec and the plan decide. |
| A person with a Team or Enterprise seat; a valid Console API key | RES-284 | The spec and the plan decide. |
| The session-end message with a real model | DEC-144 | The spec and the plan decide. |
| An open permission dialog | RES-285 | The spec and the plan decide. |
| Apple Terminal | RES-287 | The first task of that part (DEC-160). Peter starts it. |
| The Ghostty font name, the look of the icons | RES-291 | The spec and the plan decide. Peter starts them. |

## Considered Options
- No test before the spec. Not chosen: the spec then states the rule for the weekly limit of the model as not proven.
- The four tests with the login before the spec. Not chosen: two of them need about one day, and their results check behavior that the spec can state now.

## Consequences
- Peter's approval covers the one test of IDEA-022#77 and no other use of his login. Each later test with his login, with a real model or in fast mode needs his approval at its time (the standing rules of IDEA-022).
- The spec names, for each rule that a test must prove, the test and what the mod does when the test fails.
