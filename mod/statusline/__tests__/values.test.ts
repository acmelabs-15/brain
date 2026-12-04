import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseFontRecord, parseNameList } from "../icons";
import { contextLevel } from "../levels";
import { contextLimits, fixedCutOf, iconValue, numberValue, usageCreditsLimits } from "../values";

// The expected values come from SPEC-010 R3.5, R5.1, R5.3 and R5.4, from the defaults of DEC-165
// (75, 90, 200000, 400000, 50, 80, nf-md-folder_outline, nf-dev-git_branch), from the Nerd Fonts
// cheat sheet (nf-dev-git_branch is U+E725, nf-dev-git_compare is U+E728, nf-md-folder_outline
// is U+F0256) and from the copy codes of RES-291 B2, not from the rule of the code.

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

/** The value that the mod uses for a cut length that `settings.json` holds as `value`. */
function lengthOf(key: string, value: unknown): number {
  return numberValue({ [key]: value }, key);
}

describe("a cut length (R4.1, the agent's choice 25)", () => {
  // The three cut lengths of R9.1, each with the default 20 (DEC-178, DEC-179, DEC-180).
  const keys = [
    "statuslineDirectoryCutLength",
    "statuslineRepoCutLength",
    "statuslineRepoBranchCutLength",
  ] as const;

  for (const key of keys) {
    test(`${key}: gives 20 when the value is absent`, () => {
      expect(numberValue({}, key)).toBe(20);
    });

    test(`${key}: gives a whole number from 9 as it is`, () => {
      expect(lengthOf(key, 9)).toBe(9);
      expect(lengthOf(key, 30)).toBe(30);
    });

    test(`${key}: gives 9 for a number from 0 to below 9`, () => {
      expect(lengthOf(key, 0)).toBe(9);
      expect(lengthOf(key, 5)).toBe(9);
      expect(lengthOf(key, 8.9)).toBe(9);
    });

    test(`${key}: gives the default for a number that is below 0 or not finite`, () => {
      expect(lengthOf(key, -1)).toBe(20);
      expect(lengthOf(key, Number.NaN)).toBe(20);
      expect(lengthOf(key, Number.POSITIVE_INFINITY)).toBe(20);
      expect(lengthOf(key, Number.NEGATIVE_INFINITY)).toBe(20);
    });

    test(`${key}: gives the whole number below a number that is not whole`, () => {
      expect(lengthOf(key, 9.7)).toBe(9);
      expect(lengthOf(key, 20.99)).toBe(20);
    });

    test(`${key}: keeps a very large number`, () => {
      expect(lengthOf(key, 1e9)).toBe(1_000_000_000);
    });
  }
});

describe("the fixed cut that the options give a name (R4.1, R9.1)", () => {
  test("is on and 20 cells for each name with no option set", () => {
    expect(fixedCutOf({}, "statuslineDirectoryCut")).toEqual({ on: true, length: 20 });
    expect(fixedCutOf({}, "statuslineRepoCut")).toEqual({ on: true, length: 20 });
    expect(fixedCutOf({}, "statuslineRepoBranchCut")).toEqual({ on: true, length: 20 });
  });

  test("takes the switch and the length of its own name", () => {
    const options = {
      statuslineDirectoryCut: "off",
      statuslineDirectoryCutLength: 12,
      statuslineRepoCutLength: 30,
      statuslineRepoBranchCut: "off",
    };
    expect(fixedCutOf(options, "statuslineDirectoryCut")).toEqual({ on: false, length: 12 });
    expect(fixedCutOf(options, "statuslineRepoCut")).toEqual({ on: true, length: 30 });
    expect(fixedCutOf(options, "statuslineRepoBranchCut")).toEqual({ on: false, length: 20 });
  });

  test("takes on for a switch value that is not in the list", () => {
    const options = { statuslineDirectoryCut: "yes" };
    expect(fixedCutOf(options, "statuslineDirectoryCut")).toEqual({ on: true, length: 20 });
  });

  test("takes 9 for a length below 9", () => {
    const options = { statuslineDirectoryCutLength: 4 };
    expect(fixedCutOf(options, "statuslineDirectoryCut")).toEqual({ on: true, length: 9 });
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

  test("give the context pill of a 1M window its level by the option values", () => {
    // Warning 500K tokens and critical 10 %: the pill goes from good to critical at 100K.
    const limits = contextLimits({
      statuslineContextLargeWindowWarningTokens: 500_000,
      statuslineContextSmallWindowCriticalPercent: 10,
    });
    expect(contextLevel(99_999, 1_000_000, limits)).toBe("good");
    expect(contextLevel(100_000, 1_000_000, limits)).toBe("critical");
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

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

describe("an icon option (R5.1)", () => {
  test("a name and each code form of nf-dev-git_branch give the copy code U+10E725", () => {
    for (const value of ["nf-dev-git_branch", "e725", "U+E725", "0xe725"]) {
      expect(
        iconValue({ statuslineRepoIconRebase: value }, "statuslineRepoIconRebase", names),
      ).toEqual({ kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 });
    }
  });

  test("a name and each code form of nf-dev-git_compare give the copy code U+10E728", () => {
    for (const value of ["nf-dev-git_compare", "e728", "U+E728", "0xe728"]) {
      expect(
        iconValue({ statuslineRepoIconBranch: value }, "statuslineRepoIconBranch", names),
      ).toEqual({ kind: "icon", source: 0xe7_28, copy: 0x10_e7_28 });
    }
  });

  test("an icon of the md set gets its copy code from U+104000", () => {
    expect(iconValue({ statuslineModelIcon: "f0256" }, "statuslineModelIcon", names)).toEqual({
      kind: "icon",
      source: 0xf_02_56,
      copy: 0x10_42_56,
    });
  });

  test("none gives no icon", () => {
    expect(
      iconValue({ statuslineDirectoryIcon: "none" }, "statuslineDirectoryIcon", names),
    ).toEqual({
      kind: "none",
    });
  });

  test("progress gives the progress icon on a pill that can have it", () => {
    expect(
      iconValue({ statuslineContextIcon: "progress" }, "statuslineContextIcon", names),
    ).toEqual({
      kind: "progress",
    });
  });

  test("host gives the logo of the host on statuslineRepoIconMain", () => {
    expect(iconValue({ statuslineRepoIconMain: "host" }, "statuslineRepoIconMain", names)).toEqual({
      kind: "host",
    });
  });

  test("an option with no value gives its default", () => {
    expect(iconValue({}, "statuslineDirectoryIcon", names)).toEqual({
      kind: "icon",
      source: 0xf_02_56,
      copy: 0x10_42_56,
    });
    expect(iconValue({}, "statuslineUsage5hIcon", names)).toEqual({ kind: "progress" });
    expect(iconValue({}, "statuslineRepoIconMain", names)).toEqual({ kind: "host" });
    expect(iconValue({}, "statuslineModelEffortIcon", names)).toEqual({ kind: "none" });
  });

  test("stops on a key that is not an icon option of the table", () => {
    expect(() => iconValue({}, "statuslineContextLabel", names)).toThrow("statuslineContextLabel");
    expect(() => iconValue({}, "statuslineContext", names)).toThrow("statuslineContext");
  });
});

describe("an icon value that the mod cannot use gives the default of the option (R5.4)", () => {
  const branchDefault = { kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 } as const;
  const key = "statuslineRepoIconBranch";

  test("an empty text", () => {
    expect(iconValue({ [key]: "" }, key, names)).toEqual(branchDefault);
    expect(iconValue({ [key]: "  " }, key, names)).toEqual(branchDefault);
  });

  test("a name that the list does not hold", () => {
    expect(iconValue({ [key]: "nf-dev-no_such_icon" }, key, names)).toEqual(branchDefault);
  });

  test("a code that the list does not hold", () => {
    expect(iconValue({ [key]: "U+E100" }, key, names)).toEqual(branchDefault);
  });

  test("a text in no form of R5.1", () => {
    expect(iconValue({ [key]: "git" }, key, names)).toEqual(branchDefault);
  });

  test("progress on an option that does not take it", () => {
    expect(iconValue({ [key]: "progress" }, key, names)).toEqual(branchDefault);
  });

  test("host on an option that does not take it", () => {
    expect(iconValue({ [key]: "host" }, key, names)).toEqual(branchDefault);
    expect(iconValue({ statuslineContextIcon: "host" }, "statuslineContextIcon", names)).toEqual({
      kind: "progress",
    });
  });

  test("a code that the built font does not hold", () => {
    // The font holds nf-dev-git_branch (59173) and the first md icon (983041), not U+E728.
    const font = parseFontRecord(
      '{ "family": "Brain", "nerdFonts": "3.5.1", "sourceCodes": [59173, 983041] }',
    );
    expect(iconValue({ [key]: "nf-dev-git_compare" }, key, names, font)).toEqual(branchDefault);
    expect(iconValue({ [key]: "f0001" }, key, names, font)).toEqual({
      kind: "icon",
      source: 0xf_00_01,
      copy: 0x10_40_01,
    });
  });

  test("a value that is not a text", () => {
    expect(iconValue({ [key]: 5 }, key, names)).toEqual(branchDefault);
  });

  test("a code of the list that gets no copy code: U+FC000 would get U+110000", () => {
    const list = parseNameList("nf-dev-git_branch e725\nnf-md-far_icon fc000\n");
    expect(iconValue({ [key]: "nf-md-far_icon" }, key, list)).toEqual(branchDefault);
  });
});

describe("the default icon of an option", () => {
  test("gives no icon when the built font does not hold it either", () => {
    const font = parseFontRecord('{ "sourceCodes": [983041] }');
    expect(iconValue({}, "statuslineRepoIconBranch", names, font)).toEqual({ kind: "none" });
  });
});
