import { describe, expect, test } from "bun:test";

import type { AccountAddress, AccountFileCalls, AskOutcome, FileStat } from "../account-file";
import {
  accountFileAt,
  accountFilePath,
  claimAsk,
  freshFigures,
  isAskDue,
  parseAccountFile,
  readAccountData,
  recordOutcome,
  serializeAccountFile,
  withAsked,
  withOutcome,
} from "../account-file";

// The rules come from SPEC-010 R6.3, R6.5 and R6.6, DEC-156 and DEC-157, not from the code.

const empty = { usage: {}, credits: {} };

// Made-up figures in the form of the file.
const usageA = { sevenDay: { percentUsed: 12 }, models: [] };
const usageB = { sevenDay: { percentUsed: 34 }, models: [] };
const creditsA = { leftUsd: 7 };
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const T0 = Date.UTC(2026, 11, 1, 12);

describe("an absent, empty, part-written or unreadable file reads as empty (R6.5)", () => {
  const cases: [string, string | undefined][] = [
    ["an absent file", undefined],
    ["an empty file", ""],
    ["a part-written file", '{"usage":{"askedAt":1700000000000,"answ'],
    ["a file that is not JSON", "not json"],
    ["a JSON value that is not an object", "[1,2]"],
    ["JSON null", "null"],
  ];
  for (const [name, text] of cases) {
    test(`${name} reads as empty`, () => {
      expect(parseAccountFile(text)).toEqual(empty);
    });
  }

  test("a time that is not a number reads as absent", () => {
    const text = JSON.stringify({ usage: { askedAt: "soon", waitUntil: null }, credits: 3 });
    expect(parseAccountFile(text)).toEqual(empty);
  });

  test("figures that are not an object read as absent, with their answer time", () => {
    const text = JSON.stringify({ usage: { answeredAt: 5, figures: [1] } });
    expect(parseAccountFile(text)).toEqual(empty);
  });
});

describe("the file form (R6.5)", () => {
  test("a written file reads back the same", () => {
    const data = {
      usage: { askedAt: 10, waitUntil: 20, answeredAt: 11, figures: usageA },
      credits: { askedAt: 30 },
    };
    expect(parseAccountFile(serializeAccountFile(data))).toEqual(data);
  });

  test("a write keeps only the times and the figures, so no id, token or handle stays", () => {
    const text = JSON.stringify({
      organizationUuid: "00000000-0000-4000-8000-000000000003",
      handle: "opaque",
      usage: { askedAt: 10, token: "secret" },
      credits: {},
    });
    const written = serializeAccountFile(parseAccountFile(text));
    expect(JSON.parse(written)).toEqual({ usage: { askedAt: 10 }, credits: {} });
  });
});

function readBack(text: object) {
  return parseAccountFile(JSON.stringify(text));
}

describe("the figures form: the file keeps only the figures that the pills use (R6.5)", () => {
  const usage = {
    fiveHour: { percentUsed: 41.5, resetsAt: "2026-12-01T17:00:00.000Z" },
    sevenDay: { percentUsed: 12 },
    allModels: { percentUsed: 12, resetsAt: "2026-12-05T10:00:00.000Z" },
    models: [{ modelName: "Fable", percentUsed: 30, resetsAt: "2026-12-05T10:00:00.000Z" }],
    extraUsage: { enabled: true, usedUsd: 12.5, monthlyLimitUsd: 100 },
    creditsLeftUsd: 40,
  };
  const credits = { leftUsd: 40, autoReloadUsd: 25 };

  test("usage figures and credits figures read back the same", () => {
    const data = readBack({
      usage: { answeredAt: 1, figures: usage },
      credits: { answeredAt: 2, figures: credits },
    });
    expect(data.usage.figures).toEqual(usage);
    expect(data.credits.figures).toEqual(credits);
  });

  test("a key that is not a figure goes, so no token, handle or id stays", () => {
    const data = readBack({
      usage: {
        answeredAt: 1,
        figures: { ...usage, organizationUuid: "00000000-0000-4000-8000-000000000003" },
      },
      credits: { answeredAt: 2, figures: { ...credits, handle: "opaque", token: "secret" } },
    });
    expect(data.usage.figures).toEqual(usage);
    expect(data.credits.figures).toEqual(credits);
  });

  test("a limit with no finite percent reads as absent", () => {
    const data = readBack({
      usage: {
        answeredAt: 1,
        figures: {
          fiveHour: { percentUsed: "41" },
          sevenDay: { percentUsed: null },
          models: [{ modelName: "Fable", percentUsed: Number.NaN }],
        },
      },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("a reset time that is not a time reads as absent; the limit stays", () => {
    const data = readBack({
      usage: { answeredAt: 1, figures: { sevenDay: { percentUsed: 5, resetsAt: "soon" } } },
    });
    expect(data.usage.figures).toEqual({ sevenDay: { percentUsed: 5 }, models: [] });
  });

  test("a model limit with no model name and no model id reads as absent", () => {
    const data = readBack({
      usage: { answeredAt: 1, figures: { models: [{ percentUsed: 5 }, { modelId: 7 }] } },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("credits figures with no amount left read as absent, with their answer time", () => {
    const data = readBack({ credits: { answeredAt: 2, figures: { autoReloadUsd: 25 } } });
    expect(data.credits).toEqual({});
  });

  test("extra usage with no switch reads as absent", () => {
    const data = readBack({
      usage: { answeredAt: 1, figures: { models: [], extraUsage: { usedUsd: 3 } } },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });

  test("a long text in a model limit reads as absent", () => {
    const data = readBack({
      usage: {
        answeredAt: 1,
        figures: { models: [{ modelName: "x".repeat(500), percentUsed: 5 }] },
      },
    });
    expect(data.usage.figures).toEqual({ models: [] });
  });
});

describe("the rates (R6.3, DEC-156)", () => {
  test("an address that no session asked yet is due", () => {
    expect(isAskDue(empty, "usage", T0)).toBe(true);
    expect(isAskDue(empty, "credits", T0)).toBe(true);
  });

  test("the usage address is due again 30 minutes after the last ask, not before", () => {
    const data = withAsked(empty, "usage", T0);
    expect(isAskDue(data, "usage", T0 + 30 * MINUTE - 1)).toBe(false);
    expect(isAskDue(data, "usage", T0 + 30 * MINUTE)).toBe(true);
  });

  test("the credits address is due again 5 minutes after the last ask, not before", () => {
    const data = withAsked(empty, "credits", T0);
    expect(isAskDue(data, "credits", T0 + 5 * MINUTE - 1)).toBe(false);
    expect(isAskDue(data, "credits", T0 + 5 * MINUTE)).toBe(true);
  });

  test("each address has its own time", () => {
    const data = withAsked(empty, "usage", T0);
    expect(isAskDue(data, "credits", T0)).toBe(true);
  });

  test("after a status 429 the address waits 1 hour, the other address does not", () => {
    const data = withOutcome(withAsked(empty, "credits", T0), "credits", { kind: "refused" }, T0);
    expect(isAskDue(data, "credits", T0 + HOUR - 1)).toBe(false);
    expect(isAskDue(data, "credits", T0 + HOUR)).toBe(true);
    expect(isAskDue(data, "usage", T0)).toBe(true);
  });

  test("an ask a little ahead of the clock is real: another session wrote it a moment later", () => {
    const data = withAsked(empty, "usage", T0 + 5);
    expect(isAskDue(data, "usage", T0)).toBe(false);
    expect(isAskDue(data, "usage", T0 + 5 - 30 * MINUTE)).toBe(false);
  });

  test("an ask more than one interval ahead of the clock is not real", () => {
    const data = withAsked(empty, "credits", T0 + 5 * MINUTE + 1);
    expect(isAskDue(data, "credits", T0)).toBe(true);
  });

  test("a wait counts up to 1 hour ahead of the clock, not more", () => {
    expect(isAskDue({ usage: { waitUntil: T0 + HOUR }, credits: {} }, "usage", T0)).toBe(false);
    expect(isAskDue({ usage: { waitUntil: T0 + HOUR + 1 }, credits: {} }, "usage", T0)).toBe(true);
  });

  test("a time ahead of the clock does not stop the asks, so a clock set back cannot block them", () => {
    const ahead = { usage: { askedAt: T0 + 2 * HOUR, waitUntil: T0 + 3 * HOUR }, credits: {} };
    expect(isAskDue(ahead, "usage", T0)).toBe(true);
  });

  test("an answer saves its time and figures beside the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    const answered = withOutcome(asked, "usage", { kind: "answered", figures: usageA }, T0 + 1);
    expect(answered.usage).toEqual({ askedAt: T0, answeredAt: T0 + 1, figures: usageA });
  });

  test("a failed request changes nothing but the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    expect(withOutcome(asked, "usage", { kind: "failed" }, T0 + 1)).toEqual(asked);
  });

  test("an answer time ahead of the clock does not block a new answer", () => {
    const ahead = { usage: { answeredAt: T0 + 1000 * HOUR, figures: usageB }, credits: {} };
    const answered = withOutcome(ahead, "usage", { kind: "answered", figures: usageA }, T0);
    expect(freshFigures(answered, "usage", T0)).toEqual(usageA);
  });
});

describe("the age limits (R6.6, DEC-157)", () => {
  const answered = withOutcome(
    withOutcome(empty, "usage", { kind: "answered", figures: usageA }, T0),
    "credits",
    { kind: "answered", figures: creditsA },
    T0,
  );

  test("saved usage figures show for 9 hours", () => {
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR - 1)).toEqual(usageA);
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR)).toBeUndefined();
  });

  test("saved credits amounts show for 2 hours", () => {
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR - 1)).toEqual(creditsA);
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR)).toBeUndefined();
  });

  test("no answer gives no figures", () => {
    expect(freshFigures(empty, "usage", T0)).toBeUndefined();
  });

  test("an answer a little ahead of the clock is new: another session wrote it a moment later", () => {
    expect(freshFigures(answered, "usage", T0 - 1)).toEqual(usageA);
  });

  test("an answer more than one interval ahead of the clock gives no figures", () => {
    expect(freshFigures(answered, "credits", T0 - 5 * MINUTE - 1)).toBeUndefined();
    expect(freshFigures(answered, "usage", T0 - 30 * MINUTE - 1)).toBeUndefined();
  });

  test("a refusal keeps the saved figures until their age limit", () => {
    const refused = withOutcome(answered, "credits", { kind: "refused" }, T0 + HOUR);
    expect(freshFigures(refused, "credits", T0 + HOUR + 1)).toEqual(creditsA);
  });
});

const PATH = "/data/statusline-account.json";

/**
 * A stand-in for the file calls of `$.fs`, with the `ifVersion` rule of the type file of 2.1.334:
 * a write lands only while the file stands at the given version, 0 while absent. Each call waits
 * one turn, so sessions that run at one time read before any of them writes.
 */
class StandInFile implements AccountFileCalls {
  text: string | undefined;
  version = 0;
  writes = 0;

  async stat(path: string): Promise<FileStat> {
    await Promise.resolve();
    expect(path).toBe(PATH);
    if (this.text === undefined) {
      throw new Error("ENOENT");
    }
    return { kind: "file", version: this.version };
  }

  async read(path: string): Promise<string> {
    await Promise.resolve();
    expect(path).toBe(PATH);
    if (this.text === undefined) {
      throw new Error("ENOENT");
    }
    return this.text;
  }

  async write(
    path: string,
    data: string,
    options: { ifVersion: number },
  ): Promise<{ isSet: boolean }> {
    await Promise.resolve();
    expect(path).toBe(PATH);
    if (options.ifVersion !== this.version) {
      return { isSet: false };
    }
    this.text = data;
    this.version += 1;
    this.writes += 1;
    return { isSet: true };
  }
}

type Server = (address: AccountAddress, now: number) => AskOutcome;

const answers: Server = (address) =>
  address === "usage"
    ? { kind: "answered", figures: usageA }
    : { kind: "answered", figures: creditsA };

/**
 * Runs `sessions` sessions of one config folder for `minutes`, each trying each address once a
 * minute, all at one time. Returns the times of the asks that went out, in minutes.
 */
async function runSessions(
  sessions: number,
  minutes: number,
  server: Server,
): Promise<Record<AccountAddress, number[]>> {
  const file = new StandInFile();
  const asks: Record<AccountAddress, number[]> = { usage: [], credits: [] };
  const ports = Array.from({ length: sessions }, () => accountFileAt(file, PATH));
  for (let minute = 0; minute < minutes; minute += 1) {
    const now = T0 + minute * MINUTE;
    const tries = ports.flatMap((port) =>
      (["usage", "credits"] as const).map(async (address) => {
        if (await claimAsk(port, address, now)) {
          asks[address].push(minute);
          await recordOutcome(port, address, server(address, now), now);
        }
      }),
    );
    await Promise.all(tries);
  }
  return asks;
}

function every(step: number, until: number): number[] {
  return Array.from({ length: Math.ceil(until / step) }, (_, index) => index * step);
}

describe("4 sessions of one config folder share the rates (R6.3, R6.5)", () => {
  test("the usage address gets one ask each 30 minutes and the credits address one each 5", async () => {
    const asks = await runSessions(4, 180, answers);
    expect(asks.usage).toEqual(every(30, 180));
    expect(asks.credits).toEqual(every(5, 180));
  });

  test("after a status 429 the usage address waits 1 hour, then the rate holds again", async () => {
    const refuseFirst: Server = (address, now) =>
      address === "usage" && now === T0 ? { kind: "refused" } : answers(address, now);
    const asks = await runSessions(4, 180, refuseFirst);
    expect(asks.usage).toEqual([0, 60, 90, 120, 150]);
    expect(asks.credits).toEqual(every(5, 180));
  });

  test("an address that refuses each time gets one ask each hour; the other keeps its rate", async () => {
    const refuseCredits: Server = (address, now) =>
      address === "credits" ? { kind: "refused" } : answers(address, now);
    const asks = await runSessions(4, 180, refuseCredits);
    expect(asks.credits).toEqual([0, 60, 120]);
    expect(asks.usage).toEqual(every(30, 180));
  });

  test("a failed request keeps the rate: the next ask comes at the next interval", async () => {
    const asks = await runSessions(4, 60, () => ({ kind: "failed" }));
    expect(asks.usage).toEqual([0, 30]);
  });

  test("four sessions that try at one time give one ask: the others miss the write and read again", async () => {
    const file = new StandInFile();
    const ports = Array.from({ length: 4 }, () => accountFileAt(file, PATH));
    const claims = await Promise.all(ports.map((port) => claimAsk(port, "usage", T0)));
    expect(claims.filter(Boolean)).toHaveLength(1);
    expect(file.writes).toBe(1);
  });

  test("a session whose clock is a moment behind the claim of another session does not ask", async () => {
    const file = new StandInFile();
    expect(await claimAsk(accountFileAt(file, PATH), "usage", T0 + 5)).toBe(true);
    expect(await claimAsk(accountFileAt(file, PATH), "usage", T0)).toBe(false);
  });

  test("an outcome keeps what another session wrote after the claim", async () => {
    const file = new StandInFile();
    const first = accountFileAt(file, PATH);
    const second = accountFileAt(file, PATH);
    expect(await claimAsk(first, "usage", T0)).toBe(true);
    expect(await claimAsk(second, "credits", T0 + 1)).toBe(true);
    await recordOutcome(first, "usage", { kind: "answered", figures: usageA }, T0 + 2);
    const data = parseAccountFile(file.text);
    expect(data.credits.askedAt).toBe(T0 + 1);
    expect(data.usage).toEqual({ askedAt: T0, answeredAt: T0 + 2, figures: usageA });
  });

  test("a new session reads the answer of another session, within the age limit", async () => {
    const file = new StandInFile();
    const first = accountFileAt(file, PATH);
    await claimAsk(first, "credits", T0);
    await recordOutcome(first, "credits", { kind: "answered", figures: creditsA }, T0);
    const data = await readAccountData(accountFileAt(file, PATH));
    expect(freshFigures(data, "credits", T0 + MINUTE)).toEqual(creditsA);
  });
});

describe("the place of the file (R6.5)", () => {
  test("the file is statusline-account.json in the data folder of the plugin", () => {
    expect(accountFilePath("/c/plugins/data/brain-acmelabs")).toBe(
      "/c/plugins/data/brain-acmelabs/statusline-account.json",
    );
    expect(accountFilePath("/c/plugins/data/brain-acmelabs/")).toBe(
      "/c/plugins/data/brain-acmelabs/statusline-account.json",
    );
  });

  test("with no data folder there is no file", () => {
    expect(accountFilePath()).toBeUndefined();
    expect(accountFilePath("")).toBeUndefined();
  });
});

describe("the file calls (R6.5)", () => {
  function callsWith(overrides: Partial<AccountFileCalls>): AccountFileCalls {
    const file = new StandInFile();
    file.text = serializeAccountFile({ usage: { askedAt: T0 }, credits: {} });
    file.version = 4;
    return {
      stat: overrides.stat ?? ((path) => file.stat(path)),
      read: overrides.read ?? ((path) => file.read(path)),
      write: overrides.write ?? ((path, data, options) => file.write(path, data, options)),
    };
  }

  test("an absent file reads as empty at version 0, so the first write creates it", async () => {
    const file = new StandInFile();
    expect(await accountFileAt(file, PATH).read()).toEqual({ data: empty, version: 0 });
    expect(await claimAsk(accountFileAt(file, PATH), "usage", T0)).toBe(true);
    expect(parseAccountFile(file.text).usage.askedAt).toBe(T0);
  });

  test("a file that is there but cannot be stated gives no ask: the write at 0 misses", async () => {
    const calls = callsWith({ stat: () => Promise.reject(new Error("EIO")) });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
  });

  test("an unreadable file reads as empty at its version, so a write replaces it", async () => {
    const calls = callsWith({ read: () => Promise.reject(new Error("EACCES")) });
    expect(await accountFileAt(calls, PATH).read()).toEqual({ data: empty, version: 4 });
  });

  test("a part-written file reads as empty at its version", async () => {
    const calls = callsWith({ read: () => Promise.resolve('{"usage":{"ask') });
    expect(await accountFileAt(calls, PATH).read()).toEqual({ data: empty, version: 4 });
  });

  test("with no version to write at, the session neither writes nor asks", async () => {
    let writes = 0;
    const calls = callsWith({
      stat: () => Promise.resolve({ kind: "file" }),
      write: () => {
        writes += 1;
        return Promise.resolve({ isSet: true });
      },
    });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
    expect(writes).toBe(0);
  });

  test("a folder at the path gives no ask", async () => {
    const calls = callsWith({ stat: () => Promise.resolve({ kind: "dir", version: 2 }) });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
  });

  test("a write that answers nothing, as on 2.1.332 and older, gives no ask", async () => {
    const calls = callsWith({ write: () => Promise.resolve() });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
  });

  test("a write that rejects gives no ask", async () => {
    const calls = callsWith({ write: () => Promise.reject(new Error("ELOCKED")) });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
  });

  test("a write that misses each time gives up after a few reads, with no ask", async () => {
    let reads = 0;
    const calls = callsWith({
      read: () => {
        reads += 1;
        return Promise.resolve("");
      },
      write: () => Promise.resolve({ isSet: false }),
    });
    expect(await claimAsk(accountFileAt(calls, PATH), "credits", T0)).toBe(false);
    expect(reads).toBe(3);
  });
});
