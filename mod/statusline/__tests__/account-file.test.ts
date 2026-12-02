import { describe, expect, test } from "bun:test";

import {
  freshFigures,
  isAskDue,
  parseAccountFile,
  serializeAccountFile,
  withAsked,
  withOutcome,
} from "../account-file";

// The rules come from SPEC-010 R6.3, R6.5 and R6.6, DEC-156 and DEC-157, not from the code.

const empty = { usage: {}, credits: {} };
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
      usage: { askedAt: 10, waitUntil: 20, answeredAt: 11, figures: { fiveHour: 12 } },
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

  test("a time ahead of the clock does not stop the asks, so a clock set back cannot block them", () => {
    const ahead = { usage: { askedAt: T0 + 2 * HOUR, waitUntil: T0 + 3 * HOUR }, credits: {} };
    expect(isAskDue(ahead, "usage", T0)).toBe(true);
  });

  test("an answer saves its time and figures beside the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    const answered = withOutcome(asked, "usage", { kind: "answered", figures: { a: 1 } }, T0 + 1);
    expect(answered.usage).toEqual({ askedAt: T0, answeredAt: T0 + 1, figures: { a: 1 } });
  });

  test("a failed request changes nothing but the time of the ask", () => {
    const asked = withAsked(empty, "usage", T0);
    expect(withOutcome(asked, "usage", { kind: "failed" }, T0 + 1)).toEqual(asked);
  });

  test("an older answer does not replace a newer one", () => {
    const newer = withOutcome(empty, "usage", { kind: "answered", figures: { a: 2 } }, T0 + 10);
    const older = withOutcome(newer, "usage", { kind: "answered", figures: { a: 1 } }, T0);
    expect(older.usage.figures).toEqual({ a: 2 });
  });
});

describe("the age limits (R6.6, DEC-157)", () => {
  const answered = withOutcome(
    withOutcome(empty, "usage", { kind: "answered", figures: { u: 1 } }, T0),
    "credits",
    { kind: "answered", figures: { c: 1 } },
    T0,
  );

  test("saved usage figures show for 9 hours", () => {
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR - 1)).toEqual({ u: 1 });
    expect(freshFigures(answered, "usage", T0 + 9 * HOUR)).toBeUndefined();
  });

  test("saved credits amounts show for 2 hours", () => {
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR - 1)).toEqual({ c: 1 });
    expect(freshFigures(answered, "credits", T0 + 2 * HOUR)).toBeUndefined();
  });

  test("no answer gives no figures", () => {
    expect(freshFigures(empty, "usage", T0)).toBeUndefined();
  });

  test("an answer time ahead of the clock gives no figures, because its age is not known", () => {
    expect(freshFigures(answered, "usage", T0 - 1)).toBeUndefined();
  });

  test("a refusal keeps the saved figures until their age limit", () => {
    const refused = withOutcome(answered, "credits", { kind: "refused" }, T0 + HOUR);
    expect(freshFigures(refused, "credits", T0 + HOUR + 1)).toEqual({ c: 1 });
  });
});
