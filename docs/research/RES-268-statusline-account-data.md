---
id: RES-268
status: resolved # in-progress | resolved
outcome: answered
kind: research
from: IDEA-022#05
date: 2026-12-01
---
# RES-268: Account data for the statusline: what a mod gets, and the terms for the login token

## Question
For the account data of the statusline: what can a mod get about usage credits and the weekly limit of each model without the Claude Code login token? What do Anthropic's terms and docs say about a plugin that reads the Claude Code login token and calls Anthropic addresses that are not documented?

Needed by IDEA-022#08 (where the account job lives) and IDEA-022#09 (what the first version holds).

## Answer
Sufficient answer, five parts: (1) what Claude Code gives with no token, (2) what a mod can reach, (3) the terms, (4) the known risks, (5) contrary evidence and what stays unknown. All five parts have an answer below. This record gives facts about the terms. It is not legal advice.

Versions: the type file is from Claude Code 2.1.330. The installed Claude Code is 2.1.333, and no type file from 2.1.333 is on this machine. The public type file on GitHub (last commit 2026-12-01) agrees with 2.1.330 on each point below. The docs are the pages of 2026-12-01.

**Short answer.** Without the token, a mod gets the 5-hour limit, the 7-day limit and an estimate of the session cost. No documented source gives the weekly limit of one model, the credit balance, the monthly spend limit of usage credits, or auto reload. Anthropic's published texts say that a third-party developer may not collect, store or intermediate Claude.ai credentials or session tokens. No published text names the two addresses or permits a plugin to call them.

### 1. What Claude Code gives, with no token

The mods API (type file 2.1.330):

| Source | Field | Shape | When absent |
| --- | --- | --- | --- |
| `$.session.usage()` and the event `session.measure` | `rateLimits` | list of `{ kind: string, percentUsed: number, resetsAt?: string }`. Named kinds: `five_hour`, `seven_day`, a gateway's `spend_limit`. `percentUsed` is 0 to 100 with one decimal. `resetsAt` is ISO 8601. | Empty off a subscription, and before the first API response. |
| same | `cost` | `{ usd: number, hasUnknownPrice?: true }`. A local estimate at list price, not the bill. | Absent where the host keeps no cost ledger. The CLI always has one. |
| `session.measure` only | `changed` | list of `context`, `rateLimits`, `cost` | Never empty. |
| `$.session.identity()` | `kind`, `organizationType`, `organizationId`, `email` | strings. `organizationType` is the plan name of an organization (`claude_team`, ...). | The three account fields exist only under a managed pin (`forceLoginOrgUUID`). The built-in mods `privacy` and `sec-default` refuse the call for a user's mod. |
| an agent's info | `cost` | the agent's part of the session cost | Absent for a teammate in its own pane. |

The JSON for a `statusLine` command (docs):

| Field | Shape | When absent |
| --- | --- | --- |
| `rate_limits.five_hour`, `rate_limits.seven_day` | `{ used_percentage: 0..100, resets_at: epoch seconds }` | `rate_limits` appears only for Pro, Max and Ultra subscribers, or behind a Claude apps gateway. It appears only after the first API response. Each window can be absent alone. Claude Code drops a window after its `resets_at`. |
| `rate_limits.spend_limit` | `{ used_percentage, resets_at, used_usd?, limit_usd?, period? }` | Only behind a Claude apps gateway that sets a spend limit. The dollar fields can be absent. |
| `cost.total_cost_usd` | number, a local estimate | Always present; `$0` after `/clear`. |
| `fast_mode` | boolean | Always present. |

Plain statements:

- The weekly limit of one model: no documented source gives it. The type file names no kind for a model. `kind` is a `string`, so a later build can add one.
- The credit balance: no documented source gives it.
- The monthly spend limit of usage credits: no documented source gives it. `spend_limit` is a limit of a Claude apps gateway. It is not the spend limit of usage credits.
- Auto reload: no documented source gives it.
- The docs send a person to `/usage` and to Settings > Usage on claude.ai for these four items. They are shown in the interface only.
- UNVERIFIED: that `rateLimits` of a mod is also empty in a session in fast mode. The type file says `usage()` gives the figures "as the status line has them". IDEA-022 records that the statusline gets none in fast mode. No session tested the mod.

### 2. What a mod can reach

- `$.http.fetch(url, init)` goes to any http or https host that the machine reaches. The type file and the docs name no list of hosts and no permission prompt. An organization's web-fetch policy can refuse all requests. A mod earlier in the chain can refuse a request. Limits: 30 seconds, 4 MiB, 5 redirects.
- A request can carry Claude Code's own login, and the mod does not see the token. `$.session.authorize()` gives an opaque handle. `$.http.fetch(url, { auth: handle })` makes the engine set the credential header. This works "only for a first-party host" and on https only.
- That request is refused when `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set. The handle is null with no first-party login (a cloud provider, a gateway).
- UNVERIFIED: which hosts are a "first-party host", and if the two addresses answer such a request. No published text says it, and the hard limits of this task forbid a test.
- `$.process.run(argv)` runs a command as the user, with no shell, in the CLI only. `$.fs.read(path)` takes an absolute path as given. The docs say that a mod "runs as the user" and is not in a sandbox. So a mod can run the keychain command or read `~/.claude/.credentials.json`. The type file names no guard for these two calls.
- The one named guard is on `$.tool.call`: "the rules guarding Claude Code's own credentials". `$.settings.read` never reads the OAuth session or `~/.claude.json`.
- `claude plugin validate` lists the calls of a mod (`$.process.run`, `$.fs.read`, `$.http.fetch`). An admin or a user who reviews the Brain mod sees them.

### 3. Terms

Clear, from the published texts:

- Claude Code docs, "Authentication and credential use" (page of 2026-12-01): "OAuth authentication is intended exclusively for purchasers of Claude Free, Pro, Max, Ultra, Team, and Enterprise subscription plans and is designed to support ordinary use of Claude Code and other native Anthropic applications."
- Same section: "Anthropic does not permit third-party developers to offer Claude.ai login into their own applications, or to route requests through Free, Pro, Max, or Ultra plan credentials on behalf of their users. Moreover, developers may not collect, store, or intermediate Claude.ai credentials or session tokens — sign-in to a Claude account must complete through Anthropic's own flow."
- Same section: "Anthropic reserves the right to take measures to enforce these restrictions and may do so without prior notice."
- Consumer Terms, section 3 (effective 2025-10-08). A user may not: "Except when you are accessing our Services via an Anthropic API Key or where we otherwise explicitly permit it, to access the Services through automated or non-human means, whether through a bot, script, or otherwise."
- Consumer Terms, section 2: "You may not share your Account login information, Anthropic API key, or Account credentials with anyone else."
- Usage Policy, "Do Not Abuse Our Platform" (effective 2026-11-12): "Resell, proxy, or otherwise provide access to Claude through unauthorized means, including services that route requests through consumer subscriptions or misrepresent the product or client being used". This covers a request that sends the client name of Claude Code.
- Usage Policy, same section: "Intentionally bypass or interfere with capabilities, restrictions, or guardrails established within our products, including by circumvention of the account sign-up or log-in process ... without prior authorization from Anthropic".

The plugin directory. These rules apply only to a plugin in Anthropic's directory. Brain ships from its own marketplace.

- Pre-submission checklist: "Don't read a credential that is already set in the user's environment, such as $GITHUB_TOKEN, and send it to a server, even in a README example." The result is "Held for a reviewer", with the title "Uses a credential from the user's machine".
- Software Directory Policy 3.F (2026-10-27): "Developers must verify that they own or control any API endpoint, domain, or user interface their Software connects to". A plugin may also connect to an approved connector.
- The security scan rejects a plugin that "Sends data to an undisclosed destination". The checklist says: "A complete README doesn't make a behavior allowed."
- The checklist and the policy do not name a hooks module or a mod apart from other plugin code.

Not stated in any text that was read:

- No text names `/api/oauth/usage` or `/api/oauth/organizations/<org>/prepaid/credits`. No text uses the words "undocumented endpoint".
- No text says if a mod that reads the token on the user's own machine, and sends it only to Anthropic, does "collect, store, or intermediate" it.
- No text says that `$.session.authorize()` permits a call to any given address. The type file documents the call for all mods, and it is marked "EARLY ACCESS".
- No text gives rules for a mod in a third-party marketplace, apart from the general terms.

Texts not found: an API reference for the two addresses; a published request limit for them; a statement of Anthropic staff in the three GitHub issues. The Commercial Terms (effective 2025-06-17) were searched for words only; D.4 forbids to "reverse engineer or duplicate the Services". The Admin API pages on platform.claude.com (Usage and Cost, Rate Limits) were not read; they are for Console organizations.

### 4. Known risks from public reports

- `/api/oauth/usage` refuses with HTTP 429 after a small number of requests, with `retry-after: 0` or no such header. Issue 30930 is open. Issue 31637 is closed as not planned, by a bot, for no activity. All data in the issues is from users.
- One user reports that the limit counts for each access token, about 5 requests. Peter's job saw a refusal after about 30 requests in 25 minutes.
- A second user reports that a new token from the refresh token ends the refusal. A third user reports that this broke Claude Code's own renewal and forced a new login.
- A user reports that the header `User-Agent: claude-code/<version>` gets a larger limit. That request misrepresents the client; see the Usage Policy sentence above.
- Effect on `/usage`: issue 32503 is open, "`/usage` command fails with rate_limit_error". The official docs confirm it: "When the request for your plan limits fails, most often because the usage endpoint is rate limited, `/usage` shows the last usage bars it loaded". The docs also name the message `rate limited until 3:14am`.
- UNVERIFIED: that a mod's request through `$.session.authorize()` counts against the same limit as the job and `/usage`. It uses the same token, so the same limit is probable.
- No public report was found about a request limit of `.../prepaid/credits`. IDEA-022 records that it answered each minute.

### 5. Contrary evidence and what stays unknown

- Contrary to "the token is necessary": `$.session.authorize()` is a documented way to send Claude Code's login with no token in the mod. It is not tested against the two addresses.
- Contrary to "the terms forbid it": a mod runs inside the unmodified Claude Code, and the legal page permits "ordinary use of Claude Code". Anthropic's own `telemetry` mod uses `$.session.authorize()`. No text says that a usage query by a mod is outside "ordinary use".
- For the terms: Anthropic's answer to the need was a field, not the address. Claude Code 2.1.80 added `rate_limits` to the statusline JSON (a user's quote of the release notes). The mods docs say `usage()` "returns context window use and plan limits".
- Unknown: the request limit, as a number. Unknown: if Anthropic will add the weekly limit of a model or the credits to `rateLimits`. Unknown: how Anthropic enforces the credential rules against a plugin.

What the evidence supports for the two decisions:

| Place of the account job | Token in plugin code | Texts that bear on it |
| --- | --- | --- |
| In the plugin, reads the keychain | yes | The "collect, store, or intermediate" sentence; the checklist item on a credential from the user's machine; `/usage` risk for each user. |
| In the plugin, through `$.session.authorize()` | no | No token is read. The addresses stay undocumented and the `/usage` risk stays. Not tested. |
| On Peter's machine, outside the plugin | no (not in the plugin) | Peter allowed it for his machine. The plugin holds no token code and calls no undocumented address. |
| No account job | no | The first version shows only what `$.session.usage()` gives: the 5-hour limit, the 7-day limit, the cost estimate. |

## Findings
- Capability check: the skill source-driven-development was loaded from its SKILL.md; the Skill tool answered "Unknown skill: brain:source-driven-development". Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:1, checked 2026-12-01.
- Capability check: file reads answered; web fetch with curl answered HTTP 200 for each page below; `gh` answered for the public issues; `brain sdd-cache` does not exist in Brain 0.13.0 ("unknown command: sdd-cache"), so no cache validator is recorded. Source: the commands of this run, checked 2026-12-01.
- The type file names its version in line 1: "Written by Claude Code 2.1.330", and says "EARLY ACCESS: this surface may change between releases without notice". Below, `index.d.ts` means this file. Source: /Users/peterkloss/Dev/ACMElabs/brain-views-proto/prototypes/views-board-mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- The installed Claude Code is 2.1.333 (`claude --version`), and the only type file on this machine is from 2.1.330. Source: the commands of this run, checked 2026-12-01.
- `SessionUsage` is `{ startedAt, context, rateLimits: SessionRateLimit[], cost?: SessionCost }`; "`rateLimits` is empty off a subscription, `cost` absent where the host keeps no ledger". Source: index.d.ts:15616-15650, checked 2026-12-01.
- `SessionRateLimit` is `{ kind: string, percentUsed: number, resetsAt?: string }`; the named kinds are `five_hour`, `seven_day` and a Claude gateway's `spend_limit`. Source: index.d.ts:15171-15190, checked 2026-12-01.
- `SessionMeasureInput` holds `context`, `rateLimits`, `cost?` and `changed`; `rateLimits` changes when "a window moved a whole point, appeared or left, or the account's limit status changed". Source: index.d.ts:14917-14950, checked 2026-12-01.
- `SessionCost` is `{ usd, hasUnknownPrice? }`, "A client-side estimate ... not authoritative billing data"; "On a subscription, usage inside the plan is not billed in dollars, so there the figure is no charge at all". Source: index.d.ts:14633-14658, checked 2026-12-01.
- `$.session.usage()` returns "the rate-limit windows and the cost as the status line has them". Source: index.d.ts:3396-3418, checked 2026-12-01.
- `SessionIdentity` gives `kind`, and `organizationId`, `organizationType`, `email` only under a managed `forceLoginOrgUUID`; `privacy` and `sec-default` answer a user-tier caller `{ deny }`. Source: index.d.ts:3521-3533 and index.d.ts:14760-14815, checked 2026-12-01.
- The type file has no word for credits, extra usage, overage, auto reload, or a limit of one model in any usage type. Source: a search of index.d.ts for `credit`, `extra`, `overage`, `weekly`, `opus`, `sonnet`, checked 2026-12-01.
- `$.session.authorize()`: "Holds the session's Anthropic credential on the host and answers an opaque handle and its kind; the secret never reaches the plugin. The handle is spent through `$.http.fetch(url, { auth: handle })`, which sets the credential header, only for a first-party host. Null with no first-party credential (a 3P provider, a gateway, no login)". Source: index.d.ts:3509-3519, checked 2026-12-01.
- `HttpInit.auth`: "It rides https only. While `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is set, a request that carries it is refused, whichever plugin asks". Source: index.d.ts:6883-6890, checked 2026-12-01.
- `$.http.fetch` goes "http or https, to whatever the host reaches, unless the organization's web-fetch policy refuses it". Source: index.d.ts:4241-4251, checked 2026-12-01.
- `$.process` is "Commands on the host, run as the user the session runs as. CLI only."; `run` takes an argument vector with no shell. Source: index.d.ts:4286-4307, checked 2026-12-01.
- `$.fs`: "An absolute path is used as given; where one may go is an `fs.*` hook's to say". Source: index.d.ts:3970-3977, checked 2026-12-01.
- `$.settings`: "The OAuth session and the global config (~/.claude.json) are not settings and are never read". Source: index.d.ts:4364-4370, checked 2026-12-01.
- `$.tool.call` can be denied by "the rules guarding Claude Code's own credentials on a call a machine serves"; the type file has no such sentence for `$.fs` or `$.process`. Source: index.d.ts:3680, checked 2026-12-01.
- The public type file has the same `authorize`, `auth` and `SessionRateLimit` text, and adds that a saved claude.ai sign-in "is read at each request: the handle follows a refresh this process has seen (it starts none)". Source: https://github.com/anthropics/claude-code/blob/main/mods/types/claude-code.d.ts (lines 3995-4012, 7862-7868, 17622-17640; commit b21b755e of 2026-12-01), checked 2026-12-01.
- Anthropic's built-in `telemetry` mod sends its rows "with the session's own credential (`$.session.authorize()`, resolved for each batch)". Source: https://github.com/anthropics/claude-code/blob/main/mods/telemetry/README.md, checked 2026-12-01.
- The mod Flightdeck 0.6.1 reads usage limits only through `$.session.usage()` and the event `session.measure`; it has no `authorize`, no `http.fetch` and no keychain call. Source: /Users/peterkloss/.claude/plugins/cache/claude-flightdeck/flightdeck/0.6.1/hooks/register.tsx:239 and :435, checked 2026-12-01.
- The statusline JSON has `rate_limits.five_hour`, `rate_limits.seven_day` (`used_percentage`, `resets_at`), `rate_limits.spend_limit` (plus `used_usd`, `limit_usd`, `period`), `cost.total_cost_usd` and `fast_mode`; it has no field for credits or for a limit of one model. Source: https://code.claude.com/docs/en/statusline#available-data (last-modified 2026-12-01), checked 2026-12-01.
- "`rate_limits`: appears only for claude.ai Pro, Max, and Ultra subscribers, or behind a Claude apps gateway that sets a spend limit for you. Even then, it appears only after the first API response in the session. Each window ... may be independently absent, and Claude Code drops a window once its `resets_at` time passes". Source: https://code.claude.com/docs/en/statusline#available-data, checked 2026-12-01.
- `rate_limits.spend_limit` is the spend limit behind a Claude apps gateway; "The gateway computes `used_usd` from token counts, so it's an estimate and not a billed amount". Source: https://code.claude.com/docs/en/statusline#spend-limit-fields, checked 2026-12-01.
- The mods docs say `$.session` `usage()` "returns context window use and plan limits". Source: https://code.claude.com/docs/en/plugins/mods/api#reach-files-processes-and-the-network (last-modified 2026-12-01), checked 2026-12-01.
- "Apart from what the guard blocks, a user's mod acts as that user. The mod keeps that user's permissions: it can still read and write files, start processes, and make network requests." and "None of these controls sandboxes a mod". Source: https://code.claude.com/docs/en/plugins/mods/admin#know-what-happens-by-default (last-modified 2026-12-01), checked 2026-12-01.
- `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` "stops only the mods built into Claude Code, plus any `$.http.fetch` request that carries the session's Anthropic credentials". Source: https://code.claude.com/docs/en/plugins/mods/admin#know-which-controls-still-apply, checked 2026-12-01.
- `claude plugin validate` prints a `calls:` line with the mods API methods of a mod, such as `$.fs.read`, `$.process.run` and `$.http.fetch`. Source: https://code.claude.com/docs/en/plugins/mods/admin#review-what-a-mod-can-do, checked 2026-12-01.
- `$.http.fetch` limits: 30 seconds for one call, 4 MiB for a body, 5 redirects; after a redirect to another origin it drops `Authorization`. Source: https://code.claude.com/docs/en/plugins/mods/reference#limits and https://code.claude.com/docs/en/plugins/mods/api#reach-files-processes-and-the-network, checked 2026-12-01.
- The legal page has the three sentences quoted in Answer part 3 (OAuth "intended exclusively"; "may not collect, store, or intermediate Claude.ai credentials or session tokens"; enforcement "without prior notice"). Source: https://code.claude.com/docs/en/legal-and-compliance#authentication-and-credential-use (last-modified 2026-12-01), checked 2026-12-01.
- The legal page puts Free, Pro, Max and Ultra users under the Consumer Terms, and Team, Enterprise and API users under the Commercial Terms. Source: https://code.claude.com/docs/en/legal-and-compliance#license, checked 2026-12-01.
- The Consumer Terms are effective 2025-10-08 and hold the two sentences quoted in Answer part 3 (automated access; account credentials). Source: https://www.anthropic.com/legal/consumer-terms (sections 2 and 3), checked 2026-12-01.
- The Consumer Terms permit Anthropic to "suspend or terminate your access to the Services (including any Subscriptions) at any time without notice to you if we believe that you have breached these Terms". Source: https://www.anthropic.com/legal/consumer-terms (section 12), checked 2026-12-01.
- The Usage Policy is effective 2026-11-12 and holds the two sentences quoted in Answer part 3 under "Do Not Abuse Our Platform". Source: https://www.anthropic.com/legal/aup, checked 2026-12-01.
- The Software Directory Policy is dated 2026-10-27; 3.F is quoted in Answer part 3; 1.E says "Software must only collect data from the user's context that is necessary to perform their function". Source: https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy, checked 2026-12-01.
- The pre-submission checklist holds the credential rule and the security scan rule quoted in Answer part 3. Source: https://claude.com/docs/plugins/pre-submission-checklist (last-modified 2026-12-01), checked 2026-12-01.
- "Anthropic does not control what MCP servers, files, or other software are included in plugins and cannot verify that they will work as intended". Source: https://code.claude.com/docs/en/plugins/security, checked 2026-12-01.
- Claude Code keeps the login in the macOS Keychain, or in `~/.claude/.credentials.json` with mode 0600 on Linux and as the macOS fallback. Source: https://code.claude.com/docs/en/authentication (credential management), checked 2026-12-01.
- No page of code.claude.com that was fetched, and no entry of the platform.claude.com docs index, has the text `oauth/usage` or `prepaid/credits`. Source: a search of the fetched pages and of https://platform.claude.com/llms.txt, checked 2026-12-01.
- `/usage` shows a usage-credits row (the spend of the month against the monthly spend limit); `/usage-credits` opens Settings > Usage, where a person can "check your credit balance, this month's spend, and your monthly spend limit". Source: https://code.claude.com/docs/en/costs#check-your-usage-credits-spend and https://code.claude.com/docs/en/costs#add-usage-credits-to-your-subscription, checked 2026-12-01.
- "When the request for your plan limits fails, most often because the usage endpoint is rate limited, `/usage` shows the last usage bars it loaded on this machine within the past 60 minutes". Source: https://code.claude.com/docs/en/costs#when-the-usage-request-fails, checked 2026-12-01.
- A limit for one model exists: the docs name the messages "You've hit your Opus limit" and "You've hit your Sonnet limit", and the help center says "Max and Ultra plans also have a separate weekly limit for Fable". Source: https://code.claude.com/docs/en/costs and https://support.claude.com/en/articles/12429409-extra-usage-for-paid-claude-plans (updated 2026-11-10), checked 2026-12-01.
- Fast mode on a subscription "is available via usage credits only and not included in the subscription rate limits". Source: https://code.claude.com/docs/en/fast-mode, checked 2026-12-01.
- Issue 30930 (open, created 2026-03-05, labels bug, area:api, area:statusline) reports HTTP 429 with `retry-after: 0` from `/api/oauth/usage` on a Max plan. Source: https://github.com/anthropics/claude-code/issues/30930, checked 2026-12-01.
- A user reports in issue 30930 that the limit is "per-access-token, not per-account" with "~5 requests before 429", and that a token from the refresh token ends it. Source: https://github.com/anthropics/claude-code/issues/30930#issuecomment-4010584864, checked 2026-12-01.
- A user reports that this refresh "breaks claude code's own refreshing, and forces me to re-login every few minutes". Source: https://github.com/anthropics/claude-code/issues/31637#issuecomment-4016545619, checked 2026-12-01.
- A user reports that `User-Agent: claude-code/<version>` gets a larger limit; a second user confirms it but still gets 429 at times. Source: https://github.com/anthropics/claude-code/issues/30930#issuecomment-4032624631 and #issuecomment-4034603035, checked 2026-12-01.
- Issue 31637 (created 2026-03-06) is closed as not planned on 2026-06-01 by the bot for no activity, with the labels invalid and stale. Source: https://github.com/anthropics/claude-code/issues/31637, checked 2026-12-01.
- Issue 32503 (open, created 2026-03-09) reports that `/usage` fails with `rate_limit_error`; users report it up to version 2.1.150, and one reports that `/logout` and `/login` ended it. Source: https://github.com/anthropics/claude-code/issues/32503, checked 2026-12-01.
- No comment in the three issues is from a member of the anthropics organization; each author has the association NONE. Source: the GitHub API for the comments of issues 30930, 31637 and 32503, checked 2026-12-01.
- A user quotes the release notes of Claude Code 2.1.80: "Added rate_limits field to statusline scripts"; a second user notes that the field "doesn't include extra usage". Source: https://github.com/anthropics/claude-code/issues/30930#issuecomment-4096489828 and https://github.com/anthropics/claude-code/issues/31637#issuecomment-4188647615, checked 2026-12-01.
- Peter's job reads the token from the keychain item "Claude Code-credentials" or from `~/.claude/.credentials.json`, sends it as `Authorization: Bearer` with `anthropic-beta: oauth-2025-04-20` to `https://api.anthropic.com`, sets no client name, and never renews the token. Source: /Users/peterkloss/.claude/statusline-credits.mjs:56-98, checked 2026-12-01.
- The job's comment records a refusal after "about 30 requests in 25 minutes", and one request in 30 minutes as its rate. Source: /Users/peterkloss/.claude/statusline-credits.mjs:23-32 and :53, checked 2026-12-01.

## Follow-ups
- Does a request through `$.session.authorize()` to `/api/oauth/usage` and to `.../prepaid/credits` get an answer, and does it count against the limit of `/usage`? A test calls an Anthropic address with a login, so Peter must allow it first.
- Is `rateLimits` of `$.session.usage()` empty in a session in fast mode, as `rate_limits` of the statusline JSON is?

## Next action
None.
