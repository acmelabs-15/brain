import { describe, expect, test } from "bun:test";

import {
  hostAtom,
  newStateWriter,
  repoAtom,
  sessionAtom,
  writeState,
  writeStateAfterDraw,
  writeStateAgain,
} from "../atoms";
import type { HostValue } from "../atoms";
import { standIn } from "./draw-stand-in";

// The writer of the state values (SPEC-010 R16.4, agent's choices 75 and 76), at seam 2: the
// stand-in for the mods API has the state values, with the rules of Claude Code (R16.13).

/** The error text of Claude Code for a write while a render hook draws (RES-307, run s1). */
const REFUSED =
  "state.set: denied: it was made while ui.render is being dispatched, and drawing is pure (a render hook reads state and returns a tree; write from a handler such as onPress, or from another event) (host check)";

const HOST: HostValue = {
  commandSet: false,
  isScreenReader: false,
  version: "2.1.335",
  platform: "macos",
  testDialog: false,
  reducedMotion: false,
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

  test("writes a refused value again through `$.clock.after(0)`, and it lands after the draw", async () => {
    const calls = standIn();
    const writer = newStateWriter();
    const draw = Promise.withResolvers<string>();
    const drawing = calls.host.site(() => draw.promise).draw();

    await writeState(writer, calls, "statuslineHost", HOST);
    await calls.host.runTimers();
    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: undefined, version: 0 });

    draw.resolve("tree");
    await drawing;
    await calls.host.settle();

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 1 });
    expect(calls.asked).toEqual([
      "state.set statuslineHost",
      "state.set statuslineHost",
      "state.set statuslineHost",
    ]);
  });

  test("stops after 5 more refused writes, with one line in the debug log", async () => {
    const calls = standIn();
    const writer = newStateWriter();
    const draw = Promise.withResolvers<string>();
    const drawing = calls.host.site(() => draw.promise).draw();

    await writeState(writer, calls, "statuslineHost", HOST);
    for (let round = 0; round < 8; round += 1) {
      await calls.host.runTimers();
    }

    expect(calls.asked).toEqual([
      ...Array.from({ length: 6 }, () => "state.set statuslineHost"),
      `log statusline state statuslineHost: not written, Error: ${REFUSED}`,
    ]);

    // The value is not in the copy, so the next write of it goes out.
    draw.resolve("tree");
    await drawing;
    await writeState(writer, calls, "statuslineHost", HOST);

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 1 });
  });

  test("writes each value again from its copy, after a stand-in /clear", async () => {
    const calls = standIn();
    const writer = newStateWriter();
    await writeState(writer, calls, "statuslineHost", HOST);
    await writeState(writer, calls, "statuslineRepo", null);
    calls.host.clear();

    await writeStateAgain(writer, calls);

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 1 });
    expect(await calls.host.state.get(repoAtom.ref)).toEqual({ value: null, version: 1 });
    expect(await calls.host.state.get(sessionAtom.ref)).toEqual({ value: undefined, version: 0 });
  });

  test("writes a value that a draw learns after the draw, and the next draw writes nothing", async () => {
    const calls = standIn();
    const writer = newStateWriter();
    const site = calls.host.site(async () => {
      const { value } = await calls.host.state.get<HostValue>(hostAtom.ref);
      // The draw learns the value `HOST` each time.
      writeStateAfterDraw(writer, calls, "statuslineHost", HOST);
      return value?.version ?? "absent";
    });

    await site.draw();
    expect(calls.asked).toEqual([]);

    await calls.host.settle();

    expect(site.trees).toEqual(["absent", "2.1.335"]);
    expect(calls.asked).toEqual(["state.set statuslineHost"]);
    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 1 });
  });

  test("with the read of the draw, the write after the draw lands only at the version of that read, and only for a value that differs from the value read", async () => {
    const calls = standIn();
    const writer = newStateWriter();
    const newer = { ...HOST, isScreenReader: true };

    // A draw read the absent value and learned `HOST`. Before its write, a hook writes `newer`.
    const read = await calls.host.state.get<HostValue>(hostAtom.ref);
    writeStateAfterDraw(writer, calls, "statuslineHost", HOST, read);
    await calls.host.state.set(hostAtom.ref, newer);
    await calls.host.settle();
    const afterTheMiss = await calls.host.state.get<HostValue>(hostAtom.ref);

    // The next draw reads `newer`. It learns the same value, and then `HOST`.
    writeStateAfterDraw(writer, calls, "statuslineHost", { ...newer }, afterTheMiss);
    await calls.host.settle();
    const writesForTheSameValue = calls.asked.length;
    writeStateAfterDraw(writer, calls, "statuslineHost", HOST, afterTheMiss);
    await calls.host.settle();

    expect({ afterTheMiss, writesForTheSameValue }).toEqual({
      afterTheMiss: { value: newer, version: 1 },
      writesForTheSameValue: 1,
    });
    expect(await calls.host.state.get(hostAtom.ref)).toEqual({ value: HOST, version: 2 });
    expect(writer.copy.statuslineHost).toEqual(HOST);
  });
});
