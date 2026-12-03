import { describe, expect, test } from "bun:test";

import { runAction } from "../../../../mod/statusline/actions";
import { loadFocusState } from "../focus-file";
import { focusSessionOf, focusStandIn } from "../focus-stand-in";
import { standInHost } from "../state-stand-in";

// The stand-in for the mods API in the replay of the focus reference (SPEC-010 R15.11): it
// records each call of an action and changes no session, as the prototype only logged its calls.

const SESSION = { model: "opus", fastRow: true, directory: "/work/proj" };

describe("focusStandIn", () => {
  test("records each call of an action with its arguments, in the order of the calls", async () => {
    const standIn = focusStandIn(SESSION);

    // An action of the mod, run as `api.ts` runs it: the stand-in is the `ActionCalls` of the mod.
    await runAction(standIn, { call: "config.set", key: "model", value: "haiku" });
    await runAction(standIn, { call: "command.run", command: "effort", args: "max" });
    await runAction(standIn, { call: "config.set", key: "fast", value: true });
    await runAction(standIn, { call: "process.run", argv: ["/usr/bin/open", "/work/proj"] });
    await runAction(standIn, {
      call: "process.run",
      argv: ["/usr/bin/open", "-a", "Cursor", "/work/proj"],
    });
    await runAction(standIn, { call: "ui.copy", text: "/work/proj" });
    await runAction(standIn, {
      call: "state.set",
      key: "statuslineSessionDirectoryCut",
      value: "off",
    });

    expect(standIn.calls).toEqual([
      { call: "config.set", args: [{ key: "model", value: "haiku" }] },
      { call: "command.run", args: [{ command: "effort", args: "max" }] },
      { call: "config.set", args: [{ key: "fast", value: true }] },
      { call: "process.run", args: [["/usr/bin/open", "/work/proj"]] },
      { call: "process.run", args: [["/usr/bin/open", "-a", "Cursor", "/work/proj"]] },
      { call: "ui.copy", args: [{ text: "/work/proj" }] },
      {
        call: "state.set",
        args: [{ plugin: "brain", key: "statuslineSessionDirectoryCut" }, "off"],
      },
    ]);
  });

  test("changes no session: the config rows stay as they were after each call", async () => {
    const standIn = focusStandIn(SESSION);
    const before = await standIn.config.list();

    await standIn.setConfig({ key: "fast", value: true });
    await standIn.setConfig({ key: "model", value: "haiku" });
    await standIn.runEffortCommand("low");

    expect(before).toEqual([{ key: "fast", value: false }]);
    expect(await standIn.config.list()).toEqual(before);
    expect(standIn.session).toEqual(SESSION);
  });

  test("has the state values of its host, and the action of the key `t` writes none of them", async () => {
    const host = standInHost();
    const standIn = focusStandIn(SESSION, host);

    await standIn.setSessionDirectoryCut("off");

    expect(standIn.host).toBe(host);
    expect(
      await standIn.host.state.get({ plugin: "brain", key: "statuslineSessionDirectoryCut" }),
    ).toEqual({ value: undefined, version: 0 });
  });

  test("has no fast row for a session with none", async () => {
    const standIn = focusStandIn({ ...SESSION, fastRow: false });

    expect(await standIn.config.list()).toEqual([]);
  });

  test("answers each call as a call that worked", async () => {
    const standIn = focusStandIn(SESSION);

    expect(await standIn.run(["/usr/bin/open", "/work/proj"])).toEqual({
      exitCode: 0,
      stderr: "",
    });
    expect(await standIn.copy({ text: "/work/proj" })).toEqual({ isCopied: true });
  });

  test("keeps a recorded call as it was when the caller changes its argument later", async () => {
    const standIn = focusStandIn(SESSION);
    const argv = ["/usr/bin/open", "/work/proj"];

    await standIn.run(argv);
    argv.push("more");

    expect(standIn.calls).toEqual([
      { call: "process.run", args: [["/usr/bin/open", "/work/proj"]] },
    ]);
  });
});

describe("focusSessionOf", () => {
  test("gives the session of a state of the reference, with its directory below a given root", () => {
    const state = loadFocusState("haiku-full-210x60-01-idle");

    expect(focusSessionOf(state, "/work")).toEqual({
      model: "haiku",
      fastRow: true,
      directory: "/work/proj",
    });
    expect(focusSessionOf(loadFocusState("nofast-full-210x60-01-idle"), "/work").fastRow).toBe(
      false,
    );
  });
});
