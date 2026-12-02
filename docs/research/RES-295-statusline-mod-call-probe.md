---
id: RES-295
status: resolved # in-progress | resolved
outcome: answered
kind: task
from: SPEC-010#03 # a row (IDEA-NNN#NN, SPEC-NNN#NN), an idea or spec (IDEA-NNN, SPEC-NNN), or user
date: 2026-12-01
---
# RES-295: Do the mods API calls of the statusline work on Claude Code 2.1.334

## Question
SPEC-010 R14 rows 2 to 4 left tests for Phase 0. Task 03 proves each mods API call that the spec needs, with a probe in the Brain mod and the screen-test harness:

- The entry file outside `hooks/` loads from a marketplace install (RES-288).
- `$.fs.read` reads `.claude.json` of the config folder (R6.2) and the name list of 285 KB in the plugin (R5.5).
- `$.fs.write` with `ifVersion` writes in `CLAUDE_PLUGIN_DATA`, and the mod can find that folder (R6.5).
- `$.settings.read({ key: "statusLine" })` (R1.2).
- `$.session.info().isScreenReader` (R1.2, DEC-161).
- The source of the Claude Code version (R1.2, DEC-147).
- The module loads on a version before 2.1.333 with the `StatusLine` matcher (RES-288, DEC-147).
- The exact names of the log call and of the clock calls (R1.4).

## Answer
Sufficient answer: for each call, one run on Claude Code 2.1.334 with a result that shows the call worked or failed, and for each failed call its effect on the spec. Each call has such a run.

**Short answer: each call that ran works on Claude Code 2.1.334. No call fails. The fetch form was a type check only.** Three facts differ from the text of the spec and its records. None of them stops a rule of the spec on 2.1.334.

1. The `StatusLine` site exists from 2.1.332, not from 2.1.333. Versions 2.1.330 and 2.1.331 have no site. There, the mod loads with the `StatusLine` matcher, runs `session.start` and draws nothing, with no error on the screen.
2. On 2.1.330 to 2.1.332, `$.fs.write` ignores `ifVersion`. The write always lands and answers nothing. From 2.1.333 the condition works.
3. An import path that ends in `.ts`, as in the example of SPEC-010 "Code Style", makes `bun run validate` fail with `error TS5097`. An import with no extension passes.

### The calls

| Call of the spec | Works on 2.1.334 | Evidence |
|---|---|---|
| Entry `mod/register.ts` outside `hooks/`, from a marketplace install (git source) | Yes | An install through a git source copied the plugin to the cache. The debug log reads `hooks module brain@brain-probe-mkt loaded ... events: session.start,ui.render`, and `$.plugin.root` is the cache folder. |
| `$.fs.read` of `.claude.json` in the config folder | Yes | The path is `CLAUDE_CONFIG_DIR` + `/.claude.json`. The probe read the key names and the fake `oauthAccount.organizationUuid`. |
| `$.fs.read` of `mod/statusline/data/nerd-font-names.txt` | Yes | 285,732 characters, 10,997 lines, a first line with `#`, read in 1 to 19 ms. From the repo and from the cache copy. |
| Path of `CLAUDE_PLUGIN_DATA` | Yes, with `$.process.hookEnv()` | `hookEnv()["CLAUDE_PLUGIN_DATA"]` gave the folder. `$.env.get("CLAUDE_PLUGIN_DATA")` gave `undefined`. |
| `$.fs.write` with `ifVersion` in that folder | Yes | Create at 0: `isSet: true`. Write at the version of `$.fs.stat`: `isSet: true`. Write at the old version: `isSet: false`. Create at 0 again: `isSet: false`. The text after is the second write. |
| `$.settings.read({ key: "statusLine" })` | Yes | With no setting: no value (null or undefined; the probe did not tell them apart). With a command in `settings.json`: `{ type: "command", command: "echo probe-statusline" }`. |
| `$.session.info().isScreenReader` | Yes | `false` in a normal session. `true` with `CLAUDE_AX_SCREEN_READER=1`. |
| The Claude Code version | Yes, with `$.session.version()` | `{ version: "2.1.334", base: "2.1.334", builtAt: "2026-12-01T17:13:32Z" }`. It also works on 2.1.330 to 2.1.333. |
| Load before 2.1.333 with the `StatusLine` matcher | Yes | On 2.1.330 and 2.1.331 the mod loads and runs `session.start`; no site exists, so nothing draws. On 2.1.332 and 2.1.333 the mod draws at the site. |
| Log call | Yes: `$.ui.log(text)` and `$.ui.log(text, { to: "debug" })` | The transcript shows `brain: brain-probe: start done`. The debug log shows `[brain] $.ui.log (to debug): brain-probe: {...}`. |
| Clock calls of R1.4 | Yes: `$.clock.every(1000, fn)` and `$.ui.invalidate("ui.render")` | The count at the site went from `tick=2` to `tick=5` in 3 seconds, in both renderers. |
| `$.http.fetch` with `redirect: "manual"` | Type check only; not run | `tsc -p mod/tsconfig.json` passed with `auth`, `headers`, `timeoutMs: 15_000` and `redirect: "manual"`. No request was sent. |

### How the probe ran
- The probe was `mod/probe.ts` with two hooks in `mod/register.ts`, commit `bc0aeb96`. It ran only when `ANTHROPIC_BASE_URL` started with `http://127.0.0.1`, so no session of the user ran it in these tests. The gate was weak: a local gateway on 127.0.0.1 also passes it. A later probe also checks a variable that only the harness sets. The last commit of task 03 removes it.
- At `session.start` it called each probe in its own `try`, and wrote the results to `brain-probe.json` in the working directory. At the `StatusLine` site it drew `brain-probe-site tick=<n> isFullscreen=<bool>`.
- The screen-test harness of task 02 ran it with a throwaway home and config folder, a dummy key and the local stand-in. Each session had 0 requests to the stand-in and 0 model requests.
- The older versions ran from throwaway folders (`bun add @anthropic-ai/claude-code@2.1.33N`), first on the `PATH` of the harness run only. The global `claude` did not change.
- The marketplace runs used `claude plugin marketplace add` and `claude plugin install` in a throwaway config folder, then one interactive session with no `--plugin-dir`.

### What the facts change in the spec
- R1.2 says that the site "exists only from 2.1.333". It exists from 2.1.332. The rule "with an unknown version it draws" still holds: `$.session.version()` answers on each version from 2.1.330, so the version is known there.
- DEC-147 says that the site "is new in Claude Code 2.1.333". The minimum 2.1.334 does not change.
- R14 row 4 tests "a version before 2.1.333". The version that proves a load with no site is 2.1.331 or older.
- R6.5 needs `ifVersion`. It works from 2.1.333, so the minimum 2.1.334 covers it. The spec does not say if the account data runs on a version below 2.1.334, where the mod draws nothing. There, on 2.1.332 or older, two sessions can write the shared file at one time. See Follow-ups.
- SPEC-010 "Code Style" imports `"./statusline/api.ts"`. That form fails `bun run validate`. The mod imports with no extension, as `mod/register.ts` did in the probe.

### What stays unknown
- The install from the GitHub marketplace itself. The probe used a local git clone as the plugin source (`file://`), which takes the same path: a clone into the cache. `claude plugin marketplace add` refuses a `file://` URL, so the source was a `url` entry in a local marketplace file.
- A Linux run. Each run here was on macOS.
- `isScreenReader` with the `--ax-screen-reader` flag and the `axScreenReader` setting. Only the environment variable was tested.
- Versions before 2.1.330. `$.session.version()` and `$.session.info()` were not tested there.

## Findings
- Capability check: `bun --version` answers `1.4.4`, and the `claude` on the PATH answers `2.1.334 (Claude Code)`. Source: local runs, checked 2026-12-01.
- The probe source: `mod/probe.ts` and `mod/register.ts` at commit `bc0aeb96` of branch `worktree-agent-a6f070a30028532b7`. `claude plugin validate .` on 2.1.334 listed the hooks `session.start, ui.render{component=StatusLine}` and the calls `$.clock.every`, `$.env.get`, `$.fs.read`, `$.fs.stat`, `$.fs.write`, `$.process.hookEnv`, `$.session.info`, `$.session.version`, `$.settings.read`, `$.ui.invalidate`, `$.ui.log` and `$.ui.resolve`. Source: local run of `claude plugin validate . --strict`, checked 2026-12-01.
- On 2.1.334 the probe ran in fullscreen rendering and in the classic renderer. The transcript showed `brain: brain-probe: start done`, and the site showed `tick=2` and 3 seconds later `tick=5`. The harness reported `PASS ... the Brain mod loaded` and `PASS ... no model request (0 other requests to the stand-in)`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/run334.log, out334/probe-fullscreen-first.txt:13, out334/probe-fullscreen-later.txt:13, out334/probe-classic-first.txt:12, out334/probe-classic-later.txt:12, checked 2026-12-01.
- `$.session.version()` answered `{"version":"2.1.334","base":"2.1.334","builtAt":"2026-12-01T17:13:32Z"}`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:4-8, checked 2026-12-01.
- `$.session.info().isScreenReader` was `false` in the harness sessions and `true` in a session with `CLAUDE_AX_SCREEN_READER=1`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:10, outgit/result.json:10, mkt-run.ts:33 (the `screen-reader` mode sets the variable), checked 2026-12-01.
- `$.settings.read({ key: "statusLine" })` answered no value (null or undefined) with no setting, and the object `{"type":"command","command":"echo probe-statusline"}` with that setting in `settings.json` of the config folder. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:14, outgit/result.json:14-17, checked 2026-12-01.
- `$.fs.read` of `<CLAUDE_CONFIG_DIR>/.claude.json` gave the keys of the fake file, and the fake `oauthAccount.organizationUuid` `00000000-0000-4000-8000-000000000003`. With no `oauthAccount` key the probe reported it absent. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/outgit/result.json:19-39, out334/probe-fullscreen.result.json:36, checked 2026-12-01.
- The type file says why the file is read with `$.fs.read` and not with `$.settings.read`: "The OAuth session and the global config (~/.claude.json) are not settings and are never read". Source: .claude-plugin/types/claude-code/index.d.ts:5037 (written by Claude Code 2.1.334), checked 2026-12-01.
- `$.fs.read` of `${$.plugin.root}/mod/statusline/data/nerd-font-names.txt` gave 285,732 characters in 10,997 lines, a first line that starts with `#`, and the line `nf-cod-worktree_small ec7d`, in 1 to 19 ms. The type file limit is 4 MiB. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:38-45, outgit/result.json:41-48; .claude-plugin/types/claude-code/index.d.ts:4532, checked 2026-12-01.
- `$.process.hookEnv()` gave `CLAUDE_PLUGIN_DATA` as `<config>/plugins/data/brain-inline` for `--plugin-dir`, and `<config>/plugins/data/brain-brain-probe-mkt` for the marketplace install. `$.env.get("CLAUDE_PLUGIN_DATA")` gave `undefined`. The type file says: "`CLAUDE_PLUGIN_DATA` is this plugin's data folder, kept across updates: the call makes it". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:46-48, outgit/result.json:49-51; .claude-plugin/types/claude-code/index.d.ts:5023-5024, checked 2026-12-01.
- `$.fs.write` with `ifVersion` in that folder on 2.1.334: `{ ifVersion: 0 }` on an absent file gave `isSet: true`; `$.fs.stat` gave a `version`; a write at that version gave `isSet: true`; a write at the old version gave `isSet: false`; `{ ifVersion: 0 }` on the present file gave `isSet: false`; the text after was the second write. The same on 2.1.333 and in the marketplace install. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen.result.json:49-69, out333/results/, outgit/result.json:52-72, checked 2026-12-01.
- On 2.1.330, 2.1.331 and 2.1.332 the same writes gave no answer (the keys are absent after `JSON.stringify`), `$.fs.stat` gave no `version`, and the text after was the fourth write. So each write landed, and `ifVersion` had no effect. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out330/probe-old-classic.result.json:48-51, out331/probe-old-classic.result.json, out332/probe-old-classic.result.json:48-51, checked 2026-12-01.
- The log call: `$.ui.log("brain-probe: start done")` showed as a transcript row `⏺ brain: brain-probe: start done`, and the debug log had `[brain] $.ui.log: brain-probe: start done`. `$.ui.log(text, { to: "debug" })` wrote `[brain] $.ui.log (to debug): brain-probe: {...}` to the debug log alone. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out334/probe-fullscreen-first.txt:8, outgit2/debug.log:239-240, checked 2026-12-01.
- The clock calls: `$.clock.every(1000, () => { ticks += 1; $.ui.invalidate("ui.render") })` started in `session.start` and repainted the `StatusLine` site each second. The type file names `every: TimerCall` with `(ms: number, fn: () => void) => Timer`. Source: out334 screens above; .claude-plugin/types/claude-code/index.d.ts:4875, :20295, checked 2026-12-01.
- `$.http.fetch(url, { auth, headers, timeoutMs: 15_000, redirect: "manual" })` passes `tsc --noEmit -p mod/tsconfig.json`. The type file says: "`manual` resolves with the 3xx as it came, its `location` header as the server wrote it, and sends nothing further". The probe never called the function, and the validator did not list `$.http.fetch`. Source: mod/probe.ts at `bc0aeb96`; .claude-plugin/types/claude-code/index.d.ts:7877-7886, checked 2026-12-01.
- Marketplace install, directory source: `claude plugin marketplace add <repo>` and `claude plugin install brain@brain` passed, and the mod loaded. But `claude plugin list` reads "Read from: <repo>", and `$.plugin.root` was the repo folder, not the cache copy. So a directory source does not test the installed copy. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/outmkt/run.log, outmkt/result.json, checked 2026-12-01.
- Marketplace install, git source: `claude plugin marketplace add file:///.../brain-mkt.git` failed with "Invalid marketplace source format. Try: owner/repo, https://..., or ./path". A local marketplace file with the plugin source `{ "source": "url", "url": "file:///.../brain-mkt.git" }` installed `brain@brain-probe-mkt` from commit `bc0aeb96` into `<config>/plugins/cache/brain-probe-mkt/brain/0.13.0`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/mkt-dir/.claude-plugin/marketplace.json, outgit/installed_plugins.json, checked 2026-12-01.
- In that install, a session with no `--plugin-dir` loaded the mod: "hooks module brain@brain-probe-mkt loaded (worker, environment 1, tier user); events: session.start,ui.render", and "session.start settled in 79.3ms". `$.plugin.root` was the cache folder. The install warned "79 userConfig options not yet set", and the debug log reads "every option is its default". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/outgit2/debug.log:57, :161, :256, outgit/result.json:2, outgit/run.log:12, checked 2026-12-01.
- On 2.1.330 and 2.1.331 (from throwaway folders), the mod loaded in both renderers: the transcript showed `brain: brain-probe: start done`, and the row under the prompt had no probe text. No error showed on the screen. The type files that these versions wrote have no `StatusLine` in `RenderComponent`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/run330.log, run331.log, out330/probe-old-fullscreen-idle.txt, out331/probe-old-fullscreen-idle.txt, checked 2026-12-01.
- `claude plugin validate .` of 2.1.330 passed with a warning: "no component is named StatusLine, so it never runs (on ui.render{component=StatusLine})". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/validate-2.1.330.txt, checked 2026-12-01.
- On 2.1.332 and 2.1.333 the probe drew at the site: `brain-probe-site tick=3`. The type file of 2.1.332 has `'StatusLine'` in `RenderComponent`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out332/probe-old-fullscreen-idle.txt:13, out333/probe-old-fullscreen-idle.txt:13; type file written by Claude Code 2.1.332, line 13013, checked 2026-12-01.
- `isScreenReader` was absent on 2.1.330 and 2.1.331, and `false` from 2.1.332. The type file says "Absent reads as false". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/out330/probe-old-classic.result.json:10, out332/probe-old-classic.result.json:10; .claude-plugin/types/claude-code/index.d.ts:17112-17125, checked 2026-12-01.
- With `import ... from "./probe.ts"` in `mod/register.ts`, `bun run validate` gave `claude: rejected` and `claude manifest: rejected`, with "error TS5097: An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled". With `from "./probe"` both gave "accepted with one approved warning". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/validate-ts-ext.txt, validate-ext-less.txt, checked 2026-12-01.
- Side effects: each session had a throwaway home and config folder, a dummy key and a local stand-in. The probe and the harness read no login, no keychain and no `~/.claude.json` of the user. What Claude Code itself touched was not traced. The stand-in got 0 requests. Claude Code 2.1.330 to 2.1.333 were installed only into folders under the session scratchpad, and the global `claude` stayed 2.1.334. Source: run logs in /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/session-5/t03-call-probe/, checked 2026-12-01.

## Follow-ups
- A question for the spec: does the version gate of R1.2 also stop the account data (R6) and the write of the shared file (R6.5)? On 2.1.332 and older, `ifVersion` has no effect, so two sessions can both write the file.
- Text for the main session to correct, no decision: R1.2 and DEC-147 name 2.1.333 as the first version with the site; it is 2.1.332. R14 row 4 names "a version before 2.1.333"; a version with no site is 2.1.331 or older.
- Text for the main session to correct, no decision: the import in SPEC-010 "Code Style" ends in `.ts`, and that form fails `bun run validate`.
- A later CI check can install the plugin through a git source, as this record did, because a directory source does not use the installed copy.

## Next action
None.
