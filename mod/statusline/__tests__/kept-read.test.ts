import { describe, expect, test } from "bun:test";

import { keptRead, newKeptRead } from "../kept-read";

// A read that the draw keeps (SPEC-010 R2.1, R6): the slow facts and the account facts use it.
// `account-facts.test.ts` and `draw.test.ts` have the rules of when a read runs; these cases are
// the reads that fail.

const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
const EVERY = { everyMs: 60_000 };

/** The end of a read that runs beside a draw. */
const readEnds = (): Promise<void> => Bun.sleep(1);

/** A read that gives the answers of a list in their order; an `Error` in the list rejects. */
function readOf(answers: readonly (string | Error)[]): () => Promise<{ readonly text: string }> {
  let reads = 0;
  return () => {
    const answer = answers[reads];
    reads += 1;
    if (answer === undefined || answer instanceof Error) {
      return Promise.reject(answer ?? new Error("no answer left"));
    }
    return Promise.resolve({ text: answer });
  };
}

describe("a kept read whose read rejects", () => {
  test("the first read rejects: the call rejects, and the next call reads again", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    const read = readOf([new Error("busy"), "second"]);
    await expect(keptRead(kept, read, { now: NOW, ...EVERY })).rejects.toThrow("busy");
    await readEnds();
    expect(kept.reading).toBeUndefined();
    expect(await keptRead(kept, read, { now: NOW + 1000, ...EVERY })).toEqual({ text: "second" });
  });

  test("a read beside the draws rejects: the last answer stays, and the next read runs", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    const read = readOf(["first", new Error("busy"), "third"]);
    expect(await keptRead(kept, read, { now: NOW, ...EVERY })).toEqual({ text: "first" });
    // One period later a read is due. It rejects beside the draw.
    expect(await keptRead(kept, read, { now: NOW + 60_000, ...EVERY })).toEqual({ text: "first" });
    await readEnds();
    expect(kept.reading).toBeUndefined();
    expect(kept.latest).toEqual({ text: "first" });
    // One more period later the next read runs, and the call after it has the new answer.
    await keptRead(kept, read, { now: NOW + 120_000, ...EVERY });
    await readEnds();
    expect(await keptRead(kept, read, { now: NOW + 121_000, ...EVERY })).toEqual({ text: "third" });
  });

  test("a read that throws at once does not stop the next read", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    let reads = 0;
    const read = (): Promise<{ readonly text: string }> => {
      reads += 1;
      if (reads === 1) {
        throw new Error("thrown at once");
      }
      return Promise.resolve({ text: "second" });
    };
    await expect(keptRead(kept, read, { now: NOW, ...EVERY })).rejects.toThrow("thrown at once");
    await readEnds();
    expect(kept.reading).toBeUndefined();
    expect(await keptRead(kept, read, { now: NOW + 1000, ...EVERY })).toEqual({ text: "second" });
  });
});

describe("a kept read", () => {
  test("gives a read the answer of the read before", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    const seen: (string | undefined)[] = [];
    const read = (previous?: { readonly text: string }): Promise<{ readonly text: string }> => {
      seen.push(previous?.text);
      return Promise.resolve({ text: `read ${seen.length}` });
    };
    await keptRead(kept, read, { now: NOW, ...EVERY });
    await keptRead(kept, read, { now: NOW + 60_000, ...EVERY });
    await readEnds();
    expect(seen).toEqual([undefined, "read 1"]);
  });

  test("reads again before the period ends after `stale` is set", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    const read = readOf(["first", "second"]);
    await keptRead(kept, read, { now: NOW, ...EVERY });
    kept.stale = true;
    await keptRead(kept, read, { now: NOW + 1000, ...EVERY });
    await readEnds();
    expect(await keptRead(kept, read, { now: NOW + 2000, ...EVERY })).toEqual({ text: "second" });
  });

  test("clears `stale` when the read starts", async () => {
    const kept = newKeptRead<{ readonly text: string }>();
    const read = readOf(["first", "second"]);
    await keptRead(kept, read, { now: NOW, ...EVERY });
    kept.stale = true;
    await keptRead(kept, read, { now: NOW + 1000, ...EVERY });
    expect(kept.stale).toBe(false);
  });
});
