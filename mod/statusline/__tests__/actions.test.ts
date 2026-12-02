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
    log: (text) => {
      asked.push(["ui.log", text]);
    },
    ...change,
  };
}

describe("runAction", () => {
  test("makes the mods API call of each action, and writes no line when the call works", async () => {
    const calls = standIn();

    await runAction(calls, { call: "ui.copy", text: "/work/proj" });
    await runAction(calls, {
      call: "state.set",
      key: "statuslineSessionDirectoryCut",
      value: "off",
    });

    expect(calls.asked).toEqual([
      ["ui.copy", { text: "/work/proj" }],
      ["state.set statuslineSessionDirectoryCut", "off"],
    ]);
  });

  test("a failed action writes one line to the debug log and does not reject (agent's choice 33)", async () => {
    const rejected = standIn({ copy: () => Promise.reject(new Error("no surface")) });
    const refused = standIn({
      copy: () => Promise.resolve({ isCopied: false, reason: "no-clipboard" }),
    });

    await runAction(rejected, { call: "ui.copy", text: "/work/proj" });
    await runAction(refused, { call: "ui.copy", text: "/work/proj" });

    expect(rejected.asked).toEqual([["ui.log", "statusline action ui.copy: Error: no surface"]]);
    expect(refused.asked).toEqual([["ui.log", "statusline action ui.copy: no-clipboard"]]);
  });
});
