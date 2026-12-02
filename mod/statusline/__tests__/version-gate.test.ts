import { describe, expect, test } from "bun:test";

import { meetsVersionGate } from "../version-gate";

// The rule comes from SPEC-010 R1.2 and the agent's choices 2 and 23 (DEC-147, RES-295).

describe("the one version gate of the statusline (R1.2)", () => {
  test("2.1.334 and newer pass", () => {
    for (const version of ["2.1.334", "2.1.335", "2.2.0", "3.0.0", "2.1.1000"]) {
      expect(meetsVersionGate(version)).toBe(true);
    }
  });

  test("older versions do not pass, because there `$.fs.write` ignores `ifVersion`", () => {
    for (const version of ["2.1.333", "2.1.332", "2.1.330", "2.0.999", "1.9.400"]) {
      expect(meetsVersionGate(version)).toBe(false);
    }
  });

  test("a development build counts as the release that it is built from", () => {
    expect(meetsVersionGate("2.1.334-dev.20261201.t101500.sha1a2b3c4")).toBe(true);
    expect(meetsVersionGate("2.1.333-dev")).toBe(false);
  });

  test("an unknown version passes (agent's choice 2)", () => {
    expect(meetsVersionGate()).toBe(true);
    expect(meetsVersionGate("")).toBe(true);
    expect(meetsVersionGate("next")).toBe(true);
  });
});
