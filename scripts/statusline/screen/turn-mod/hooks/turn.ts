// The turn mod: a test mod that only the screen test loads, beside the Brain plugin. It is not a
// part of the shipped mod. It answers each step of a turn itself and never calls `next`, so the
// bottom of the chain, which sends the request to the model, does not run: "yielding without
// `next` answers alone" (the type file of 2.1.334, `StreamHook`). RES-285 used a test mod of this
// kind.
//
// The first step of each turn asks for one Bash call. With no allow rule, Claude Code opens its
// permission dialog for it (RES-285 part 4). Each later step ends the turn with a text.
import type { Register } from "claude-code";

/**
 * The command of the Bash call: the screen test finds it in the dialog. It writes a file, because
 * Claude Code runs a read-only command such as `echo` with no dialog (2.1.334). The plan closes
 * the dialog with Esc, so the command does not run.
 */
const command = "touch brain-screen-dialog";

export const register: Register = (on) => {
  on("turn.step", async function* answer(_$, e) {
    if (e.index === 0) {
      const input = { command, description: "Screen test of the Brain statusline" };
      yield { kind: "tool", index: 0, id: `toolu_brain_screen_${e.turnId}`, name: "Bash" };
      yield { kind: "input", index: 0, json: JSON.stringify(input) };
      yield { kind: "stop", stopReason: "tool_use", usage: null };
      return {
        turnId: e.turnId,
        index: e.index,
        answer: "",
        toolUses: [{ name: "Bash", input }],
        stopReason: "tool_use",
        usage: null,
      };
    }
    const text = "brain-screen-turn-done";
    yield { kind: "text", index: 0, text };
    yield { kind: "stop", stopReason: "end_turn", usage: null };
    return {
      turnId: e.turnId,
      index: e.index,
      answer: text,
      toolUses: [],
      stopReason: "end_turn",
      usage: null,
    };
  });
};
