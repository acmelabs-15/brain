import { describe, expect, test } from "bun:test";

import { standInHost } from "../state-stand-in";

// The stand-in for the state values and the store of the mods API (SPEC-010 R16.13): the rules of
// Claude Code that R16 rests on (RES-307 and RES-308). The two state values that the mod has
// before R16 are the examples.

const CUT = { plugin: "brain", key: "statuslineSessionDirectoryCut" };
const FLAG = { plugin: "brain", key: "statuslineSessionEnd" };

describe("the state values of the stand-in", () => {
  test("a value that is not written reads as absent at version 0", async () => {
    const host = standInHost();

    expect(await host.state.get(CUT)).toEqual({ value: undefined, version: 0 });
  });

  test("each write gives its value the next version", async () => {
    const host = standInHost();

    expect(await host.state.set(CUT, "on")).toEqual({ isSet: true, version: 1 });
    expect(await host.state.set(CUT, "off")).toEqual({ isSet: true, version: 2 });
    expect(await host.state.set(FLAG, "open", { lasts: "transcript" })).toEqual({
      isSet: true,
      version: 1,
    });

    expect(await host.state.get(CUT)).toEqual({ value: "off", version: 2 });
    expect(await host.state.get(FLAG)).toEqual({ value: "open", version: 1 });
  });

  test("a write with a wrong ifVersion gives isSet false and changes nothing", async () => {
    const host = standInHost();
    await host.state.set(FLAG, "open", { lasts: "transcript" });

    expect(await host.state.set(FLAG, "sent", { ifVersion: 0, lasts: "transcript" })).toEqual({
      isSet: false,
      version: 1,
    });
    expect(await host.state.get(FLAG)).toEqual({ value: "open", version: 1 });

    expect(await host.state.set(FLAG, "sent", { ifVersion: 1, lasts: "transcript" })).toEqual({
      isSet: true,
      version: 2,
    });
  });
});
