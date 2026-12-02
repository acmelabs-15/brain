// The one entry file of the Brain mod (DEC-164). Each hook of each feature is here, as a short
// call into the folder of its feature. Claude Code loads this file with no build step: no
// `node:`, no `Bun`, no `setTimeout`, no `require`, and static imports only (RES-288).
import type { On, PluginOptions } from "claude-code";

import { startAccountData } from "./statusline/api";

export function register(on: On, options: PluginOptions): void {
  // The one `session.start` hook: a second one with no matcher refuses the full mod (RES-288).
  // Each feature adds a call of its start function here, each call in its own `try`, because
  // one error stops the full mod (DEC-164). SPEC-010 "Code Style" shows the form.
  on("session.start", ($, e, next) => {
    try {
      // The account data asks in the background, so the start of the session does not wait.
      // The call never rejects; this catch guards a synchronous throw (DEC-164).
      void startAccountData($, options);
    } catch (error) {
      $.ui.log(`statusline account data: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
}
