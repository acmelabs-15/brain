---
id: DEC-157
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: IDEA-022#50 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-284, RES-271] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-157: With no account data the pills act as the script, and a person with no login gets no credits pill

## Context
The mod gets the account data from two addresses (DEC-125, DEC-156). It has none when a person has no login (an API key, Amazon Bedrock, a gateway), when the account data option is off, when the machine has no network at the first start, and when an address refuses or changes and the saved answer gets too old. A safe rule to detect "no login" is no handle or a handle of the kind `api-key`; a rejected call and a status that is not 200 give no new answer (RES-284, part 3). Peter's first reply was that Claude Code forces a login; he then saw these cases and decided.

## Decision
Peter decided on 2026-12-01, in two answers.

1. With no account data, each pill acts as in the script of today:

| Pill | What it shows |
|---|---|
| Model pill | The ring shows the 7-day limit that Claude Code gives. When Claude Code gives no limit (a session in fast mode, an API key), the robot icon shows. |
| Usage pills `5h` and `7d` | The data of Claude Code. A session in fast mode has none, so no usage pill shows. |
| Credits pill | The icon and the word `credits`, with no bar and no amounts, when the config file of Claude Code does not say that credits are off. |

2. One change from the script: a person with no login gets no credits pill.
3. No pill shows a mark for missing data or for old data. A pill only loses the parts that need the data.
4. Saved credits amounts show for 2 hours. Saved usage figures (the usage pills in fast mode and the ring for the weekly limit of the model) show for 9 hours. After that time the pills act as with no account data.

## Reasons
- The look of today stays for Peter in each case.
- The script shows the credits pill to a person with no login, because it cannot see the login. The mod can see it from the handle.
- The script drops credits amounts after 1 hour. The wait after a refusal is 1 hour (DEC-156), so with that limit the amounts go off after each refusal, just when the mod asks again. 2 hours keeps them through one refusal and the next try.
- 9 hours is the limit of the script: a refusal can stay until the next login token, about 8 hours, and a weekly limit moves slowly.

## Considered Options
- Exactly as the script, with the credits pill for a person with no login. Rejected: the pill tells that person nothing.
- No credits pill without amounts. Rejected: with old data or the option off, the sign that credits are on is lost.
- The age limits of the script, 1 hour and 9 hours. Rejected for the reason above.
- No age limit. Rejected: after a long refusal a pill shows old figures as if they are current.

## Consequences
- Reading 8 of DEC-141 holds: the icon `progress` of the model pill shows the ring when limit data exists, and the robot icon when it does not.
- A handle of the kind `bearer` does not prove a subscription login: a token in a variable gives the same kind (RES-284). Such a person counts as a person with a login, and the answers of the two addresses decide what shows.
- The mod reads the key `cachedExtraUsageDisabledReason` of the config file of Claude Code, as the script does. The docs do not describe that key, so the spec says what shows when it is absent.
- An amount can be 2 hours old, and a usage figure 9 hours old, with no mark.
- The age limits are constants of the mod and no options (DEC-137).
