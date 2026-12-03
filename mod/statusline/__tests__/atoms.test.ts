import { describe, expect, test } from "bun:test";

import { hostAtom, newStateWriter, writeState } from "../atoms";
import type { HostValue } from "../atoms";
import { standIn } from "./draw-stand-in";

// The writer of the state values (SPEC-010 R16.4, agent's choices 75 and 76), at seam 2: the
// stand-in for the mods API has the state values, with the rules of Claude Code (R16.13).

const HOST: HostValue = {
  commandSet: false,
  isScreenReader: false,
  version: "2.1.334",
  platform: "macos",
  testDialog: false,
};

describe("the writer of the state values", () => {
  test("writes only a value that differs from its copy", async () => {
    const calls = standIn();
    const writer = newStateWriter();

    await writeState(writer, calls, "statuslineHost", HOST);
    await writeState(writer, calls, "statuslineHost", { ...HOST });

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 1 });

    await writeState(writer, calls, "statuslineHost", { ...HOST, isScreenReader: true });

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({
      value: { ...HOST, isScreenReader: true },
      version: 2,
    });
  });
});
