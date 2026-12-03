import { describe, expect, test } from "bun:test";

import { effortLevel, savedEffort } from "../effort";

// The expected values come from SPEC-010 R2.3 and R16.9 (the newer note wins; then the variable,
// the saved setting and `medium`), from DEC-151 and DEC-187 (the strict pattern
// `^(.+) with (low|medium|high|xhigh|max) effort$` and the last step `medium`), and from the texts
// that RES-272 and RES-307 saw on Claude Code 2.1.334 ("Haiku 5.5 with low effort", "Haiku 5.5",
// `modelSettings` with `effortLevel`).

const modelId = "claude-haiku-5-5";
// Neither one is `medium`, so that a test can tell each step of the chain from the last one.
const effortVariable = "low";
const effortSaved = "xhigh";

describe("the two notes of the effort level (R2.3, R16.9)", () => {
  test("a turn.step that is the newer note wins over an older Welcome text", () => {
    expect(
      effortLevel({
        effortStep: { level: "high" },
        effortWelcome: "Haiku 5.5 with max effort",
        effortNewer: "step",
        effortVariable,
        effortSaved,
      }),
    ).toBe("high");
  });

  test("a Welcome text that is the newer note wins over an older turn.step", () => {
    expect(
      effortLevel({
        effortStep: { level: "high" },
        effortWelcome: "Haiku 5.5 with max effort",
        effortNewer: "welcome",
        effortVariable,
        effortSaved,
      }),
    ).toBe("max");
  });

  test("a newer turn.step with no effort level is a model with no effort level: no effort segment", () => {
    expect(
      effortLevel({
        effortStep: {},
        effortWelcome: "Haiku 5.5 with max effort",
        effortNewer: "step",
        effortVariable,
        effortSaved,
      }),
    ).toBeUndefined();
  });

  test("a Welcome text names an effort level when it matches the strict pattern", () => {
    for (const level of ["low", "medium", "high", "xhigh", "max"]) {
      expect(
        effortLevel({
          effortWelcome: `Sonnet 5.5 with ${level} effort`,
          effortNewer: "welcome",
          effortSaved,
        }),
      ).toBe(level);
    }
  });
});

describe("the chain after the notes (R2.3)", () => {
  test("a newer Welcome text that names no effort level goes on to the variable, and an older turn.step counts for nothing", () => {
    for (const effortWelcome of [
      "Haiku 5.5",
      "Haiku 5.5 with ultra effort",
      "Haiku 5.5 with Low effort",
      "Haiku 5.5 with low effort.",
      "Haiku 5.5 with low effort level",
      " with low effort",
      "Haiku 5.5 using low effort",
      "",
    ]) {
      expect(
        effortLevel({
          effortStep: { level: "high" },
          effortWelcome,
          effortNewer: "welcome",
          effortVariable: "max",
          effortSaved,
        }),
      ).toBe("max");
    }
  });

  test("before the first note the variable gives the effort level", () => {
    expect(effortLevel({ effortVariable, effortSaved })).toBe("low");
  });

  test("the variable counts only when it holds one of the five effort levels", () => {
    for (const level of ["low", "medium", "high", "xhigh", "max"]) {
      expect(effortLevel({ effortVariable: level, effortSaved })).toBe(level);
    }
    for (const text of ["auto", "Low", "max ", "ultra", "3", ""]) {
      expect(effortLevel({ effortVariable: text, effortSaved })).toBe("xhigh");
    }
  });

  test("with no variable the saved setting of the model gives the effort level", () => {
    expect(effortLevel({ effortWelcome: "Haiku 5.5", effortNewer: "welcome", effortSaved })).toBe(
      "xhigh",
    );
  });

  test("with no note, no variable and no saved setting: medium", () => {
    expect(effortLevel({})).toBe("medium");
    expect(effortLevel({ effortWelcome: "Haiku 5.5", effortNewer: "welcome" })).toBe("medium");
  });
});

describe("the saved effort level of a model", () => {
  test("it is effortLevel of the entry of the model in the saved settings", () => {
    expect(savedEffort({ [modelId]: { effortLevel: "xhigh" } }, modelId)).toBe("xhigh");
  });

  test("a setting of another model, or of a wrong shape, gives none", () => {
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
      expect(savedEffort(savedSettings, modelId)).toBeUndefined();
    }
  });

  test("with no model id the saved setting is not read", () => {
    // A session read whose `$.session.model()` failed has no model id.
    const session: { modelId?: string } = {};
    expect(savedEffort({ [modelId]: { effortLevel: "xhigh" } }, session.modelId)).toBeUndefined();
  });
});
