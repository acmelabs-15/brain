// The one entry file of the Brain mod (DEC-164). Each hook of each feature is here, as a short
// call into the folder of its feature. Claude Code loads this file with no build step: no
// `node:`, no `Bun`, no `setTimeout`, no `require`, and static imports only (RES-288).
import type { On } from "claude-code";

import { probeTicks, startProbe } from "./probe";

export function register(on: On): void {
  // The one `session.start` hook: a second one with no matcher refuses the full mod (RES-288).
  // Each feature adds a call of its start function here, each call in its own `try`, because
  // one error stops the full mod (DEC-164). SPEC-010 "Code Style" shows the form.
  on("session.start", async ($, e, next) => {
    try {
      await startProbe($);
    } catch (error) {
      $.ui.log(`brain-probe: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // The probe of task 03 draws its tick count here, in a test session only.
  on("ui.render", { component: "StatusLine" }, ($, e, next) => {
    const ticks = probeTicks();
    if (ticks === undefined) {
      return next(e);
    }
    const { Text } = $.ui.resolve(e);
    return Text({
      children: `brain-probe-site tick=${ticks} isFullscreen=${String(e.viewport?.isFullscreen)}`,
    });
  });
}
