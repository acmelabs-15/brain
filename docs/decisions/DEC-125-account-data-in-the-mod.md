---
id: DEC-125
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: architecture # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: true
  surprising: true
  real-trade-off: true
from: IDEA-022#08 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [RES-268, RES-271, RES-275] # the RES files this decision rests on
decided: 2026-12-01 by Peter
---
# DEC-125: The mod gets the account data itself, on for each person

## Context
Three parts of the statusline need data that Claude Code gives no mod: the ring for the weekly limit of the model (Fable, for Peter), the usage pills in a session in fast mode, and the amounts of the credits pill (RES-268, RES-271). On Peter's machine a job outside the plugin reads the Claude Code login token from the keychain and asks two Anthropic addresses that are not documented: the usage address and the credits address.

Peter did not want a person to do custom work for this data, and asked if the job can be a part of the plugin. A test that he allowed showed that a mod can ask the two addresses through `$.session.authorize()`: Claude Code adds the login, the mod never holds the token, and each address answered with status 200 (RES-275).

## Decision
Peter decided on 2026-12-01, in two answers:

- The account job is a part of the plugin. A person does no setup for it, and the mod reads no optional data file.
- The mod asks the two addresses itself, through `$.session.authorize()`, for each person with a login. It is on with no step by the person. An option can turn it off.

The mod does not read the keychain or the credentials file, and it does not send the client name of Claude Code.

## Reasons
- No custom work for a person: no job script, no scheduled job, no data file.
- No token in plugin code. Anthropic's legal page says that developers "may not collect, store, or intermediate Claude.ai credentials or session tokens"; with the handle, the plugin does none of the three (RES-268, RES-275).
- Each person gets the full pills, as Peter has them today.

## Alternatives
- An option that is off until the person turns it on. This was the agent's recommendation: a public plugin then uses a person's login for undocumented addresses only after that person said yes. Peter chose on for each person.
- The job stays on Peter's machine and the mod reads an optional data file. Rejected by Peter: "An optional data file sounds like a lot of customization or custom work for a user that I don't want them to have to do".
- The plugin ships the job script, which reads the keychain. Not chosen: it puts token code in the plugin, and it works on macOS only.
- No account data. Not chosen: Peter also loses pills that he has today.

## Consequences
- The plugin calls two addresses that are not documented. They can change or refuse with no notice; the mod must then show the pills without this data.
- The usage address refuses requests after a small number for each login, and Claude Code's own `/usage` then fails for that person for a while (RES-268). The mod is on for each person, so the spec must set a low request rate and a wait after a refusal. Peter's job asks once in 30 minutes and waits an hour after a refusal.
- Anthropic's terms do not name this use. If Anthropic objects, each install is affected at once, because the data is on by default. The option to turn it off, and what the README says about these requests, are a part of the spec.
- `claude plugin validate` lists `$.session.authorize` and `$.http.fetch` among the calls of the Brain mod, so a person who reviews the plugin sees them (RES-275).
- Open for the spec: where the mod gets the organization id for the credits address; what it does with no handle (an API key, a gateway, a Team or Enterprise login) and under `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`; which entry of the answer is the weekly limit of the model.
- Peter's own job and its data file are no longer necessary when the mod replaces the script (IDEA-022#13).
