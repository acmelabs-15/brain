import { describe, expect, test } from "bun:test";

import { standInHost } from "../state-stand-in";
import type { StandInHost, StandInSite } from "../state-stand-in";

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

/** A site whose render hook reads the cut and gives it as its tree, or `absent`. */
function cutSite(host: StandInHost): StandInSite<string> {
  return host.site(async () => {
    const { value } = await host.state.get<string>(CUT);
    return value ?? "absent";
  });
}

describe("a draw of the stand-in", () => {
  test("a write is refused while a draw runs, and it lands after the draw", async () => {
    const host = standInHost();
    const site = host.site(async () => {
      await host.state.set(CUT, "on");
      return "tree";
    });

    await expect(site.draw()).rejects.toThrow(
      "state.set: denied: it was made while ui.render is being dispatched",
    );
    expect(await host.state.get(CUT)).toEqual({ value: undefined, version: 0 });

    expect(await host.state.set(CUT, "on")).toEqual({ isSet: true, version: 1 });
  });

  test("a write of a value that a draw read runs that draw again, also for an equal value", async () => {
    const host = standInHost();
    const site = cutSite(host);
    await site.draw();

    await host.state.set(CUT, "on");
    await host.settle();
    expect(site.trees).toEqual(["absent", "on"]);

    await host.state.set(CUT, "on");
    await host.settle();
    expect(site.trees).toEqual(["absent", "on", "on"]);
  });

  test("a write of a value that the draw did not read runs no draw", async () => {
    const host = standInHost();
    const site = cutSite(host);
    await site.draw();

    await host.state.set(FLAG, "open", { lasts: "transcript" });
    await host.settle();

    expect(site.trees).toEqual(["absent"]);
  });
});

describe("a stand-in /clear and a stand-in reload", () => {
  test("a /clear removes each state value, with no `lasts` and with `lasts`", async () => {
    const host = standInHost();
    await host.state.set(CUT, "on");
    await host.state.set(FLAG, "open", { lasts: "transcript" });

    host.clear();

    expect(await host.state.get(CUT)).toEqual({ value: undefined, version: 0 });
    expect(await host.state.get(FLAG)).toEqual({ value: undefined, version: 0 });
  });

  test("a reload keeps each state value at its version and gives the mod a new memory", async () => {
    const host = standInHost({ memory: () => ({ draws: 0 }) });
    await host.state.set(CUT, "on");
    await host.state.set(CUT, "off");
    host.memory.draws = 3;

    host.reload();

    expect(await host.state.get(CUT)).toEqual({ value: "off", version: 2 });
    expect(host.memory).toEqual({ draws: 0 });
  });
});

describe("the store of the stand-in", () => {
  test("has a version for each key: a claim with ifVersion 0 lands one time", async () => {
    const { store } = standInHost();

    expect(await store.get("statuslineAccount")).toEqual({ value: undefined, version: 0 });
    expect(await store.set("statuslineAccount", { askedAt: 1 }, { ifVersion: 0 })).toEqual({
      isSet: true,
      version: 1,
    });
    expect(await store.set("statuslineAccount", { askedAt: 2 }, { ifVersion: 0 })).toEqual({
      isSet: false,
      version: 1,
    });
    expect(await store.set("statuslinePullRequests", {})).toEqual({ isSet: true, version: 1 });

    expect(await store.get("statuslineAccount")).toEqual({ value: { askedAt: 1 }, version: 1 });
  });

  test("stays through a session end: a second session on the store reads the value, and no state value", async () => {
    const first = standInHost();
    await first.store.set("statuslineAccount", { askedAt: 1 });
    await first.state.set(CUT, "on");

    const second = standInHost({ store: first.store });

    expect(await second.store.get("statuslineAccount")).toEqual({
      value: { askedAt: 1 },
      version: 1,
    });
    expect(await second.state.get(CUT)).toEqual({ value: undefined, version: 0 });
  });
});
