import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { hostAtom, sessionAtom } from "../atoms";
import type { HostValue } from "../atoms";
import { newDrawState } from "../draw";
import { readGates, readSession, startValues } from "../session-read";
import { ON, RESET_5H, RESET_7D, ROOT, standIn, typicalFacts } from "./draw-stand-in";

// SPEC-010 R16.1 and R16.3: the session read and the gate read give the state values
// `statuslineSession` and `statuslineHost`, at seam 2: the stand-in for the mods API has the
// state values, with the rules of Claude Code (R16.13).

describe("the session read (R16.1)", () => {
  test("writes the directory, the model, fast mode, the context and the usage limits as one value", async () => {
    const calls = standIn();

    await readSession(newDrawState(), calls, ON);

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

    await readSession(memory, calls, ON);
    await readSession(memory, calls, ON);
    expect(nameReads()).toBe(1);

    model = "claude-haiku-5-5";
    await readSession(memory, calls, ON);
    expect(nameReads()).toBe(2);
  });

  test("a new directory of the session starts one git read (R16.3)", async () => {
    let directory = ROOT;
    const calls = standIn({ cwd: () => Promise.resolve(directory) });
    const memory = newDrawState();
    const gitReads = (): string[] => calls.asked.filter((name) => name.startsWith("vcs.detect"));

    await readSession(memory, calls, ON);
    // The first directory of a copy of the mod starts none: `session.start` starts the git read.
    expect(gitReads()).toEqual([]);

    directory = `${ROOT}/mod`;
    await readSession(memory, calls, ON);
    await memory.repo.git.running;
    expect(gitReads()).toEqual([`vcs.detect ${ROOT}/mod`]);

    // The same directory again starts none.
    await readSession(memory, calls, ON);
    await memory.repo.git.running;
    expect(gitReads()).toHaveLength(1);
  });
});

describe("a start of a read while a read of the same value runs (R16.1)", () => {
  test("two starts make one more read after it, not two, and that read has the newer value", async () => {
    const firstAnswer = Promise.withResolvers<string>();
    let reads = 0;
    const calls = standIn({
      cwd: () => {
        reads += 1;
        return reads === 1 ? firstAnswer.promise : Promise.resolve(`${ROOT}/mod`);
      },
    });
    const memory = newDrawState();

    const running = readSession(memory, calls, ON);
    void readSession(memory, calls, ON);
    void readSession(memory, calls, ON);
    firstAnswer.resolve(ROOT);
    await running;

    // The git read of the new directory asks for the directory too (R16.3), so the count is of a
    // call that only the session read makes.
    expect(calls.asked.filter((name) => name === "session.model")).toHaveLength(2);
    expect(await calls.host.state.get(sessionAtom.ref)).toMatchObject({
      value: { directory: `${ROOT}/mod` },
      version: 2,
    });
  });
});

describe("the gate read (R16.3)", () => {
  test("writes the two gates of R1.2 and the facts of the process as one value", async () => {
    const calls = standIn({}, { ...typicalFacts, testDialogVariable: "1" });

    await readGates(newDrawState(), calls, ON);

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

    await readGates(memory, calls, ON);
    await readGates(memory, calls, ON);

    expect(reads("session.version")).toBe(1);
    expect(reads("session.info platform")).toBe(1);
    expect(reads("env.get BRAIN_STATUSLINE_TEST_DIALOG")).toBe(1);
    // The two gates can change, so each gate read asks for them (R16.3).
    expect(reads("settings.read statusLine")).toBe(2);
    expect(reads("session.info")).toBe(2);
  });
});

describe("the start of the two values at session.start (R16.5)", () => {
  test("a new session: each read runs one time and writes its value", async () => {
    const calls = standIn();

    await startValues(newDrawState(), calls, ON);

    expect(await calls.host.state.get(sessionAtom.ref)).toMatchObject({ version: 1 });
    expect(await calls.host.state.get(hostAtom.ref)).toMatchObject({ version: 1 });
    expect(calls.asked.filter((name) => name === "session.cwd")).toHaveLength(1);
    expect(calls.asked.filter((name) => name === "settings.read statusLine")).toHaveLength(1);
  });

  test("a reload of the mod: the new copy takes each value into its writer's copy, then writes only what differs", async () => {
    const host = standInHost({ memory: newDrawState });
    const calls = standIn({}, typicalFacts, host);
    await startValues(host.memory, calls, ON);
    const { value: hostValue } = await host.state.get<HostValue>(hostAtom.ref);

    host.reload();
    calls.facts = { ...typicalFacts, fast: true };
    await startValues(host.memory, calls, ON);

    // Fast mode changed in the time of the reload: the session value is written one more time.
    expect(await host.state.get(sessionAtom.ref)).toMatchObject({
      value: { fast: true },
      version: 2,
    });
    // The host value is as it was: the new copy has it in its writer's copy and writes nothing.
    expect(await host.state.get(hostAtom.ref)).toEqual({ value: hostValue, version: 1 });
    expect(host.memory.writer.copy.statuslineHost).toEqual(hostValue);
  });
});
