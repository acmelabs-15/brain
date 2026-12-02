import { describe, expect, test } from "bun:test";

import { contextLimits, numberValue, usageCreditsLimits } from "../values";

// The expected values come from SPEC-010 R3.5 and from the defaults of DEC-165 (75, 90, 200000,
// 400000, 50, 80), not from the rule of the code.

describe("a number option (R3.5)", () => {
  test("gives its value when the value makes sense", () => {
    expect(
      numberValue({ statuslineUsage5hWarningPercent: 60 }, "statuslineUsage5hWarningPercent"),
    ).toBe(60);
    expect(
      numberValue({ statuslineUsage5hWarningPercent: 0 }, "statuslineUsage5hWarningPercent"),
    ).toBe(0);
    expect(
      numberValue({ statuslineUsage5hWarningPercent: 2.5 }, "statuslineUsage5hWarningPercent"),
    ).toBe(2.5);
  });

  test("gives the default when the value is absent", () => {
    expect(numberValue({}, "statuslineUsage7dWarningPercent")).toBe(75);
    expect(numberValue({}, "statuslineContextLargeWindowCriticalTokens")).toBe(400_000);
  });

  test("gives the default for a number that is not finite", () => {
    const key = "statuslineUsageSpendWarningPercent";
    expect(numberValue({ [key]: Number.NaN }, key)).toBe(75);
    expect(numberValue({ [key]: Number.POSITIVE_INFINITY }, key)).toBe(75);
    expect(numberValue({ [key]: Number.NEGATIVE_INFINITY }, key)).toBe(75);
  });

  test("gives the default for a number below 0", () => {
    const key = "statuslineContextLargeWindowWarningTokens";
    expect(numberValue({ [key]: -1 }, key)).toBe(200_000);
    expect(numberValue({ [key]: -0.5 }, key)).toBe(200_000);
  });

  test("gives the default for a value that is not a number", () => {
    const key = "statuslineUsageCreditsCriticalPercent";
    expect(numberValue({ [key]: "80" }, key)).toBe(90);
    expect(numberValue({ [key]: "" }, key)).toBe(90);
    expect(numberValue({ [key]: null }, key)).toBe(90);
  });

  test("gives 100 for a percent above 100", () => {
    const key = "statuslineContextSmallWindowCriticalPercent";
    expect(numberValue({ [key]: 150 }, key)).toBe(100);
    expect(numberValue({ [key]: 100.5 }, key)).toBe(100);
  });

  test("keeps a token count above 100", () => {
    const key = "statuslineContextLargeWindowCriticalTokens";
    expect(numberValue({ [key]: 5_000_000 }, key)).toBe(5_000_000);
  });

  test("stops on a key that is not a number option of the table", () => {
    expect(() => numberValue({}, "statuslineNoSuchKey")).toThrow("statuslineNoSuchKey");
    expect(() => numberValue({}, "statuslineContextLabel")).toThrow("statuslineContextLabel");
  });
});

describe("the limits of the context pill (R3.2, R3.5)", () => {
  test("are the defaults of DEC-138 with no option set", () => {
    expect(contextLimits({})).toEqual({
      largeWindowWarningTokens: 200_000,
      largeWindowCriticalTokens: 400_000,
      smallWindowWarningPercent: 50,
      smallWindowCriticalPercent: 80,
    });
  });

  test("take the option values that make sense", () => {
    expect(
      contextLimits({
        statuslineContextLargeWindowWarningTokens: 100_000,
        statuslineContextLargeWindowCriticalTokens: 300_000,
        statuslineContextSmallWindowWarningPercent: 60,
        statuslineContextSmallWindowCriticalPercent: 90,
      }),
    ).toEqual({
      largeWindowWarningTokens: 100_000,
      largeWindowCriticalTokens: 300_000,
      smallWindowWarningPercent: 60,
      smallWindowCriticalPercent: 90,
    });
  });

  test("give a warning limit above its critical limit the critical value", () => {
    expect(
      contextLimits({
        statuslineContextLargeWindowWarningTokens: 500_000,
        statuslineContextSmallWindowWarningPercent: 120,
      }),
    ).toEqual({
      largeWindowWarningTokens: 400_000,
      largeWindowCriticalTokens: 400_000,
      smallWindowWarningPercent: 80,
      smallWindowCriticalPercent: 80,
    });
  });

  test("give each wrong number its default", () => {
    expect(
      contextLimits({
        statuslineContextLargeWindowWarningTokens: -1,
        statuslineContextLargeWindowCriticalTokens: Number.NaN,
        statuslineContextSmallWindowWarningPercent: Number.POSITIVE_INFINITY,
        statuslineContextSmallWindowCriticalPercent: -80,
      }),
    ).toEqual({
      largeWindowWarningTokens: 200_000,
      largeWindowCriticalTokens: 400_000,
      smallWindowWarningPercent: 50,
      smallWindowCriticalPercent: 80,
    });
  });
});

describe("the limits of the usage credits pill (R3.4, R3.5)", () => {
  test("are warning 75 and critical 90 with no option set", () => {
    expect(usageCreditsLimits({})).toEqual({ warningPercent: 75, criticalPercent: 90 });
  });

  test("give a warning limit above its critical limit the critical value", () => {
    expect(
      usageCreditsLimits({
        statuslineUsageCreditsWarningPercent: 95,
        statuslineUsageCreditsCriticalPercent: 80,
      }),
    ).toEqual({ warningPercent: 80, criticalPercent: 80 });
  });

  test("give a percent above 100 the value 100 and a wrong number its default", () => {
    expect(
      usageCreditsLimits({
        statuslineUsageCreditsWarningPercent: -3,
        statuslineUsageCreditsCriticalPercent: 250,
      }),
    ).toEqual({ warningPercent: 75, criticalPercent: 100 });
  });
});
