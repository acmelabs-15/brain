import { describe, expect, test } from "bun:test";

import { effortLevel } from "../effort";

// The expected values come from SPEC-010 R2.3 and DEC-151 (the order of the chain and the strict
// pattern `^(.+) with (low|medium|high|xhigh|max) effort$`), and from the texts that RES-272
// saw on Claude Code 2.1.334 ("Haiku 5.5 with low effort", `modelSettings` with `effortLevel`).

const modelId = "claude-haiku-5-5";
const saved = { [modelId]: { effortLevel: "medium" } };

describe("the effort chain (DEC-151)", () => {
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
      expect(effortLevel({ welcomeText, savedSettings: saved }, modelId)).toBe("medium");
    }
  });

  test("with no Welcome text, the saved setting of the model", () => {
    expect(effortLevel({ savedSettings: saved }, modelId)).toBe("medium");
  });

  test("a saved setting of another model, or of a wrong shape, gives no effort", () => {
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
      expect(effortLevel({ savedSettings }, modelId)).toBeUndefined();
    }
  });

  test("with no model id the saved setting gives no effort", () => {
    expect(effortLevel({ savedSettings: saved })).toBeUndefined();
  });

  test("with no source there is no effort segment", () => {
    expect(effortLevel({}, modelId)).toBeUndefined();
  });
});
