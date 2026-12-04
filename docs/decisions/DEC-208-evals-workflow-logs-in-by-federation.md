---
id: DEC-208
status: accepted # proposed | accepted | superseded by DEC-NNN
kind: decision # architecture exactly when all three adr-test answers are true
adr-test:
  hard-to-reverse: false
  surprising: false
  real-trade-off: true
from: SPEC-010#72 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
evidence: [] # the RES files this decision rests on
decided: 2026-12-03 by Peter
---
# DEC-208: The evaluation workflow logs in by workload identity federation

The evaluation workflow `.github/workflows/evals.yml` gave Claude Code the repository secret `ANTHROPIC_API_KEY`. On 2026-12-03 a run of the workflow for SPEC-010 row 72 ended at once: the API refused the key ("Invalid API key"). The repository already has the four Actions variables of workload identity federation, set on 2026-10-30: `ANTHROPIC_FEDERATION_RULE_ID`, `ANTHROPIC_ORGANIZATION_ID`, `ANTHROPIC_SERVICE_ACCOUNT_ID` and `ANTHROPIC_WORKSPACE_ID`. Peter decided in the question dialog on 2026-12-03 ("Federation"): the workflow logs in by federation with these four variables, and it does not read the API key.

The official docs, read on 2026-12-03, name exactly these four variables and say that the Claude Code program reads them itself. The job needs the permission `id-token: write`, one step that writes the OIDC token of GitHub for the audience `https://api.anthropic.com` into the file that `ANTHROPIC_IDENTITY_TOKEN_FILE` names, and no `ANTHROPIC_API_KEY` in its environment, because a key wins over federation. Sources: `https://platform.claude.com/docs/en/manage-claude/wif-providers/github-actions`, `https://platform.claude.com/docs/en/manage-claude/wif-reference` and `https://code.claude.com/docs/en/authentication`.

## Considered Options
- The organization secret `CLAUDE_SETUP_TOKEN` as `CLAUDE_CODE_OAUTH_TOKEN`. Rejected: it bills the subscription plan of the person who made it, it ends after one year, and the docs advise against it for a shared repository.
- A new API key in the repository secret. Rejected: a fixed key can be revoked or expire again, as this one did.

## Consequences
- The runs bill the API usage of the organization and the workspace of the service account.
- The access lasts 1 hour by default. A run of the whole suite that takes longer needs one more fetch of the token; the docs show no pattern for it.
- The federation rule on the side of Anthropic decides which branch or event can log in. A run on a temporary branch shows if the rule permits it.
- The repository secret `ANTHROPIC_API_KEY` is not read any more. Peter can delete it.
- Changed by DEC-210 on 2026-12-03: the evaluation workflow on GitHub is deleted, the whole file. The change of this record was built on the branch `build/T72` and is not merged.
