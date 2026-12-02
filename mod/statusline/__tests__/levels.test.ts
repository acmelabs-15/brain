import { describe, expect, test } from "bun:test";

import { contextLevel, usageCreditsLevel, usageLevel } from "../levels";

// The expected levels come from the table of DEC-138, from SPEC-010 R3 and from the script
// (`~/.claude/statusline.ts`: a limit counts from its value on), not from the rule of the code.

const defaultLimits = {
  largeWindowWarningTokens: 200_000,
  largeWindowCriticalTokens: 400_000,
  smallWindowWarningPercent: 50,
  smallWindowCriticalPercent: 80,
};

describe("the level of the context pill with the default limits (the table of DEC-138)", () => {
  // Each row: the context window, the first token count at warning, the first at critical.
  const table = [
    [100_000, 50_000, 80_000],
    [200_000, 100_000, 160_000],
    [300_000, 150_000, 240_000],
    [400_000, 200_000, 320_000],
    [500_000, 200_000, 400_000],
    [1_000_000, 200_000, 400_000],
  ] as const;

  for (const [window, warningFrom, criticalFrom] of table) {
    test(`a window of ${window / 1000}K has warning from ${warningFrom / 1000}K and critical from ${criticalFrom / 1000}K`, () => {
      expect(contextLevel(0, window, defaultLimits)).toBe("good");
      expect(contextLevel(warningFrom - 1, window, defaultLimits)).toBe("good");
      expect(contextLevel(warningFrom, window, defaultLimits)).toBe("warning");
      expect(contextLevel(criticalFrom - 1, window, defaultLimits)).toBe("warning");
      expect(contextLevel(criticalFrom, window, defaultLimits)).toBe("critical");
      expect(contextLevel(window, window, defaultLimits)).toBe("critical");
    });
  }
});

describe("the level of the context pill with changed limits", () => {
  // Warning at 100K tokens or 60 % of the window; critical at 300K tokens or 90 % of the window.
  const limits = {
    largeWindowWarningTokens: 100_000,
    largeWindowCriticalTokens: 300_000,
    smallWindowWarningPercent: 60,
    smallWindowCriticalPercent: 90,
  };
  const table = [
    [100_000, 60_000, 90_000],
    [200_000, 100_000, 180_000],
    [300_000, 100_000, 270_000],
    [400_000, 100_000, 300_000],
    [1_000_000, 100_000, 300_000],
  ] as const;

  for (const [window, warningFrom, criticalFrom] of table) {
    test(`a window of ${window / 1000}K has warning from ${warningFrom / 1000}K and critical from ${criticalFrom / 1000}K`, () => {
      expect(contextLevel(warningFrom - 1, window, limits)).toBe("good");
      expect(contextLevel(warningFrom, window, limits)).toBe("warning");
      expect(contextLevel(criticalFrom - 1, window, limits)).toBe("warning");
      expect(contextLevel(criticalFrom, window, limits)).toBe("critical");
    });
  }

  test("a warning limit above the critical limit takes the critical value (R3.5)", () => {
    // Critical at 10 % of a 1M window is 100K; warning at 200K tokens is above it.
    const low = { ...defaultLimits, smallWindowCriticalPercent: 10 };
    expect(contextLevel(99_999, 1_000_000, low)).toBe("good");
    expect(contextLevel(100_000, 1_000_000, low)).toBe("critical");
  });

  test("a window that is not a positive number leaves only the token limits", () => {
    expect(contextLevel(199_999, 0, defaultLimits)).toBe("good");
    expect(contextLevel(200_000, 0, defaultLimits)).toBe("warning");
    expect(contextLevel(400_000, Number.NaN, defaultLimits)).toBe("critical");
  });
});

describe("the level of a usage pill (R3.3)", () => {
  test("is warning from the warning limit, 75 % by default", () => {
    expect(usageLevel(0, 75)).toBe("good");
    expect(usageLevel(74.9, 75)).toBe("good");
    expect(usageLevel(75, 75)).toBe("warning");
  });

  test("is never critical", () => {
    expect(usageLevel(100, 75)).toBe("warning");
    expect(usageLevel(150, 75)).toBe("warning");
  });

  test("follows a changed warning limit", () => {
    expect(usageLevel(49, 50)).toBe("good");
    expect(usageLevel(50, 50)).toBe("warning");
  });
});

describe("the level of the usage credits pill (R3.4)", () => {
  const limits = { warningPercent: 75, criticalPercent: 90 };

  test("is warning from 75 % and critical from 90 % of the money that the account can spend", () => {
    expect(usageCreditsLevel(0, limits)).toBe("good");
    expect(usageCreditsLevel(74.9, limits)).toBe("good");
    expect(usageCreditsLevel(75, limits)).toBe("warning");
    expect(usageCreditsLevel(89.9, limits)).toBe("warning");
    expect(usageCreditsLevel(90, limits)).toBe("critical");
    expect(usageCreditsLevel(100, limits)).toBe("critical");
  });

  test("goes from good to critical when the warning limit is above the critical limit", () => {
    const crossed = { warningPercent: 95, criticalPercent: 80 };
    expect(usageCreditsLevel(79, crossed)).toBe("good");
    expect(usageCreditsLevel(80, crossed)).toBe("critical");
  });
});
