import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import { accountAtom, directoryCutAtom, hostAtom, repoAtom, sessionAtom } from "../atoms";
import type { HostValue } from "../atoms";
import { newDrawState } from "../draw";
import { readGit } from "../git";
import { readRepoPullRequest } from "../pull-request";
import { readGates, readSession, startValues } from "../session-read";
import {
  ACCOUNT_CALLS,
  ON,
  RESET_5H,
  RESET_7D,
  ROOT,
  readValues,
  standIn,
  typicalFacts,
} from "./draw-stand-in";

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
        version: "2.1.335",
        platform: "macos",
        testDialog: true,
        reducedMotion: false,
      },
      version: 1,
    });
  });

  test("reads the setting of reduced motion at each gate read, and writes it into the host value and into the facts of the focus (R16.3, DEC-209)", async () => {
    const calls = standIn();
    const memory = newDrawState();
    await readValues(calls, memory, ON);
    const before = await calls.host.state.get<HostValue>(hostAtom.ref);

    // The person turns on "Reduce motion" in `/config`: the setting `prefersReducedMotion`.
    calls.facts = { ...calls.facts, reducedMotion: true };
    await readGates(memory, calls, ON);

    const after = await calls.host.state.get<HostValue>(hostAtom.ref);
    expect([before.value?.reducedMotion, after.value?.reducedMotion]).toEqual([false, true]);
    expect(memory.focus.valueFacts?.reducedMotion).toBe(true);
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

/** The value of the session for the fixed cut after a reload of the mod, for the value before it. */
async function cutAfterReload(before: "on" | "off", options: Record<string, unknown>) {
  const host = standInHost({ memory: newDrawState });
  const calls = standIn({}, typicalFacts, host);
  await startValues(host.memory, calls, options);
  // The key `t`: its action writes the value, which stays through a reload.
  await host.state.set(directoryCutAtom.ref, before);

  host.reload();
  await startValues(host.memory, calls, options);

  return host.state.get(directoryCutAtom.ref);
}

describe("the start of the two values at session.start (R16.5)", () => {
  test("a new session: each read runs one time and writes its value", async () => {
    const calls = standIn();

    await startValues(newDrawState(), calls, ON);

    // The gate read found the gates open: the session read, the git read and the account read ran.
    for (const atom of [sessionAtom, hostAtom, repoAtom, accountAtom]) {
      expect(await calls.host.state.get(atom.ref)).toMatchObject({ version: 1 });
    }
    expect(calls.asked.filter((name) => name === "session.model")).toHaveLength(1);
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

  test("a reload of the mod: a cut that the key t turned off is on at once, and a cut that it turned on stays (DEC-206)", async () => {
    // The new copy of the mod has no moment of the key, so it puts the cut back at its start.
    expect(await cutAfterReload("off", ON)).toEqual({ value: "on", version: 2 });
    expect(await cutAfterReload("on", ON)).toEqual({ value: "on", version: 1 });
    // With the option for the fixed cut off, `off` is what the option says.
    const cutOff = { ...ON, statuslineDirectoryCut: "off" };
    expect(await cutAfterReload("off", cutOff)).toEqual({ value: "off", version: 1 });
    expect(await cutAfterReload("on", cutOff)).toEqual({ value: "on", version: 1 });
  });
});

/**
 * A session with a `statusLine` command of the managed settings, after `session.start`. `setCommand` changes the setting,
 * `started` tells which reads made a call, and `rounds` counts the rounds of the account data.
 */
async function sessionWithCommand() {
  let command: unknown = { type: "command", command: "my-statusline" };
  let gitCommands = 0;
  let rounds = 0;
  const calls = standIn({
    statusLineSetting: () => Promise.resolve(command),
    run: () => {
      gitCommands += 1;
      return Promise.reject(new Error("no git in the stand-in"));
    },
    round: () => {
      rounds += 1;
      return Promise.resolve();
    },
  });
  const memory = newDrawState();
  await startValues(memory, calls, ON);
  return {
    calls,
    memory,
    rounds: () => rounds,
    setCommand: (value: unknown) => {
      command = value;
    },
    started: () => ({
      sessionRead: calls.asked.includes("session.model"),
      gitRead: calls.asked.some((name) => name.startsWith("vcs.detect")),
      pullRequestRead: gitCommands > 0,
      accountRead: calls.asked.some((name) => ACCOUNT_CALLS.includes(name)),
    }),
  };
}

/** No read but the gate read made a call. */
const NONE = { sessionRead: false, gitRead: false, pullRequestRead: false, accountRead: false };

describe("the reads and the gates of R1.2 (R16.11, agent's choice 94)", () => {
  test("while a gate is closed, only the gate read runs: no start of the timer or of an event starts another read", async () => {
    const { calls, memory, started } = await sessionWithCommand();

    // The timer and the events of the session start each read.
    await Promise.all([
      readGates(memory, calls, ON),
      readSession(memory, calls, ON),
      readGit(memory, calls, ON),
      readRepoPullRequest(memory, calls, ON),
      readAccount(memory, calls, ON),
    ]);

    expect(started()).toEqual(NONE);
    expect(await calls.host.state.get(hostAtom.ref)).toMatchObject({
      value: { commandSet: true },
      version: 1,
    });
  });

  test("when the gate read finds the gates open, each read starts at once", async () => {
    const { calls, memory, setCommand, started } = await sessionWithCommand();
    expect(started()).toEqual(NONE);

    // The person removes the command: the next gate read of the timer finds no closed gate.
    setCommand(null);
    await readGates(memory, calls, ON);
    // The gate read does not wait for the reads that it starts.
    await Bun.sleep(1);

    expect(started()).toEqual({
      sessionRead: true,
      gitRead: true,
      pullRequestRead: true,
      accountRead: true,
    });
  });
});

describe("the round of the account data and the gates of R1.2 (R16.11, agent's choice 98)", () => {
  test("while a gate is closed, the round does not run: not at the start and not at a tick of the timer", async () => {
    const { calls, memory, rounds } = await sessionWithCommand();

    // The tick of each minute starts the account read, which runs the round first.
    await readAccount(memory, calls, ON);

    expect(rounds()).toBe(0);
  });

  test("when the gate read finds the gates open, the round runs at once", async () => {
    const { calls, memory, rounds, setCommand } = await sessionWithCommand();

    // The person removes the command: the next gate read of the timer finds no closed gate.
    setCommand(null);
    await readGates(memory, calls, ON);
    // The gate read does not wait for the reads that it starts.
    await Bun.sleep(1);

    expect(rounds()).toBe(1);
  });
});
