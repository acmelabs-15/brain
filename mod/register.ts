// The one entry file of the Brain mod (DEC-164). Each hook of each feature is here, as a short
// call into the folder of its feature. Claude Code loads this file with no build step: no
// `node:`, no `Bun`, no `setTimeout`, no `require`, and static imports only (RES-288).
import type { On } from "claude-code";

export function register(on: On): void {
  // The one `session.start` hook: a second one with no matcher refuses the full mod (RES-288).
  // Each feature adds a call of its start function here, each call in its own `try`, because
  // one error stops the full mod (DEC-164):
  //   try { startStatusline($, options); } catch (error) { $.ui.log(...); }
  on("session.start", (_$, e, next) => next(e));
}
