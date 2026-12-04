---
id: DEC-156
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: true
  real-trade-off: true
from: IDEA-022#48 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-268, RES-275, RES-284] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-156: The mod asks the usage address each 30 minutes and the credits address each 5 minutes

## Context
The mod gets the account data from two addresses that are not documented: the usage address and the credits address (DEC-125). The usage address refuses requests (status 429) after a small number that Anthropic does not publish, and Claude Code's own `/usage` can then fail for that person (RES-268). Peter's job asks the usage address one time each 30 minutes and the credits address at most one time each minute, and it waits 1 hour after a refusal.

Peter's first rule was 5 requests, spread evenly over the life of one login token. One token lasts about 8 hours, so that rule gives one request each 96 minutes (RES-284, part 5). He saw that number with the evidence for and against, and replaced the rule.

## Decision
Peter decided on 2026-12-01, in four answers.

| Point | Rule |
|---|---|
| Usage address | One request each 30 minutes. |
| Credits address | One request each 5 minutes. |
| Sessions | All sessions of one config folder share one saved answer and one time of the last request for each address, in a file in the data folder of the Brain plugin. |
| After a refusal (status 429) | The mod waits 1 hour, always. Each address has its own wait. |

## Reasons
- 30 minutes is the rate of Peter's job: about 16 requests in 8 hours, with no refusal note in its output file on 2026-12-01 (RES-284). The limit of about 5 requests for one token is the report of one user (RES-268).
- Each refusal report is for the usage address. No record shows a refusal from the credits address, and Peter's job asks it one time each minute (`~/.claude/statusline-credits.mjs`).
- The credits pill is only as fresh as the credits address: between two usage answers, the amount used this month follows the fall of the credits.
- Without a shared time, each open session has its own clock and the rates do not hold. A mod has no memory that two sessions share: `$.state` lasts for the session or the transcript only. `$.fs.write` with `ifVersion` is atomic between sessions that share a config folder, and `CLAUDE_PLUGIN_DATA` is a folder that Claude Code keeps across updates (type file of 2.1.334).

## Considered Options
- The usage address each 96 minutes, 5 requests in 8 hours. This was Peter's first rule and the agent's recommendation: it is safe in each reading of the evidence. Not chosen: the data is then up to 96 minutes old.
- The usage address each 60 minutes. Not chosen.
- The credits address each minute, as the job. Not chosen: 5 minutes sends a fifth of the requests for each person, at a small cost.
- The credits address each 30 minutes, on the clock of the usage address. Not chosen: in fast mode the amounts can then be many dollars old.
- Each session with its own clock and no file. Rejected: with 4 open sessions the usage address gets 8 requests in one hour.
- A wait that grows after each refusal: 1, 2, 4 and 8 hours. This was the agent's recommendation. Not chosen by Peter.
- A wait of 8 hours, one token life. Not chosen.

## Consequences
- The rates are constants of the mod and no options (DEC-137).
- The risk that Peter accepted: the 30 minutes are proven only on his login. Claude Code's own `/usage` and each other tool with the same login count against the same limit, and the mod cannot see them (RES-284). A person can get a refusal that Peter does not get.
- In a refusal that stays until the next login token, the mod asks one time each hour. Users report that a wait does not always end a refusal, and that a new token does (RES-268). A mod cannot see a new token (RES-284).
- The file holds figures of the account and no token (DEC-125). The spec sets its name, its fields, and what the mod does when the file is absent, part written or not readable.
- The time of the last request and the end of a wait are in the same file, so that they stay over a restart and hold for each session.
- While Peter's job still runs beside the mod, the two add their requests: 4 in one hour to the usage address. The job stops when the mod replaces the script (DEC-128).
- What each pill shows with old data or with no account data is IDEA-022#50.
- Changed by DEC-196 on 2026-12-02: the shared answer and the times of the two addresses are a store value of the plugin, not a file in its data folder. The versioned write of the store is the guard between sessions, and the rates do not change (SPEC-010 R6.5 and R16.6).
