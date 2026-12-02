import { describe, expect, test } from "bun:test";

import { base64 } from "../picture";

// SPEC-010 R15.8: the source of an `Image` is base64 text. The item pictures of the multi select
// are compared with those of the prototype in `select.test.ts`.

describe("the base64 text of the bytes of a picture", () => {
  test("pads the text when the bytes are not a multiple of three", () => {
    const bytes = new TextEncoder().encode("Many");
    expect(base64(bytes.subarray(0, 1))).toBe("TQ==");
    expect(base64(bytes.subarray(0, 2))).toBe("TWE=");
    expect(base64(bytes.subarray(0, 3))).toBe("TWFu");
    expect(base64(bytes)).toBe("TWFueQ==");
  });
});
