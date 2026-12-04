---
id: RES-281
status: resolved # in-progress | resolved
kind: research
from: IDEA-022#28
date: 2026-12-01
outcome: answered
---
# RES-281: Context rot and the levels of the context pill

## Question
At which context size does the answer quality of a Claude model drop ("context rot"), for each model and each size of the context window, and which rule for the warning and critical levels of the context pill works for each window size?

## Answer
Sufficient answer: seven parts. (1) What Anthropic says about a drop of quality in a long context, with each number, its model and its window size. (2) What Claude Code does itself at each window size: the start of auto-compact and each warning about the context. (3) Independent evidence for the size at which quality drops, with measured studies apart from reports of single users, and for each if the drop follows the token count, the share of the window, or the kind of task. (4) The context window sizes of the Claude models in Claude Code today, and the values that the statusline JSON and the mods API give. (5) How the two rules of today's script behave for windows of 200000, 500000 and 1M tokens. (6) The candidate rules that the evidence supports, each with its evidence and its weak point. (7) Contrary evidence and what stays unknown, each marked UNVERIFIED.

The work is complete. Each of the seven parts has an answer. This record does not choose a rule.

Short answer:

- No source gives a context size for each model. Anthropic gives one number: context rot starts "around ~300-400k tokens" on the 1M model of April 2026, "highly dependent on the task- not a fast rule".
- The measured data says that the drop follows the token count and the kind of task. No study shows that the drop follows the share of the window.
- The drop gets smaller with each model. Anthropic's own tests show it for Opus 4.6, 4.7, 4.8 and Mythos 5.
- Since Claude Code 2.1.334 (1 December 2026) a session on a 1M model compacts at about 367K tokens by default. That is about 37% of the window.
- So the two rules of today's script do not fit the default. Rule 2 is never active on a 1M window, and the critical level of rule 1 (400K) is past the start of auto-compact.
- The mods API gives the start of auto-compact as a value. The statusline JSON does not. This makes a rule possible that the script cannot have.

Part 1: what Anthropic says.

- The article that the script names (claude.com, 15 April 2026) confirms context rot and gives no number. Its rule for a new session is the task: "when you start a new task, you should also start a new session".
- The same author put the same text on X on the same day, with one more sentence: "For our 1MM context model, we see some level of context rot happen around ~300-400k tokens, but it is highly dependent on the task- not a fast rule." This is the only number from Anthropic. The author was on the Claude Code team then. The newest 1M model of that week was Opus 4.6 or Opus 4.7; the text does not name the model.
- The script's comment says that the article "gives no number". This is correct for the claude.com text and not correct for the X text. The 200K of the script has no source at Anthropic.
- The platform docs say: "As token count grows, accuracy and recall degrade, a phenomenon known as context rot." They give no number and no model. The model pages and the "what's new" pages of Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 give no number.
- Anthropic's engineering article (29 September 2025) says that the drop is "a performance gradient rather than a hard cliff".
- The Claude Code docs now call "manage it aggressively" old advice. They keep one part: `/clear` between tasks, "because a focused context gets you better answers and costs less".
- Anthropic's defaults for its own tools are token counts, not shares: threshold compaction in the API starts at 150,000 input tokens, tool result clearing at 100,000, idle compaction in Claude Code at 200,000. The docs give cost and space as the reasons, and "response quality degrades as a conversation grows" for compaction in the API.

Part 2: what Claude Code does itself.

| Session | Auto-compact window | Start of auto-compact | Share of the model's window |
|---|---|---|---|
| Native 1M model, default (`auto`), Claude Code 2.1.334 or later | 400K | about 367K | about 37% |
| Native 1M model with `/autocompact 1M`, or a version before 2.1.334 | 1M | about 967K | about 97% |
| Opus 4.6 or Sonnet 4.6 without `[1m]`, or `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` | "the 200K boundary" | UNVERIFIED: about 167K, if the reserve of 33K tokens is the same | UNVERIFIED: about 84% |
| A window that the user sets (`/autocompact`, `autoCompactWindow`, `--autocompact`, `CLAUDE_CODE_AUTO_COMPACT_WINDOW`) | 100K at least, the model's window at most | UNVERIFIED: the window less about 33K | changes |

- The docs give cost as the reason for the 400K default: "to lower the cost of long sessions". They also say that Anthropic tunes `auto` "per model for the best cost and performance" and "can set a different window" for a later model.
- The 400K default is one day old and is "rolling out". A session can run past 400K: with more than about 180K tokens of system prompt, tools and instruction files, after a resume of a long conversation, in a scheduled task, and in a self-hosted environment.
- One run of RES-272 confirms the two figures side by side: in an interactive session of 2.1.334 on Haiku 5.5 the mods API gave `window: 1000000` and the breakdown gave `maxTokens: 400000`. A `-p` run of the same build gave `maxTokens: 1000000`.
- The warnings of Claude Code about the context are these. Each one is about the limit or the cost, not about quality:
  - A built-in warning "Context left until auto-compact". The docs name no threshold for it. UNVERIFIED: its threshold today.
  - A notice when a session is on `auto` at 400K, and a notice "Raised this conversation's auto-compact window".
  - A warning in `/context` when the conversation is past the context window or past the compaction window.
  - The errors "Context limit reached" and "Autocompact is thrashing".
  - A notice after idle compaction, and a `/usage` row "Compact before you step away".
- The statusline docs show a bar with yellow from 70% and red from 90% of the window. Rule 2 of the script has the same shares. The docs give no reason for them, and they say that `used_percentage` "doesn't indicate when compaction will run" when the auto-compact window is smaller than the model's window.

Part 3: independent evidence.

Measured studies:

| Study | Date | Models | Context sizes | What it measured | The drop follows |
|---|---|---|---|---|---|
| Chroma, "Context Rot" | July 2025 | 18 models; of Claude: Opus 4, Sonnet 4, Sonnet 3.7, Sonnet 3.5, Haiku 3.5 | 8 input lengths up to each model's window; LongMemEval at about 113K against about 300 tokens | Retrieval of one fact with and without distractors, answers about a long chat, copy of repeated words | The token count. The rate changes with the task. The study gives no threshold. |
| NoLiMa (ICML 2025) | February 2025 | 13 models with windows of 128K or more | from below 1K; the abstract gives the result at 32K | Retrieval where question and fact share no words | The token count and the task: at 32K, 11 models are below 50% of their short baseline. |
| Du and others (EMNLP Findings 2025) | October 2025 | 5 models | inside each model's window | Math, question answering and coding with perfect retrieval | The token count alone: a drop of 13.9% to 85%, also with whitespace as filler. |
| LongCodeBench | May 2025 | from Qwen2.5 14B to Gemini; Claude 3.5 Sonnet | up to 1M | Code questions and bug fixes on real repositories | The token count: Claude 3.5 Sonnet falls from 29% to 3%. |
| Anthropic system cards, MRCR v2 with 8 needles | February 2026 | Opus 4.6, Sonnet 4.6, Sonnet 4.5 | bin 128K to 256K against bin 524K to 1024K | Retrieval of one of 8 like items in a long chat | The token count, on the same model and window: Opus 4.6 91.9 to 78.3, Sonnet 4.6 90.6 to 65.1. |
| Anthropic system cards, GraphWalks | May and June 2026 | Opus 4.6, 4.7, 4.8, Mythos 5 | 256K subset against 1M subset | Search in a graph of hashes (BFS, parents) | The token count and the model: BFS falls 61.1 to 16.3 (Opus 4.6), 76.9 to 40.3 (4.7), 85.9 to 68.1 (4.8), 91.1 to 79.4 (Mythos 5). |

- No study has a bin between 256K and 524K for a Claude model. So the measured data cannot confirm or refute a threshold at 300K to 400K.
- No study tests the share of the window apart from the token count. The models of NoLiMa lose quality at 32K tokens, which is a quarter of their window at most. This speaks against a rule that uses only the share.
- The larger GraphWalks problems are also harder problems. Chroma names this weak point for that benchmark.
- The system cards of Opus 5, Fable 5.1, Opus 5.5 and Sonnet 5.5 report long context only with ProgramBench. They give no score for each context size.

Reports of single users (not measured studies):

- Abhishek Ray, Claude Code Camp, 11 March 2026: one needle test with 50K to 600K tokens. Sonnet 4.6 is "partial" at 200K and misses at 400K. Opus 4.6 is correct to 400K and "partial" at 600K. This is the nearest source for the script's "drop from ~200k" and "poor results past ~400k", and it is for Sonnet 4.6. It does not agree with Anthropic's 90.6 for Sonnet 4.6 in the bin 128K to 256K.
- Dex Horthy, in The Pragmatic Engineer, 15 July 2026: "For a model with a 1M context window, Dex pushes it to around 300-400K when it feels right. For smaller models, he stops at around 100K." These are about 30% to 40% of 1M and about 50% of 200K: not one constant share.
- A Hacker News comment of March 2026 names a rule of "under 40%, or about 80k tokens" for a 200K window. A reply in the same thread says that the user "no longer found the dumb zone" with a newer model.

Part 4: window sizes and the values a mod gets.

- 1M by default in Claude Code: the Fable models, Sonnet 5 and later, Haiku 5.5, Opus 4.7 and later.
- 200K by default, 1M with `[1m]`: Opus 4.6 and Sonnet 4.6.
- 200K: each other Claude model (for example Opus 4.5 and Haiku 4.5), and each 1M model with `CLAUDE_CODE_DISABLE_1M_CONTEXT=1`.
- Any size: a gateway or custom model ID with `CLAUDE_CODE_MAX_CONTEXT_TOKENS`; the docs example is 400000. An ID that Claude Code does not recognize gets 1M since 2.1.323, and 200K before.
- No Claude model has a window of 500K. A window of 500K can come only from `CLAUDE_CODE_MAX_CONTEXT_TOKENS`. `/autocompact 500k` does not change the window that the statusline reports.
- The statusline JSON gives `context_window.context_window_size`, `total_input_tokens`, `used_percentage` and `exceeds_200k_tokens` ("a fixed threshold regardless of actual context window size"). It has no field for the auto-compact window.
- The mods API gives the same three figures: `$.session.usage()` with `context: { tokens?, window, percent? }`.
- Only the mods API gives more, with `$.session.usage({ breakdown })`: `autoCompactThreshold` ("The token count at which auto-compaction runs; absent when it is off"), `isAutoCompactEnabled`, `rawMaxTokens` (the model's limit or a smaller compaction window) and `autocompactSource`. UNVERIFIED in a run: `autoCompactThreshold`; the dump of RES-272 saved only `maxTokens`.

Part 5: how the two rules of the script behave.

Rule 1 is 200,000 and 400,000 tokens. Rule 2 is 70% and 90% of the window. The pill takes the worse level.

| Window | Rule 1 warning, critical | Rule 2 warning, critical | The pill: warning from | The pill: critical from | The rule that decides |
|---|---|---|---|---|---|
| 200,000 | 200,000 (100%), 400,000 (not possible) | 140,000, 180,000 | 140,000 | 180,000 | Rule 2 for the two levels. Rule 1 is never active. |
| 500,000 | 200,000 (40%), 400,000 (80%) | 350,000, 450,000 | 200,000 | 400,000 | Rule 1 for the two levels. Rule 2 is never active. |
| 1,000,000 | 200,000 (20%), 400,000 (40%) | 700,000, 900,000 | 200,000 | 400,000 | Rule 1 for the two levels. Rule 2 is never active. |

- Rule 1 decides the warning level for each window above 285,714 tokens (200,000 / 0.7). It decides the critical level for each window above 444,444 tokens (400,000 / 0.9).
- Peter's worry is that the two token counts can be right only for a 1M window. The computation shows this: they are active for each window above about 445K, and for a 200K window they do nothing, so the shares decide there.
- On a 1M window with the default auto-compact (start at about 367K), the pill is at warning from 200K and never gets to critical in a normal session. The comment "90%, where auto-compact comes near" is false there: auto-compact comes at about 37%.
- On a 1M window with `/autocompact 1M` (start at about 967K), the pill is at critical from 400K to 967K. Rule 2's 90% is near the start of auto-compact there, but rule 1 is critical long before it.
- On a 200K window, UNVERIFIED: if auto-compact starts at about 167K, the pill gets to warning (140K) and never to critical (180K).

Part 6: the candidate rules.

In this table, C is the start of auto-compact in tokens (`autoCompactThreshold`), and W is the model's window.

| Rule | Example values | Evidence for it | Weak point |
|---|---|---|---|
| A. Fixed token counts | warning 200K or 300K, critical 400K | The measured studies and the platform docs say that the drop follows the token count. Anthropic's one number is 300K to 400K for the 1M model. Anthropic's own defaults are token counts. | It does nothing on a 200K window. The 200K has no source at Anthropic. The number is of April 2026, and later models lose less. With the default, critical (400K) is past the start of auto-compact. |
| B. A share of W | warning 70%, critical 90% | The example of the statusline docs. It tells the distance to the hard limit when the auto-compact window is the full window. | No evidence that quality follows the share. On 1M the default session compacts at 37%, so the pill stays at good. On 1M with the full window, 70% is 700K, far past 300K to 400K. |
| C. The worse of A and B (today) | see part 5 | Each of A and B, in a different range of W. | One of the two rules is never active at each window size of part 5. It is in effect a table with two rows, and the switch points (286K, 444K) are a side effect. |
| D. Values for each window size | 1M: A's values. 200K: own values. | For 1M: as A. | For 200K the evidence is only reports of single users (about 80K to 100K). A custom window needs a third row or a fallback. The table needs a change for each new model. |
| E. A share of C | warning 70% of C, critical 90% of C | Anthropic tunes C for each model "for the best cost and performance". The article says that the model is "at its least intelligent point when compacting", so a warning before auto-compact has a use. The value follows the model, the window and the user's own `/autocompact` with no table. | The docs give cost, not quality, as the reason for 400K. With `/autocompact 1M` the rule sees no rot before about 677K. Only the mods API gives C, with a breakdown call. C is absent when auto-compact is off. |
| F. The worse of A and E, as one equation | warning = min(T1, a × C); critical = min(T2, b × C) | A and E together. The token counts hold when the user opens the full window. The share of C holds on a small window and with the default. | It has four numbers. The evidence for a and b is only the docs example (70, 90). The weak points of A's numbers stay. |

Rule F with today's four numbers (T1 = 200K, T2 = 400K, a = 0.7, b = 0.9) gives these values. The C values of rows 1 and 4 are UNVERIFIED.

| Session | C | Warning from | Critical from |
|---|---|---|---|
| 200K window | about 167K | about 117K | about 150K |
| 1M window, default | about 367K | 200K | about 330K |
| 1M window, `/autocompact 1M` | about 967K | 200K | 400K |
| Custom window of 500K | about 467K | 200K | 400K |

Where the evidence is too thin to support a number:

- A warning level at 200K on a 1M window: one report of one user, for Sonnet 4.6.
- Any level for a 200K window: no vendor number and no measured Claude study for that window.
- Any number for Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5: Anthropic published no score for each context size.
- The shares 70% and 90%: an example in the docs, with no reason.

What the evidence says about limits as options (Peter decides):

- Anthropic's own source calls its number "not a fast rule" and "highly dependent on the task".
- Anthropic gives the user the same kind of limit as a setting: `/autocompact`, a slider, a `/config` row, `autoCompactWindow`.
- Anthropic changed its own default on 1 December 2026 and says that it can change it again for a later model.
- With rule E or F, the user's `/autocompact` value already moves the levels with no option of the mod.

Part 7: contrary evidence and what stays unknown.

- Contrary: the drop from 256K to 1M shrinks with each model. For Mythos 5 it is 2.5 points on GraphWalks parents and 11.7 points on BFS. UNVERIFIED: that rot on the current models still starts at 300K to 400K.
- Contrary: Sonnet 4.5 scores higher in the 1M bin (18.5) than in the 256K bin (10.8) of MRCR. One benchmark does not give one clean curve.
- Contrary: the Claude Code docs now say that aggressive context management is old advice, and they give cost as the reason for the 400K default.
- UNVERIFIED: that Opus 4.7 scores lower than Opus 4.6 on MRCR (59.2 in the bin 128K to 256K). The system card has the scores only in figures; the number is from a secondary site.
- UNVERIFIED: the start of auto-compact on a 200K window and on a custom window. The docs give the start only for 400K (367K) and 1M (967K).
- UNVERIFIED: the value of `context_window_size` with `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` and with `CLAUDE_CODE_MAX_CONTEXT_TOKENS`. The docs say that Claude Code "treats the model as having a 200K context window"; no run tested it.
- UNVERIFIED: that `autoCompactThreshold` is present in a `summary` breakdown, and its value in each session of the table in part 2.
- UNVERIFIED: the threshold of the built-in "Context left until auto-compact" warning.
- UNVERIFIED: why the `-p` run of RES-272 gave a window of 1M and the interactive run gave 400K on the same build. The changelog says that the default is "rolling out".
- Unknown: the context size at which quality drops for each model. No source has it.

## Findings

Capability check:

- The Skill tool loaded `brain:source-driven-development`. Its source hierarchy, retrieval safety and citation rules are applied. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/skills/source-driven-development/SKILL.md:1, checked 2026-12-01.
- The file read tool answered: the type file names its writer in line 1, "Written by Claude Code 2.1.334". Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:1, checked 2026-12-01.
- A live fetch answered with HTTP 200 for each docs page that this record cites. Source: https://code.claude.com/docs/en/model-config.md, checked 2026-12-01.
- The web search tool (Firecrawl) found the article that the script names. Source: https://claude.com/blog/using-claude-code-session-management-and-1m-context, checked 2026-12-01.
- Brain 0.13.0 has no `sdd-cache` command ("unknown command: sdd-cache"). So no web source in this record has a cache validator. Source: /Users/peterkloss/.claude/plugins/cache/acmelabs/brain/0.13.0/scripts/brain.ts:1, checked 2026-12-01.

What today's script does:

- The script has four constants: `CTX_WARN_TOKENS = 200_000`, `CTX_ROT_TOKENS = 400_000`, `WINDOW_WARN_PCT = 70` and `WINDOW_BAD_PCT = 90`. Source: /Users/peterkloss/.claude/statusline.ts:763, checked 2026-12-01.
- A level is 2 from the critical threshold and 1 from the warning threshold, each with `>=`. Source: /Users/peterkloss/.claude/statusline.ts:570, checked 2026-12-01.
- The script computes one level from the token count and one from the share of the window, and the pill takes the worse one (`Math.max(rotLevel, winLevel)`). Source: /Users/peterkloss/.claude/statusline.ts:781, checked 2026-12-01.
- The script's comment says that Anthropic "gives no number", that "practitioners report a drop from ~200k tokens and poor results past ~400k", that rot "follows the token count, not the share of the window", and that 90% is "where auto-compact comes near". Source: /Users/peterkloss/.claude/statusline.ts:747, checked 2026-12-01.

What Anthropic says:

- The article is of 15 April 2026. It says: "Claude Code has a context window of one million tokens", and "using context has a slight impact on performance, which is often called context rot". It gives no token count and no share. Source: https://claude.com/blog/using-claude-code-session-management-and-1m-context, checked 2026-12-01.
- The article gives the cause in words: "attention gets spread across more tokens, and older, irrelevant content starts to distract from the current task". Its rule for a new session is: "when you start a new task, you should also start a new session". Source: https://claude.com/blog/using-claude-code-session-management-and-1m-context, checked 2026-12-01.
- The article says that "due to context rot, the model is at its least intelligent point when compacting". Source: https://claude.com/blog/using-claude-code-session-management-and-1m-context, checked 2026-12-01.
- The X version of the article has the post time 2026-04-15T22:47Z and one more sentence: "For our 1MM context model, we see some level of context rot happen around ~300-400k tokens, but it is highly dependent on the task- not a fast rule." The author's profile says "formerly Claude Code @anthropicai". Source: https://x.com/trq212/status/2044548257058328723, checked 2026-12-01.
- The X version also says that a task which is not "highly intelligence sensitive", such as documentation, can stay in a long session. Source: https://x.com/trq212/status/2044548257058328723, checked 2026-12-01.
- The platform docs say: "more context isn't automatically better. As token count grows, accuracy and recall degrade, a phenomenon known as context rot." They give no number. Source: https://platform.claude.com/docs/en/build-with-claude/context-windows.md#how-the-context-window-works, checked 2026-12-01.
- Anthropic's engineering article of 29 September 2025 says that context rot "emerges across all models", and that there is "a performance gradient rather than a hard cliff". It gives no number. Source: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents, checked 2026-12-01.
- The announcement of Opus 4.6 (February 2026) calls context rot the case "where performance degrades as conversations exceed a certain number of tokens". Its evidence is MRCR v2 with 8 needles at 1M: Opus 4.6 scores 76% and Sonnet 4.5 scores 18.5%. Source: https://www.anthropic.com/news/claude-opus-4-6, checked 2026-12-01.
- The best-practices page lists "The context window is your main constraint, manage it aggressively" as old advice. It keeps: "`/clear` between tasks is still worth doing, because a focused context gets you better answers and costs less". Source: https://code.claude.com/docs/en/best-practices.md#what-you-can-stop-doing, checked 2026-12-01.
- Threshold compaction of the API starts "at 150,000 input tokens by default", with a minimum of 50,000. The page says: "as a conversation grows, response quality degrades". Source: https://platform.claude.com/docs/en/build-with-claude/compaction-threshold.md, checked 2026-12-01.
- Tool result clearing of the API has a default trigger of 100,000 input tokens. Source: https://platform.claude.com/docs/en/build-with-claude/context-editing.md, checked 2026-12-01.
- The "what's new" pages of Fable 5.2, Opus 5.5, Sonnet 5.5 and Haiku 5.5 name the 1M window and give no statement on quality in a long context. Source: https://platform.claude.com/docs/en/models/fable-5-2/whats-new-fable-5-2.md, checked 2026-12-01.

What Claude Code does itself:

- Without a setting, a session uses the auto-compact window `auto`, "that Anthropic tunes per model for the best cost and performance". On the current models with a native 1M window, `auto` is 400K. Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- The docs say: "On `auto` at 400K, compaction runs at about 367K tokens. The status line's `used_percentage` then reads about 37%, because it counts against the full 1M". Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- With `/autocompact 1M`, "compaction runs at about 967K tokens". So the start of auto-compact is about 33K tokens below the auto-compact window in the two cases that the docs give. Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- The notice that Claude Code prints gives cost as the reason: "now autocompacts near 400k tokens instead of 1m to lower the cost of long sessions". Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- The docs say: "Check again after you switch to a newer model, because Anthropic continues to evaluate `auto` for future models and can set a different window". Source: https://code.claude.com/docs/en/model-config.md#compaction-near-400k-on-a-1m-model, checked 2026-12-01.
- The 400K default is new in Claude Code 2.1.334 of 1 December 2026: "Changed auto-compact's per-model auto setting to near 400K on most current 1M models, `-p` and SDK runs too (rolling out; on now with third-party providers or telemetry off)". Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- Before that, version 2.1.247 of 26 August 2026 set Sonnet 5 to "auto-compact at about 967K tokens instead of about 934K". Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- A session can run past 400K on `auto`: with more than about 180K tokens of system prompt, tools and instruction files in each request, after a resume of a conversation that is already past 400K, in a scheduled task or a self-hosted environment, and on a version before 2.1.334. Source: https://code.claude.com/docs/en/model-config.md#sessions-that-run-past-400k-on-auto, checked 2026-12-01.
- Sonnet 4.6 and Opus 4.6 without extended context compact "at the 200K boundary". With `CLAUDE_CODE_DISABLE_1M_CONTEXT=1` the models with a native 1M window also compact at the 200K boundary. The docs give no token count for the start. Source: https://code.claude.com/docs/en/model-config.md#default-auto-compact-thresholds, checked 2026-12-01.
- A user can set the auto-compact window with `/autocompact <tokens>` (saved for each model), the `autoCompactWindow` setting, the `--autocompact` flag and the variable `CLAUDE_CODE_AUTO_COMPACT_WINDOW`. The value is at least 100000 tokens, and Claude Code caps it at the model's context window. Source: https://code.claude.com/docs/en/model-config.md#set-the-auto-compact-window, checked 2026-12-01.
- The docs say: "The status line's `used_percentage` measures against the model's full context window, so while the variable is set, that percentage doesn't indicate when compaction will run". Source: https://code.claude.com/docs/en/model-config.md#set-the-auto-compact-window, checked 2026-12-01.
- `CLAUDE_AUTOCOMPACT_PCT_OVERRIDE` sets "the percentage (1-100) of the auto-compact window at which auto-compaction triggers". Source: https://code.claude.com/docs/en/env-vars.md, checked 2026-12-01.
- Idle compaction is on by default. After about an hour without a request, Claude Code compacts a conversation on the one-hour prompt cache whose context has reached a threshold with the default 200,000 tokens. Source: https://code.claude.com/docs/en/settings-reference.md#idlecompaction, checked 2026-12-01.
- `/context` shows a warning when the conversation is past the context window, and a different one past a compaction window: "Context is 94k tokens past the 200k-token compaction window — run /compact to reduce usage". Source: https://code.claude.com/docs/en/errors.md#context-exceeds-the-token-limit, checked 2026-12-01.
- At the hard limit an interactive session shows "Context limit reached · /compact or /clear to continue". Source: https://code.claude.com/docs/en/errors.md#prompt-is-too-long, checked 2026-12-01.
- When a file or tool output fills the context again after each compaction, Claude Code stops and shows "Autocompact is thrashing". Source: https://code.claude.com/docs/en/troubleshooting.md#auto-compaction-stops-with-a-thrashing-error, checked 2026-12-01.
- The costs page calls "a context or auto-compact warning" a sign that the conversation is "close to the session's auto-compact window". Source: https://code.claude.com/docs/en/costs.md, checked 2026-12-01.
- Claude Code has a built-in "Context left until auto-compact" warning (changelog of 2.1.15, 21 January 2026). The docs name no threshold for it. The only number is of version 1.0.51 of 11 July 2025: "Increased auto-compact warning threshold from 60% to 80%". Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.
- The statusline docs show a bar with "threshold-based colors (green under 70%, yellow 70-89%, red 90%+)" of `used_percentage`. The docs give no reason for the two shares. Source: https://code.claude.com/docs/en/statusline.md#display-multiple-lines, checked 2026-12-01.

Window sizes:

- "Fable models, Sonnet 5 and later, Haiku 5.5, and Opus 4.7 and later run with the 1M window by default". "Opus 4.6 and Sonnet 4.6 reach 1M only through their `[1m]` variant". Source: https://code.claude.com/docs/en/model-config.md#extended-context, checked 2026-12-01.
- The platform docs list the models with a 1M window: Fable 5.2, 5.1 and 5; Mythos 5.2, 5.1, 5 and Preview; Opus 5.5, 5, 4.8, 4.7 and 4.6; Sonnet 5.5, 5 and 4.6; Haiku 5.5. "Other Claude models have a 200k-token context window". Source: https://platform.claude.com/docs/en/build-with-claude/context-windows.md#context-window-sizes-by-model, checked 2026-12-01.
- With `CLAUDE_CODE_DISABLE_1M_CONTEXT=1`, Claude Code "treats the model as having a 200K context window". Source: https://code.claude.com/docs/en/model-config.md#turn-off-1m-context, checked 2026-12-01.
- `CLAUDE_CODE_MAX_CONTEXT_TOKENS` sets the window that Claude Code assumes for a gateway or custom model ID; the docs example is `400000`. Source: https://code.claude.com/docs/en/model-config.md#correct-the-window-for-a-gateway-or-custom-model-id, checked 2026-12-01.
- Since version 2.1.323 of 12 November 2026, Claude Code assumes 1M for a model ID that it does not recognize; before, it assumed 200K. Source: https://code.claude.com/docs/en/changelog.md, checked 2026-12-01.

What the statusline JSON and the mods API give:

- The statusline JSON has `context_window.context_window_size` ("Maximum context window size in tokens"), `total_input_tokens`, `used_percentage`, `remaining_percentage` and `current_usage`. `used_percentage` is the input tokens (`input_tokens + cache_creation_input_tokens + cache_read_input_tokens`) over the full window. Source: https://code.claude.com/docs/en/statusline.md#context-window-fields, checked 2026-12-01.
- The statusline JSON has `exceeds_200k_tokens`: "This is a fixed threshold regardless of actual context window size." The JSON has no field for the auto-compact window. Source: https://code.claude.com/docs/en/statusline.md#available-data, checked 2026-12-01.
- The mods API gives `$.session.usage()` with `context: { tokens?, window, percent? }`: the same three figures as the statusline JSON, against the model's window. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:16798, checked 2026-12-01.
- With `$.session.usage({ breakdown })` the mods API also gives `context.breakdown` with `autoCompactThreshold` ("The token count at which auto-compaction runs; absent when it is off") and `isAutoCompactEnabled`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:16744, checked 2026-12-01.
- The breakdown has `rawMaxTokens` ("the model's limit, or a smaller compaction window") and `autocompactSource`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:16696, checked 2026-12-01.
- `autocompactSource` says who set the window: `env`, `settings`, `clientdata`, `experiment`, `model-default`, `unknown-model` or `auto` ("the model's own limit"). Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:3036, checked 2026-12-01.
- The type file's own example compacts at a share of the model's window: `if ((context.percent ?? 0) >= 85) await $.session.compact()`. It is an example, not a rule of Claude Code. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/mod/.claude-plugin/types/claude-code/index.d.ts:3812, checked 2026-12-01.
- In the interactive run 7 of RES-272 (Claude Code 2.1.334, Haiku 5.5), `$.session.usage()` gave `context: { window: 1000000 }`, and the summary breakdown gave `maxTokens: 400000`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/out/r7-dump-cmd-end.json:70, checked 2026-12-01.
- In the same run the statusline JSON gave `context_window_size: 1000000`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/out/r7-statusline-text.json:5, checked 2026-12-01.
- In the `-p` run 1 of RES-272 (the same build and model), the summary breakdown gave `maxTokens: 1000000`. Source: /Users/peterkloss/Dev/ACMElabs/brain-statusline-scratch/res-inputs/out/r1-dump-cmd-t2.json:68, checked 2026-12-01.

Measured studies:

- Chroma's report "Context Rot" is of July 2025. It tests 18 models; of Claude: Opus 4, Sonnet 4, Sonnet 3.7, Sonnet 3.5 and Haiku 3.5. Each model runs at 8 input lengths up to its maximum window. Source: https://research.trychroma.com/context-rot, checked 2026-12-01.
- Chroma holds the task constant and changes only the input length. Its result: "Across all experiments, model performance consistently degrades with increasing input length." It gives no threshold. Source: https://research.trychroma.com/context-rot, checked 2026-12-01.
- In Chroma's LongMemEval test the full input has about 113K tokens and the focused input about 300 tokens. "The Claude models exhibit the most pronounced gap between focused and full prompt performance", mostly because Opus 4 and Sonnet 4 abstain when they are not sure. Source: https://research.trychroma.com/context-rot, checked 2026-12-01.
- Chroma says that Graphwalks mixes input length with task difficulty: a longer input is a larger graph. Source: https://research.trychroma.com/context-rot, checked 2026-12-01.
- NoLiMa (7 February 2025, ICML 2025) tests 13 models that support at least 128K tokens. "At 32K, for instance, 11 models drop below 50% of their strong short-length baselines". Source: https://arxiv.org/abs/2502.05167, checked 2026-12-01.
- Du and others (6 October 2025, Findings of EMNLP 2025) test 5 models on math, question answering and coding. With perfect retrieval, performance "still degrades substantially (13.9%--85%) as input length increases but remains well within the models' claimed lengths", also with whitespace as filler. Source: https://arxiv.org/abs/2510.05381, checked 2026-12-01.
- LongCodeBench (12 May 2025) tests code comprehension and bug fixes on real GitHub issues at long context. It finds "performance drops such as from 29% to 3% for Claude 3.5 Sonnet". Source: https://arxiv.org/abs/2505.07897, checked 2026-12-01.
- The Sonnet 4.6 system card (17 February 2026) reports MRCR v2 with 8 needles. In the bin of 128K to 256K tokens: Sonnet 4.6 90.6, Opus 4.6 91.9, Sonnet 4.5 10.8. In the bin of 524K to 1024K tokens: Sonnet 4.6 65.1, Opus 4.6 78.3, Sonnet 4.5 18.5 (each with 64k thinking). Source: https://www.anthropic.com/claude-sonnet-4-6-system-card (section 2.16), checked 2026-12-01.
- The Opus 4.8 system card (28 May 2026) reports GraphWalks F1 for the 256K subset and the 1M subset. BFS: Opus 4.8 85.9 and 68.1, Opus 4.7 76.9 and 40.3, Opus 4.6 61.1 and 16.3. Parents: Opus 4.8 99.3 and 83.3, Opus 4.7 93.6 and 56.6, Opus 4.6 95.4 and 48.6. Source: https://www.anthropic.com/claude-opus-4-8-system-card (section 8.9), checked 2026-12-01.
- The Fable 5 system card (9 June 2026) reports GraphWalks for Claude Mythos 5: BFS 91.1 (256K subset) and 79.4 (1M subset), parents 99.96 and 97.5. Source: https://www.anthropic.com/claude-fable-5-system-card (section 8.13), checked 2026-12-01.
- The Opus 4.7 system card (16 April 2026) gives its MRCR v2 results only in two figures, with no number in the text. Source: https://www.anthropic.com/claude-opus-4-7-system-card (section 8.7.2), checked 2026-12-01.
- The Opus 5.5 system card (22 September 2026) reports long context only with ProgramBench: 91.2% for Opus 5.5, 87.6% for Fable 5.1 and 85.4% for Opus 5. Episodes "cover a range of context lengths up to the full 1M token window". It gives no score for each context length. Source: https://www.anthropic.com/claude-opus-5-5-system-card (section 8.10), checked 2026-12-01.
- The system cards of Sonnet 5.5 (28 September 2026), Fable 5.1 (1 September 2026) and Opus 5 (24 July 2026) also report long context only with ProgramBench. Source: https://www.anthropic.com/claude-sonnet-5-5-system-card (section 8.10), checked 2026-12-01.
- No system card was found at the address for Fable 5.2 (HTTP 404). Source: https://www.anthropic.com/claude-fable-5-2-system-card, checked 2026-12-01.

Reports of single users:

- A post of 11 March 2026 reports one needle test with 50K to 600K tokens. Sonnet 4.6: correct to 100K, "partial" at 200K for the needle at 75% depth, missed at 400K and 600K. Opus 4.6: correct to 400K, "partial" at 600K. The post says "By 400K, it's unreliable" about Sonnet 4.6. Source: https://www.claudecodecamp.com/p/claude-code-1m-context-window, checked 2026-12-01.
- An article of 15 July 2026 reports one practitioner's rule: "For a model with a 1M context window, Dex pushes it to around 300-400K when it feels right. For smaller models, he stops at around 100K". Source: https://newsletter.pragmaticengineer.com/p/context-engineering-with-dex-horthy, checked 2026-12-01.
- A Hacker News comment of about March 2026 says: "I try to keep usage under 40%, or about 80k tokens, to avoid what Dex Horthy calls the dumb zone". A reply says that with a newer model the user "No longer found the dumb zone". Source: https://news.ycombinator.com/item?id=47372139, checked 2026-12-01.

## Follow-ups
- New question: which values do `autoCompactThreshold`, `rawMaxTokens` and `autocompactSource` have in a run, for a 200K window (`CLAUDE_CODE_DISABLE_1M_CONTEXT=1`), for `auto`, for `/autocompact 1M` and with auto-compact off? And which `context_window_size` does the statusline JSON give in each case? Run 7 of RES-272 got `maxTokens` with no model turn, so this run needs no model turn and no login.
- New question for the spec: what does the context pill show when auto-compact is off, and before the first response, when `tokens` and `autoCompactThreshold` are absent?
- For the spec: the comment in today's script is wrong in two points. The X version of the article gives a number (300K to 400K). On a 1M window with the default, auto-compact comes at about 37%, not near 90%.
- For the spec: rules E and F need `$.session.usage({ breakdown })`. RES-272 measured 2 ms to 14 ms for a `summary` breakdown. The pill then needs this call after each `session.measure`, or after a change of the model and of the auto-compact window.
- Gap for the domain-modeling skill: the glossary has no entry for "context rot", "context window", "auto-compact" and "auto-compact window". This record uses the words of the Claude Code docs.
- Age of this record: the 400K default is of 1 December 2026 and is "rolling out". Check the docs section again before the spec fixes a number.

## Next action
None.
