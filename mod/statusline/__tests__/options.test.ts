// The option table against DEC-165, DEC-152, DEC-172, DEC-178 to DEC-180 and R9 of SPEC-010. Each
// expected value is a literal from those records, not a value that the table computes.
import { describe, expect, test } from "bun:test";

import { leastCutLength, statuslineOptions } from "../options";

const keys = statuslineOptions.map((each) => each.key);

function option(key: string) {
  const found = statuslineOptions.find((each) => each.key === key);
  if (found === undefined) {
    throw new Error(`no option ${key}`);
  }
  return found;
}

function count(kind: string): number {
  return statuslineOptions.filter((each) => each.kind === kind).length;
}

/** The keys of the free-text options that take the value form `form`, in table order. */
function takes(form: string): string[] {
  return statuslineOptions
    .filter((each) => each.kind === "text" && (each.values as readonly string[]).includes(form))
    .map((each) => each.key);
}

describe("the option table", () => {
  test("has the 85 options of R9.1: 34 picks, 39 free texts and 12 numbers", () => {
    expect(statuslineOptions).toHaveLength(85);
    expect([count("pick"), count("text"), count("number")]).toEqual([34, 39, 12]);
  });

  test("has no two equal keys and no two equal titles", () => {
    expect(new Set(keys).size).toBe(85);
    expect(new Set(statuslineOptions.map((each) => each.title)).size).toBe(85);
  });

  test("names the count of the options in the definition of statuslineAllOptions", () => {
    expect(option("statuslineAllOptions").definition).toContain("shows all 85 options");
  });

  test("starts with the 5 main switches, which alone stay visible in /config (DEC-152)", () => {
    const visible = statuslineOptions.filter((each) => each.visible).map((each) => each.key);
    const main = [
      "statusline",
      "statuslineAccountData",
      "statuslinePullRequest",
      "statuslineSessionEndMessage",
      "statuslineAllOptions",
    ];
    expect(visible).toEqual(main);
    expect(keys.slice(0, 5)).toEqual(main);
  });

  test("puts the pills in the order of the screen (R9.3)", () => {
    const pills = [...new Set(statuslineOptions.map((each) => each.group.split(",")[0]))];
    expect(pills).toEqual([
      "No pill",
      "Directory pill",
      "Repo pill",
      "Model pill",
      "Context pill",
      "Usage pill 5h",
      "Usage pill 7d",
      "Spend pill",
      "Usage credits pill",
    ]);
    expect(keys.at(-1)).toBe("statuslineUsageCreditsCriticalPercent");
  });

  test("gives each pick a default from its own list", () => {
    for (const each of statuslineOptions) {
      if (each.kind === "pick") {
        expect(each.values).toContain(each.default);
      }
    }
  });

  test("lets each icon option take a cheat-sheet name, a cheat-sheet code and none (DEC-172)", () => {
    // DEC-165 names each icon option with the part word `Icon`; the count of 23 guards the match.
    const icons = statuslineOptions.filter((each) => /Icon/u.test(each.key));
    expect(icons).toHaveLength(23);
    for (const each of icons) {
      expect([each.key, each.kind]).toEqual([each.key, "text"]);
      expect(each.kind === "text" ? each.values : []).toEqual(
        expect.arrayContaining(["name", "code", "none"]),
      );
    }
  });

  test("gives progress to the 6 pills that can have the progress icon, and host to one key", () => {
    expect(takes("progress")).toEqual([
      "statuslineModelIcon",
      "statuslineContextIcon",
      "statuslineUsage5hIcon",
      "statuslineUsage7dIcon",
      "statuslineUsageSpendIcon",
      "statuslineUsageCreditsIcon",
    ]);
    expect(takes("host")).toEqual(["statuslineRepoIconMain"]);
  });

  test("holds the rows of DEC-165 with their kind, values and default", () => {
    expect(option("statuslineRepoIconWorktree")).toMatchObject({
      title: "Statusline repo icon worktree",
      kind: "text",
      default: "nf-cod-worktree_small",
    });
    expect(option("statuslineContextProgressValue")).toMatchObject({
      kind: "pick",
      values: ["percentage", "units", "none"],
      default: "units",
    });
    expect(option("statuslineUsageSpendProgressValue")).toMatchObject({
      values: ["percentage", "none"],
      default: "percentage",
    });
    expect(option("statuslineContextLargeWindowWarningTokens")).toMatchObject({
      kind: "number",
      unit: "tokens",
      default: 200_000,
    });
    expect(option("statuslineContextSmallWindowCriticalPercent")).toMatchObject({
      kind: "number",
      unit: "percent",
      default: 80,
    });
    expect(option("statuslineUsageCreditsReloadsLabel")).toMatchObject({
      kind: "text",
      values: ["text", "none"],
      default: "reloads",
    });
  });

  test("holds the cut switch and the cut length of the directory name (R9.1, DEC-178)", () => {
    expect(option("statuslineDirectoryCut")).toMatchObject({
      title: "Statusline directory cut",
      group: "Directory pill",
      kind: "pick",
      values: ["on", "off"],
      default: "on",
    });
    expect(option("statuslineDirectoryCutLength")).toMatchObject({
      title: "Statusline directory cut length",
      group: "Directory pill",
      kind: "number",
      unit: "cells",
      default: 20,
    });
  });

  test("holds the cut switch and the cut length of the repo name (R9.1, DEC-179)", () => {
    expect(option("statuslineRepoCut")).toMatchObject({
      title: "Statusline repo cut",
      group: "Repo pill",
      kind: "pick",
      values: ["on", "off"],
      default: "on",
    });
    expect(option("statuslineRepoCutLength")).toMatchObject({
      title: "Statusline repo cut length",
      group: "Repo pill",
      kind: "number",
      unit: "cells",
      default: 20,
    });
  });

  test("holds the cut switch and the cut length of the branch name (R9.1, DEC-180)", () => {
    expect(option("statuslineRepoBranchCut")).toMatchObject({
      title: "Statusline repo branch cut",
      group: "Repo pill, branch segment",
      kind: "pick",
      values: ["on", "off"],
      default: "on",
    });
    expect(option("statuslineRepoBranchCutLength")).toMatchObject({
      title: "Statusline repo branch cut length",
      group: "Repo pill, branch segment",
      kind: "number",
      unit: "cells",
      default: 20,
    });
  });

  test("puts each cut switch and its length right after the label of its pill or segment (R9.3)", () => {
    const twoAfter = (label: string) =>
      keys.slice(keys.indexOf(label) + 1, keys.indexOf(label) + 3);
    expect(twoAfter("statuslineDirectoryLabel")).toEqual([
      "statuslineDirectoryCut",
      "statuslineDirectoryCutLength",
    ]);
    expect(twoAfter("statuslineRepoLabel")).toEqual([
      "statuslineRepoCut",
      "statuslineRepoCutLength",
    ]);
    expect(twoAfter("statuslineRepoBranchLabel")).toEqual([
      "statuslineRepoBranchCut",
      "statuslineRepoBranchCutLength",
    ]);
  });

  test("has the least cut length 9 of R4.1 as one number, which each cut length names", () => {
    expect(leastCutLength).toBe(9);
    for (const key of [
      "statuslineDirectoryCutLength",
      "statuslineRepoCutLength",
      "statuslineRepoBranchCutLength",
    ]) {
      expect([key, option(key).definition]).toEqual([
        key,
        expect.stringContaining(`The least length is ${leastCutLength} cells.`),
      ]);
    }
  });
});
