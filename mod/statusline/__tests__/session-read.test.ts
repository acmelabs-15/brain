import { describe, expect, test } from "bun:test";

import { hostAtom, sessionAtom } from "../atoms";
import { newDrawState } from "../draw";
import { readGates, readSession } from "../session-read";
import { RESET_5H, RESET_7D, ROOT, standIn, typicalFacts } from "./draw-stand-in";

// SPEC-010 R16.1 and R16.3: the session read and the gate read give the state values
// `statuslineSession` and `statuslineHost`, at seam 2: the stand-in for the mods API has the
// state values, with the rules of Claude Code (R16.13).

describe("the session read (R16.1)", () => {
  test("writes the directory, the model, fast mode, the context and the usage limits as one value", async () => {
    const calls = standIn();

    await readSession(newDrawState(), calls);

    expect(await calls.host.state.get(sessionAtom.ref)).toEqual({
      value: {
        directory: ROOT,
        modelId: "claude-fable-5-2",
        modelName: "Fable 5.2",
        effortSaved: "max",
        fast: false,
        context: { tokens: 286_000, window: 1_000_000 },
        usageLimits: [
          { kind: "five_hour", percentUsed: 42, resetsAt: RESET_5H },
          { kind: "seven_day", percentUsed: 63, resetsAt: RESET_7D },
        ],
      },
      version: 1,
    });
  });

  test("reads the model name again only at a new model id", async () => {
    let model = "claude-fable-5-2";
    const calls = standIn({ model: () => Promise.resolve(model) });
    const memory = newDrawState();
    const nameReads = (): number =>
      calls.asked.filter((name) => name === "session.usage summary").length;

    await readSession(memory, calls);
    await readSession(memory, calls);
    expect(nameReads()).toBe(1);

    model = "claude-haiku-5-5";
    await readSession(memory, calls);
    expect(nameReads()).toBe(2);
  });
});

describe("the gate read (R16.3)", () => {
  test("writes the two gates of R1.2 and the facts of the process as one value", async () => {
    const calls = standIn({}, { ...typicalFacts, testDialogVariable: "1" });

    await readGates(newDrawState(), calls);

    expect(await calls.host.state.get(hostAtom.ref)).toEqual({
      value: {
        commandSet: false,
        isScreenReader: false,
        version: "2.1.334",
        platform: "macos",
        testDialog: true,
      },
      version: 1,
    });
  });

  test("reads the version, the platform and the test dialog switch one time for each copy of the mod", async () => {
    const calls = standIn();
    const memory = newDrawState();
    const reads = (name: string): number => calls.asked.filter((asked) => asked === name).length;

    await readGates(memory, calls);
    await readGates(memory, calls);

    expect(reads("session.version")).toBe(1);
    expect(reads("session.info platform")).toBe(1);
    expect(reads("env.get BRAIN_STATUSLINE_TEST_DIALOG")).toBe(1);
    // The two gates can change, so each gate read asks for them (R16.3).
    expect(reads("settings.read statusLine")).toBe(2);
    expect(reads("session.info")).toBe(2);
  });
});
