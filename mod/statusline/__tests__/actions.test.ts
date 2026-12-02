import { describe, expect, test } from "bun:test";

import { runAction } from "../actions";
import type { ActionCalls } from "../actions";

// SPEC-010 R15.5 to R15.7: an action of a key or of a dialog is plain data, one call of the mods
// API with its arguments. `runAction` makes the call with the calls that `api.ts` gives; a test
// gives a stand-in (Testing Strategy, seam 1).

/** A stand-in for the mods API calls of the actions: each call works, and `asked` has each one. */
function standIn(change: Partial<ActionCalls> = {}): ActionCalls & { readonly asked: unknown[] } {
  const asked: unknown[] = [];
  return {
    asked,
    copy: (args) => {
      asked.push(["ui.copy", args]);
      return Promise.resolve({ isCopied: true });
    },
    setSessionDirectoryCut: (value) => {
      asked.push(["state.set statuslineSessionDirectoryCut", value]);
      return Promise.resolve({ isSet: true, version: 1 });
    },
    setConfig: (row) => {
      asked.push(["config.set", row]);
      return Promise.resolve({});
    },
    run: (argv) => {
      asked.push(["process.run", argv]);
      return Promise.resolve({ exitCode: 0, stderr: "" });
    },
    runEffortCommand: (level) => {
      asked.push(["command.run effort", level]);
      return Promise.resolve({ text: "" });
    },
    openPane: (pane) => {
      asked.push(["ui.open", pane]);
      return Promise.resolve({ isPlaced: true });
    },
    closePane: (pane) => {
      asked.push(["ui.close", pane]);
      return Promise.resolve();
    },
    log: (text) => {
      asked.push(["ui.log", text]);
    },
    ...change,
  };
}

/** The pane of a dialog, as `$.ui.open` gets it (R15.5). */
const PANE = {
  id: "brain-statusline-dialog",
  title: "Model",
  rows: 24,
  focus: true,
  closeOnEscape: true,
  holdToasts: true,
} as const;

describe("runAction", () => {
  test("makes the mods API call of each action, and writes no line when the call works", async () => {
    const calls = standIn();

    const worked = await runAction(calls, { call: "ui.copy", text: "/work/proj" });
    await runAction(calls, {
      call: "state.set",
      key: "statuslineSessionDirectoryCut",
      value: "off",
    });
    await runAction(calls, { call: "config.set", key: "fast", value: true });
    await runAction(calls, { call: "process.run", argv: ["/usr/bin/open", "/work/proj"] });
    await runAction(calls, { call: "config.set", key: "model", value: "fable" });
    await runAction(calls, { call: "command.run", command: "effort", args: "xhigh" });
    await runAction(calls, { call: "ui.open", pane: PANE });
    await runAction(calls, { call: "ui.close", id: PANE.id });

    expect(calls.asked).toEqual([
      ["ui.copy", { text: "/work/proj" }],
      ["state.set statuslineSessionDirectoryCut", "off"],
      ["config.set", { key: "fast", value: true }],
      ["process.run", ["/usr/bin/open", "/work/proj"]],
      ["config.set", { key: "model", value: "fable" }],
      ["command.run effort", "xhigh"],
      ["ui.open", PANE],
      ["ui.close", { id: "brain-statusline-dialog" }],
    ]);
    expect(worked).toBe(true);
  });

  test("a failed action writes one line to the debug log and does not reject (agent's choice 33)", async () => {
    const rejected = standIn({ copy: () => Promise.reject(new Error("no surface")) });
    const refused = standIn({
      copy: () => Promise.resolve({ isCopied: false, reason: "no-clipboard" }),
    });
    const denied = standIn({ setConfig: () => Promise.resolve({ deny: "a hook refused" }) });
    // A program that ends with an exit code other than 0, as `open` does for a missing folder.
    const exited = standIn({
      run: () => Promise.resolve({ exitCode: 1, stderr: "The file /work/proj does not exist.\n" }),
    });

    const worked = [
      await runAction(rejected, { call: "ui.copy", text: "/work/proj" }),
      await runAction(refused, { call: "ui.copy", text: "/work/proj" }),
    ];
    await runAction(denied, { call: "config.set", key: "fast", value: true });
    await runAction(exited, { call: "process.run", argv: ["/usr/bin/open", "/work/proj"] });
    // A pane that Claude Code did not draw, as with no surface that places panes.
    const notPlaced = standIn({
      openPane: () => Promise.resolve({ isPlaced: false, reason: "no surface" }),
    });
    worked.push(await runAction(notPlaced, { call: "ui.open", pane: PANE }));

    expect(worked).toEqual([false, false, false]);
    expect(notPlaced.asked).toEqual([["ui.log", "statusline action ui.open: no surface"]]);
    expect(rejected.asked).toEqual([["ui.log", "statusline action ui.copy: Error: no surface"]]);
    expect(refused.asked).toEqual([["ui.log", "statusline action ui.copy: no-clipboard"]]);
    expect(denied.asked).toEqual([["ui.log", "statusline action config.set: a hook refused"]]);
    expect(exited.asked).toEqual([
      ["ui.log", "statusline action process.run: exit code 1: The file /work/proj does not exist."],
    ]);
  });
});
