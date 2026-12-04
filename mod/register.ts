// The one entry file of the Brain mod (DEC-164). Each hook of each feature is here, as a short
// call into the folder of its feature. Claude Code loads this file with no build step: no
// `node:`, no `Bun`, no `setTimeout`, no `require`, and static imports only (RES-288).
import type { On, PluginOptions } from "claude-code";

import {
  checkStatuslineSessionEnd,
  describeStatuslineConfigRow,
  drawStatusline,
  drawStatuslineBand,
  drawStatuslinePane,
  noteStatuslineCompaction,
  noteStatuslineConfigSet,
  noteStatuslineFileChanged,
  noteStatuslineMeasure,
  noteStatuslinePaneClosed,
  noteStatuslineSessionLoad,
  noteStatuslineSessionState,
  noteStatuslineStep,
  noteStatuslineWelcome,
  scrollStatuslineBand,
  startStatusline,
  takeStatuslineKey,
  toggleStatuslineFocus,
  watchStatuslineGit,
} from "./statusline/api";
import type { DIALOG_PANE } from "./statusline/dialogs";
import type { focusCommand } from "./statusline/focus";

/**
 * The hooks that are there only while the switch `statusline` is on at the scope (SPEC-010 R15.1
 * to R15.6, R16.14, agent's choice 185): the keyboard focus of the statusline with its dialogs,
 * and the events of the session. The `session.start` hook calls this function after the scope
 * read, so the switch can be in a project or local settings file, which `register` does not get.
 * A `ui.key` hook hears each key at the prompt: with the switch off, the mod hears none.
 */
function onWhileSwitchOn(on: On, options: PluginOptions): void {
  // While the focus is on, the mod takes its keys: `{}` takes a key, and `next(e)` lets it go
  // on to the prompt (RES-301 point 2). While the focus is off, each key goes on. The hook
  // waits for one read and one write of the focus value before it answers (R16.8).
  on("ui.key", async ($, e, next) => {
    try {
      if (await takeStatuslineKey($, e, options)) {
        return {};
      }
    } catch (error) {
      $.ui.log(`statusline key: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // Enter on a focused pill opens its dialog in the band above the prompt (SPEC-010 R15.5,
  // DEC-183). While no dialog is open, the hook gives `next(e)`. One case differs: while the
  // focus is on and the band is collapsed, it gives one row, so that the band can expand
  // (DEC-192).
  on("ui.render", { component: "AbovePrompt" }, ($, e, next) =>
    drawStatuslineBand($, e, () => next(e)),
  );
  // The wheel over a dialog in the band moves the body of the dialog (SPEC-010 R15.5, DEC-209).
  // `{}` takes the event, so Claude Code does not scroll the band. The hook passes each other
  // event on: of a pane, of a band with no such dialog, and of a dialog that is taller than the
  // band. It waits for one read and one write of the focus value before it answers (R16.8).
  on("ui.scroll", async ($, e, next) => {
    try {
      if (await scrollStatuslineBand($, e)) {
        return {};
      }
    } catch (error) {
      $.ui.log(`statusline scroll: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // While the band is collapsed, or a survey holds it, the dialog opens in a pane, and this
  // hook draws it there. `claude plugin validate` reads the id only as a literal; `satisfies`
  // holds it to `dialogs.ts`.
  on(
    "ui.render",
    { component: "Pane", requestId: "brain-statusline-dialog" satisfies typeof DIALOG_PANE },
    ($, e, next) => drawStatuslinePane($, e, () => next(e)),
  );
  // The ✕ mark of that pane closes its dialog. The hook only notes the close and passes it on.
  on("ui.close", { id: "brain-statusline-dialog" satisfies typeof DIALOG_PANE }, ($, e, next) => {
    try {
      noteStatuslinePaneClosed($, e);
    } catch (error) {
      $.ui.log(`statusline pane close: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // The events of the session that tell a change of a value of Claude Code (SPEC-010 R16.3,
  // R16.14). Each hook starts the session read, does not wait for it, and passes its event on.
  // `session.state`: a turn, a command and a `!` command each end with `idle`.
  on("session.state", ($, e, next) => {
    try {
      noteStatuslineSessionState($, e, options);
    } catch (error) {
      $.ui.log(`statusline session state: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // `config.set`: a change of the `fast` row or of the `model` row by the person. The read
  // starts after `next(e)` resolved, when the row has its new value.
  on("config.set", ($, e, next) => noteStatuslineConfigSet($, e, () => next(e), options));
  // `session.load`: a swap of the conversation, such as `/clear`, which removes each state
  // value. After `next(e)` resolved, the mod writes each value again from its copy, and the
  // session read corrects the context (R16.5).
  on("session.load", ($, e, next) => noteStatuslineSessionLoad($, e, () => next(e), options));
}

export function register(on: On, options: PluginOptions): void {
  // The one `session.start` hook: a second one with no matcher refuses the full mod (RES-288).
  // Each feature adds a call of its start function here, each call in its own `try`, because
  // one error stops the full mod (DEC-164). SPEC-010 "Code Style" shows the form.
  on("session.start", async ($, e, next) => {
    try {
      // The statusline makes its scope read, which this hook waits for (SPEC-010 R9.5). Then it
      // starts its one timer and its reads; the account data asks in the background, so the
      // start of the session does not wait for them. With the switch on at the scope, the hooks
      // of `onWhileSwitchOn` are registered here, and never in `register` (R16.14). This catch
      // guards a throw (DEC-164): Claude Code 2.1.334 refuses `on` in a hook.
      if (await startStatusline($, options, e.isInteractive)) {
        onWhileSwitchOn(on, options);
      }
    } catch (error) {
      $.ui.log(`statusline start: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });

  // The statusline draws at its site, or gives `next(e)` when a gate of R1.2 fails (SPEC-010 R1).
  on("ui.render", { component: "StatusLine" }, ($, e, next) =>
    drawStatusline($, e, () => next(e), options),
  );

  // The command of the keyboard focus (SPEC-010 R15.1): it starts the focus, and its second run
  // ends it. The answer has no text, so the transcript gets no row. This hook is there in each
  // session, also with the switch off (task 84): Ctrl+X S is bound for each project, and the key
  // then does nothing in place of "Unknown command". The hook hears only this command, and no
  // key. `claude plugin validate` reads the name only as a literal; `satisfies` holds it to
  // `focus.ts`.
  on("command.run", { command: "statusline-focus" satisfies typeof focusCommand }, ($) => {
    try {
      toggleStatuslineFocus($, options);
    } catch (error) {
      $.ui.log(`statusline focus command: ${String(error)}`, { to: "debug" });
    }
    return {};
  });

  // The two notes of the effort level of the model pill (SPEC-010 R2.3, R16.9): the text of the
  // `Welcome` site and the effort level of `turn.step`. Each hook passes its event on unchanged.
  // The `Welcome` hook writes nothing in the draw: the write of its note goes after the draw.
  on("ui.render", { component: "Welcome" }, ($, e, next) => {
    try {
      noteStatuslineWelcome($, e.props, options);
    } catch (error) {
      $.ui.log(`statusline welcome: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // The one `turn.step` hook: a second one with no matcher refuses the full mod, as for
  // `session.start`. A step of the main conversation writes its note of the effort level and
  // starts the session read, and the hook waits for neither (SPEC-010 R16.3, R16.9). It also
  // checks the session-end message (R8.2).
  on("turn.step", async function* noteStep($, e, next) {
    try {
      noteStatuslineStep($, e, options);
    } catch (error) {
      $.ui.log(`statusline turn step: ${String(error)}`, { to: "debug" });
    }
    // Step 0 has the figures of the turn before, which `session.measure` checked already; after
    // `/clear` they can be old. The step of a sub-agent does not change the main context. The
    // request does not wait for the check, which never rejects: the note goes with a later
    // request in each case (RES-283).
    if (e.agentId === undefined && e.index > 0) {
      try {
        void checkStatuslineSessionEnd($, options);
      } catch (error) {
        $.ui.log(`statusline session-end message: ${String(error)}`, { to: "debug" });
      }
    }
    return yield* next(e);
  });

  // The classic file watch of git (SPEC-010 R2.1, R16.10): `classic.SessionStart` names the watch
  // paths, and each `classic.FileChanged` starts one git read while the option `statusline` is on.
  on("classic.SessionStart", ($, e, next) => watchStatuslineGit($, options, () => next(e)));
  on("classic.FileChanged", ($, e, next) => {
    try {
      noteStatuslineFileChanged($, options);
    } catch (error) {
      $.ui.log(`statusline file changed: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });

  // `/config` hides the detail rows of the statusline while `statuslineAllOptions` is `off`
  // (SPEC-010 R9.7, DEC-152). A row whose option the project settings or the local settings set
  // gets one sentence in its help text (R9.8). An error passes the row through.
  on("config.describe", ($, e, next) => {
    let row = e;
    try {
      row = describeStatuslineConfigRow($, e, options);
    } catch (error) {
      $.ui.log(`statusline config row: ${String(error)}`, { to: "debug" });
    }
    return next(row);
  });
  // `session.measure` carries the context and the usage limits after each turn: they go into the
  // session value (SPEC-010 R16.3). The session-end message (R8) has its check after each turn
  // here, beside the check of the `turn.step` hook above. A compaction makes the message ready
  // again.
  on("session.measure", async ($, e, next) => {
    try {
      noteStatuslineMeasure($, e, options);
    } catch (error) {
      $.ui.log(`statusline measure: ${String(error)}`, { to: "debug" });
    }
    try {
      await checkStatuslineSessionEnd($, options, e.context);
    } catch (error) {
      $.ui.log(`statusline session-end message: ${String(error)}`, { to: "debug" });
    }
    return next(e);
  });
  // After a compaction of the main conversation the token count of the session value is absent
  // (SPEC-010 R16.5), and the flag of the session-end message changes (R8.4).
  on("session.compact", ($, e, next) => noteStatuslineCompaction($, e, () => next(e), options));
}
