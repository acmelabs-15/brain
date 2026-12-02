import { describe, expect, test } from "bun:test";

import { runAction } from "../actions";
import type { ActionCalls } from "../actions";

// SPEC-010 R15.6 and R15.7: an action of a key or of a dialog is plain data, one call of the mods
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
    log: (text) => {
      asked.push(["ui.log", text]);
    },
    ...change,
  };
}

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

    expect(calls.asked).toEqual([
      ["ui.copy", { text: "/work/proj" }],
      ["state.set statuslineSessionDirectoryCut", "off"],
      ["config.set", { key: "fast", value: true }],
      ["process.run", ["/usr/bin/open", "/work/proj"]],
      ["config.set", { key: "model", value: "fable" }],
      ["command.run effort", "xhigh"],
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

    expect(worked).toEqual([false, false]);
    expect(rejected.asked).toEqual([["ui.log", "statusline action ui.copy: Error: no surface"]]);
    expect(refused.asked).toEqual([["ui.log", "statusline action ui.copy: no-clipboard"]]);
    expect(denied.asked).toEqual([["ui.log", "statusline action config.set: a hook refused"]]);
    expect(exited.asked).toEqual([
      ["ui.log", "statusline action process.run: exit code 1: The file /work/proj does not exist."],
    ]);
  });
});
