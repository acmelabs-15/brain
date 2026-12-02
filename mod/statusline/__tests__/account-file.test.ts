import { describe, expect, test } from "bun:test";

import { parseAccountFile, serializeAccountFile } from "../account-file";

// The rules come from SPEC-010 R6.3, R6.5 and R6.6, DEC-156 and DEC-157, not from the code.

const empty = { usage: {}, credits: {} };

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
