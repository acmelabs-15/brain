import { describe, expect, test } from "bun:test";

import { effortLevel } from "../effort";

// The expected values come from SPEC-010 R2.3, DEC-151 and DEC-187 (the order of the chain, the
// strict pattern `^(.+) with (low|medium|high|xhigh|max) effort$` and the last step `medium`), and
// from the texts that RES-272 saw on Claude Code 2.1.334 ("Haiku 5.5 with low effort",
// `modelSettings` with `effortLevel`).

const modelId = "claude-haiku-5-5";
// The saved effort level is not `medium`, so that a test can tell it from the last step.
const saved = { [modelId]: { effortLevel: "xhigh" } };

describe("the effort chain (DEC-151, DEC-187)", () => {
  test("the value of turn.step wins over each other source", () => {
    expect(
      effortLevel(
        {
          turnStep: { effort: "high" },
          welcomeText: "Haiku 5.5 with low effort",
          savedSettings: saved,
        },
        modelId,
      ),
    ).toBe("high");
  });

  test("a turn.step with no effort is a model with no effort: no effort segment", () => {
    expect(
      effortLevel(
        { turnStep: {}, welcomeText: "Haiku 5.5 with low effort", savedSettings: saved },
        modelId,
      ),
    ).toBeUndefined();
  });

  test("before the first turn, the Welcome text that matches the strict pattern", () => {
    for (const level of ["low", "medium", "high", "xhigh", "max"]) {
      expect(
        effortLevel(
          { welcomeText: `Sonnet 5.5 with ${level} effort`, savedSettings: saved },
          modelId,
        ),
      ).toBe(level);
    }
  });

  test("a Welcome text that does not match goes to the saved setting", () => {
    for (const welcomeText of [
      "Haiku 5.5",
      "Haiku 5.5 with ultra effort",
      "Haiku 5.5 with Low effort",
      "Haiku 5.5 with low effort.",
      "Haiku 5.5 with low effort level",
      " with low effort",
      "Haiku 5.5 using low effort",
      "",
    ]) {
      expect(effortLevel({ welcomeText, savedSettings: saved }, modelId)).toBe("xhigh");
    }
  });

  test("with no Welcome text, the saved setting of the model", () => {
    expect(effortLevel({ savedSettings: saved }, modelId)).toBe("xhigh");
  });

  test("a saved setting of another model, or of a wrong shape, goes to medium", () => {
    for (const savedSettings of [
      { "claude-sonnet-5-5": { effortLevel: "high" } },
      { [modelId]: { effortLevel: 3 } },
      { [modelId]: { effortLevel: "" } },
      { [modelId]: "high" },
      { [modelId]: null },
      "high",
      null,
      undefined,
      [],
    ]) {
      expect(effortLevel({ savedSettings }, modelId)).toBe("medium");
    }
  });

  test("with no model id the saved setting is not read: medium", () => {
    expect(effortLevel({ savedSettings: saved })).toBe("medium");
  });

  test("before the first turn, with no Welcome text and no saved effort level: medium", () => {
    expect(effortLevel({}, modelId)).toBe("medium");
  });

  test("a Welcome text that does not match, with no saved effort level: medium", () => {
    expect(effortLevel({ welcomeText: "Haiku 5.5" }, modelId)).toBe("medium");
  });
});
