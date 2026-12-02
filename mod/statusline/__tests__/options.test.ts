// The option table against DEC-165, DEC-152, DEC-172 and R9.3 of SPEC-010. Each expected value is
// a literal from those records, not a value that the table computes.
import { describe, expect, test } from "bun:test";

import { statuslineOptions } from "../options";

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
  test("has the 79 options of DEC-165: 31 picks, 39 free texts and 9 numbers", () => {
    expect(statuslineOptions).toHaveLength(79);
    expect([count("pick"), count("text"), count("number")]).toEqual([31, 39, 9]);
  });

  test("has no two equal keys and no two equal titles", () => {
    expect(new Set(keys).size).toBe(79);
    expect(new Set(statuslineOptions.map((each) => each.title)).size).toBe(79);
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
});
