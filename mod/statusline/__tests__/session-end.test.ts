import { describe, expect, test } from "bun:test";
import path from "node:path";

import {
  checkSessionEnd,
  isSessionEndMessageOn,
  noteCompaction,
  sessionEndText,
} from "../session-end";
import type { FlagRead, SessionEndCalls, SessionEndFlag } from "../session-end";

// SPEC-010 R8: the session-end message. The mod checks the context tokens after a response of a
// turn and after each turn. At the level critical it sends the text of DEC-177 one time, as a
// note with no name. A flag in `$.state` with `lasts: "transcript"` keeps "sent"; a compaction
// makes the message ready again.

type Api = SessionEndCalls & {
  /** The texts that `$.session.append` got. */
  readonly notes: string[];
  readonly logs: string[];
  /** Each call by name, in order. */
  readonly calls: string[];
  flag: FlagRead;
  claudeCode: string | undefined;
  failAppend: boolean;
  /** A flag value whose write fails. */
  refusedWrite: SessionEndFlag | undefined;
  /** Writes that another check makes just before each of the next writes of this one. */
  otherWrites: SessionEndFlag[];
};

function standInApi(claudeCode = "2.1.335"): Api {
  const api: Api = {
    notes: [],
    logs: [],
    calls: [],
    flag: { version: 0 },
    claudeCode,
    failAppend: false,
    refusedWrite: undefined,
    otherWrites: [],
    version: () => {
      api.calls.push("version");
      return Promise.resolve(api.claudeCode);
    },
    readFlag: () => {
      api.calls.push("readFlag");
      return Promise.resolve(api.flag);
    },
    writeFlag: (value: SessionEndFlag, ifVersion: number) => {
      api.calls.push(`writeFlag ${JSON.stringify(value)}`);
      if (value === api.refusedWrite) {
        return Promise.reject(new Error("write refused"));
      }
      const other = api.otherWrites.shift();
      if (other !== undefined) {
        api.flag = { value: other, version: api.flag.version + 1 };
      }
      if (ifVersion !== api.flag.version) {
        return Promise.resolve({ isSet: false, version: api.flag.version });
      }
      api.flag = { value, version: api.flag.version + 1 };
      return Promise.resolve({ isSet: true, version: api.flag.version });
    },
    append: (text: string) => {
      api.calls.push("append");
      if (api.failAppend) {
        return Promise.reject(new Error("refused"));
      }
      api.notes.push(text);
      return Promise.resolve();
    },
    log: (text: string) => {
      api.logs.push(text);
    },
  };
  return api;
}

const ON = { statusline: "on" } as const;
const LARGE = 1_000_000;

/** The text block of DEC-177, as Peter decided it. */
async function decisionText(): Promise<string> {
  const file = path.join(
    import.meta.dir,
    "../../../docs/decisions/DEC-177-session-end-note-names-the-critical-limit.md",
  );
  const record = await Bun.file(file).text();
  const match = /```text\n(?<text>[\s\S]*?)\n```/u.exec(record);
  if (match?.groups?.text === undefined) {
    throw new Error("DEC-177 has no text block");
  }
  return match.groups.text;
}

describe("the text of the session-end message (R8.3)", () => {
  test("equals DEC-177 with {used}, {window} and {limit} filled", async () => {
    const decided = await decisionText();
    const expected = decided
      .replace("{used}", "412,345")
      .replace("{window}", "1,000,000")
      .replace("{limit}", "400,000");
    expect(sessionEndText(412_345, LARGE, 400_000)).toBe(expected);
  });

  test("gives a small count with no separator", () => {
    expect(sessionEndText(950, 1000, 800)).toStartWith(
      "The context of this session is at its critical level: 950 of 1,000 tokens are used. The critical limit of this session is 800 tokens.",
    );
  });
});

describe("the switches (R8.1, DEC-145)", () => {
  test("the message is on only while statusline and statuslineSessionEndMessage are on", () => {
    expect(isSessionEndMessageOn({})).toBe(false);
    expect(isSessionEndMessageOn(ON)).toBe(true);
    expect(isSessionEndMessageOn({ ...ON, statuslineSessionEndMessage: "off" })).toBe(false);
    expect(isSessionEndMessageOn({ statusline: "off", statuslineSessionEndMessage: "on" })).toBe(
      false,
    );
  });

  test("with statusline off, no note goes and no call is made", async () => {
    const api = standInApi();
    await checkSessionEnd(
      api,
      { statuslineSessionEndMessage: "on" },
      { tokens: 900_000, window: LARGE },
    );
    await noteCompaction(api, { statuslineSessionEndMessage: "on" }, 900_000);
    expect(api.notes).toEqual([]);
    expect(api.calls).toEqual([]);
  });

  test("with statuslineSessionEndMessage off, no note goes and no call is made", async () => {
    const api = standInApi();
    const options = { ...ON, statuslineSessionEndMessage: "off" };
    await checkSessionEnd(api, options, { tokens: 900_000, window: LARGE });
    await noteCompaction(api, options, 900_000);
    expect(api.notes).toEqual([]);
    expect(api.calls).toEqual([]);
  });
});

describe("the check (R8.2)", () => {
  test("sends the note one time when the context gets to critical", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 399_999, window: LARGE });
    expect(api.notes).toEqual([]);
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    await checkSessionEnd(api, ON, { tokens: 450_000, window: LARGE });
    await checkSessionEnd(api, ON, { tokens: 120_000, window: LARGE });
    await checkSessionEnd(api, ON, { tokens: 500_000, window: LARGE });
    expect(api.notes).toEqual([sessionEndText(400_000, LARGE, 400_000)]);
    expect(api.flag.value).toBe("sent");
  });

  test("uses the critical limit of R3.2 for a small window", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 159_999, window: 200_000 });
    expect(api.notes).toEqual([]);
    await checkSessionEnd(api, ON, { tokens: 160_000, window: 200_000 });
    expect(api.notes).toEqual([sessionEndText(160_000, 200_000, 160_000)]);
  });

  test("uses the limits of the options", async () => {
    const api = standInApi();
    const options = { ...ON, statuslineContextLargeWindowCriticalTokens: 300_000 };
    await checkSessionEnd(api, options, { tokens: 300_000, window: LARGE });
    expect(api.notes).toEqual([sessionEndText(300_000, LARGE, 300_000)]);
  });

  test("sends the note also in screen reader mode: no call reads that mode (DEC-161)", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    expect(api.notes).toHaveLength(1);
    expect(api.calls).toEqual(["readFlag", "version", 'writeFlag "sent"', "append"]);
  });

  test("before the first answer, with no tokens, makes no call", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { window: LARGE });
    expect(api.calls).toEqual([]);
  });

  test("below critical makes no call", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 10, window: LARGE });
    expect(api.calls).toEqual([]);
  });

  test("two checks at one time send one note: the flag is written with ifVersion", async () => {
    const api = standInApi();
    await Promise.all([
      checkSessionEnd(api, ON, { tokens: 410_000, window: LARGE }),
      checkSessionEnd(api, ON, { tokens: 420_000, window: LARGE }),
    ]);
    expect(api.notes).toHaveLength(1);
  });

  test("a failed append goes to the debug log, and a later check sends the note", async () => {
    const api = standInApi();
    api.failAppend = true;
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    expect(api.notes).toEqual([]);
    expect(api.logs).toEqual(["statusline session-end message: Error: refused"]);
    expect(api.flag.value).toBe("open");
    api.failAppend = false;
    await checkSessionEnd(api, ON, { tokens: 410_000, window: LARGE });
    expect(api.notes).toEqual([sessionEndText(410_000, LARGE, 400_000)]);
  });

  test("a failed append and a failed write back both go to the debug log", async () => {
    const api = standInApi();
    api.failAppend = true;
    api.refusedWrite = "open";
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    expect(api.logs).toEqual([
      "statusline session-end message: Error: refused",
      "statusline session-end message: Error: write refused",
    ]);
  });
});

describe("the version gate (R1.2, agent's choice 23)", () => {
  test("below 2.1.335 no note goes and no flag is written (DEC-218)", async () => {
    const api = standInApi("2.1.334");
    await checkSessionEnd(api, ON, { tokens: 900_000, window: LARGE });
    await noteCompaction(api, ON, 900_000);
    expect(api.notes).toEqual([]);
    expect(api.calls.filter((call) => call.startsWith("writeFlag"))).toEqual([]);
  });

  test("with an unknown version the note goes (agent's choice 2)", async () => {
    const api = standInApi();
    api.claudeCode = undefined;
    await checkSessionEnd(api, ON, { tokens: 900_000, window: LARGE });
    expect(api.notes).toHaveLength(1);
  });
});

describe("a compaction (R8.4, DEC-144)", () => {
  test("the note goes again when critical comes again after a compaction", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    await noteCompaction(api, ON, 400_000);
    expect(api.flag.value).toEqual({ compactedAtTokens: 400_000 });
    await checkSessionEnd(api, ON, { tokens: 30_000, window: LARGE });
    await checkSessionEnd(api, ON, { tokens: 430_000, window: LARGE });
    expect(api.notes).toEqual([
      sessionEndText(400_000, LARGE, 400_000),
      sessionEndText(430_000, LARGE, 400_000),
    ]);
  });

  test("the figures of before the compaction send no note", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    await noteCompaction(api, ON, 400_000);
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    expect(api.notes).toHaveLength(1);
  });

  test("a compaction that leaves the context critical sends the note with the next figures", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 190_000, window: 200_000 });
    await noteCompaction(api, ON, 190_000);
    await checkSessionEnd(api, ON, { tokens: 165_000, window: 200_000 });
    expect(api.notes).toEqual([
      sessionEndText(190_000, 200_000, 160_000),
      sessionEndText(165_000, 200_000, 160_000),
    ]);
  });

  test("a compaction with no figures makes the message ready at once", async () => {
    const api = standInApi();
    await checkSessionEnd(api, ON, { tokens: 400_000, window: LARGE });
    await noteCompaction(api, ON);
    expect(api.flag.value).toBe("open");
  });

  test("a write of another check during the compaction does not keep the flag sent", async () => {
    const api = standInApi();
    api.otherWrites = ["sent"];
    await noteCompaction(api, ON, 400_000);
    expect(api.flag.value).toEqual({ compactedAtTokens: 400_000 });
  });

  test("a compaction whose write misses each time goes to the debug log", async () => {
    const api = standInApi();
    api.otherWrites = ["sent", "sent", "sent"];
    await noteCompaction(api, ON, 400_000);
    expect(api.flag.value).toBe("sent");
    expect(api.logs).toEqual(["statusline compaction: the flag changed during each of 3 writes"]);
  });
});
