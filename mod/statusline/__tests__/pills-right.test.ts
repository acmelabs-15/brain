import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { pillColors, rightPillIds } from "../pill";
import { contextPill, rightPills, usageCreditsPill, usagePill } from "../pills-right";
import type { AccountCredits, RightGroupInput } from "../pills-right";

// The expected values come from `~/.claude/statusline.ts` (the context pill in the form `zones`,
// `kTokens`, `pctText`, the ticks of `barOf`), from the table of DEC-138, from the defaults and
// value lists of DEC-165 and from the copy codes of RES-291 B2: nf-dev-git_branch is U+E725 with
// the copy U+10E725. They are literals, not the rule of the code.

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

// 2026-12-01 12:00 UTC.
const now = Date.UTC(2026, 11, 1, 12, 0, 0);

function input(overrides: Partial<RightGroupInput> = {}): RightGroupInput {
  return {
    context: { tokens: 460_000, window: 1_000_000 },
    rateLimits: [],
    hasLogin: true,
    now,
    options: {},
    names,
    ...overrides,
  };
}

describe("the context pill with each option at its default", () => {
  test("shows the progress icon, ctx, the progress bar and the tokens of the window", () => {
    expect(contextPill(input())).toEqual({
      id: "context",
      level: "critical",
      colors: pillColors.critical,
      parts: [
        { kind: "progressIcon", fraction: 0.46 },
        { kind: "label", text: "ctx" },
        { kind: "progressBar", fraction: 0.46, breaks: [0.2, 0.4] },
        { kind: "progressValue", text: "460k/1M" },
      ],
      segments: [],
    });
  });

  test("pads the tokens to four characters, as the script does", () => {
    const pill = contextPill(input({ context: { tokens: 5000, window: 200_000 } }));
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "  5k/200k" });
  });

  test("writes a million tokens with M and one decimal at most", () => {
    const pill = contextPill(input({ context: { tokens: 1_250_000, window: 2_000_000 } }));
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "1.3M/2M" });
  });

  test("takes the tokens from the percent when the tokens are absent", () => {
    const pill = contextPill(input({ context: { window: 200_000, percent: 30 } }));
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: " 60k/200k" });
  });

  test("shows 0 tokens before the first answer", () => {
    const pill = contextPill(input({ context: { window: 1_000_000 } }));
    expect(pill?.level).toBe("good");
    expect(pill?.parts).toEqual([
      { kind: "progressIcon", fraction: 0 },
      { kind: "label", text: "ctx" },
      { kind: "progressBar", fraction: 0, breaks: [0.2, 0.4] },
      { kind: "progressValue", text: "  0k/1M" },
    ]);
  });

  test("takes a token count that is not finite, or is below 0, as 0", () => {
    for (const tokens of [Number.NaN, Number.POSITIVE_INFINITY, -5000]) {
      const pill = contextPill(input({ context: { tokens, window: 1_000_000 } }));
      expect(pill?.level).toBe("good");
      expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "  0k/1M" });
    }
  });

  test("rounds the tokens from the percent to a whole token, as the script does", () => {
    const pill = contextPill(input({ context: { window: 1_000_000, percent: 33.33333 } }));
    expect(pill?.parts[0]).toEqual({ kind: "progressIcon", fraction: 0.333333 });
  });
});

describe("the level and the breaks of the context pill (R3.2, DEC-138)", () => {
  test("a warning limit at the critical limit gives one break", () => {
    const pill = contextPill(
      input({ options: { statuslineContextLargeWindowWarningTokens: 500_000 } }),
    );
    expect(pill?.parts).toContainEqual({ kind: "progressBar", fraction: 0.46, breaks: [0.4] });
  });

  const table = [
    // window, tokens, level, breaks
    [100_000, 49_000, "good", [0.5, 0.8]],
    [100_000, 50_000, "warning", [0.5, 0.8]],
    [200_000, 100_000, "warning", [0.5, 0.8]],
    [200_000, 160_000, "critical", [0.5, 0.8]],
    [400_000, 199_000, "good", [0.5, 0.8]],
    [500_000, 200_000, "warning", [0.4, 0.8]],
    [1_000_000, 399_000, "warning", [0.2, 0.4]],
    [1_000_000, 400_000, "critical", [0.2, 0.4]],
  ] as const;

  for (const [window, tokens, level, breaks] of table) {
    test(`${tokens} tokens of a window of ${window} are ${level}`, () => {
      const pill = contextPill(input({ context: { tokens, window } }));
      expect(pill?.level).toBe(level);
      expect(pill?.colors).toEqual(pillColors[level]);
      expect(pill?.parts).toContainEqual({
        kind: "progressBar",
        fraction: tokens / window,
        breaks: [...breaks],
      });
    });
  }

  test("takes its limits from the four options", () => {
    const pill = contextPill(
      input({
        context: { tokens: 150_000, window: 1_000_000 },
        options: {
          statuslineContextLargeWindowWarningTokens: 100_000,
          statuslineContextLargeWindowCriticalTokens: 300_000,
        },
      }),
    );
    expect(pill?.level).toBe("warning");
    expect(pill?.parts).toContainEqual({
      kind: "progressBar",
      fraction: 0.15,
      breaks: [0.1, 0.3],
    });
  });

  test("measures against the critical tokens when the window is not a positive number", () => {
    // The script's form with no window size: the tokens toward 400K, one break at 200K.
    const pill = contextPill(input({ context: { tokens: 100_000, window: 0 } }));
    expect(pill?.level).toBe("good");
    expect(pill?.parts).toEqual([
      { kind: "progressIcon", fraction: 0.25 },
      { kind: "label", text: "ctx" },
      { kind: "progressBar", fraction: 0.25, breaks: [0.5] },
      { kind: "progressValue", text: "100k/400k" },
    ]);
  });
});

describe("the options of the context pill (DEC-165 rows 31 to 35)", () => {
  test("statuslineContext off hides the pill", () => {
    expect(contextPill(input({ options: { statuslineContext: "off" } }))).toBeUndefined();
  });

  test("a wrong value of statuslineContext gives the default on", () => {
    expect(contextPill(input({ options: { statuslineContext: "no" } }))?.id).toBe("context");
  });

  test("statuslineContextIcon none leaves the icon out", () => {
    const pill = contextPill(input({ options: { statuslineContextIcon: "none" } }));
    expect(pill?.parts[0]).toEqual({ kind: "label", text: "ctx" });
  });

  test("statuslineContextIcon with a name shows that icon", () => {
    const pill = contextPill(input({ options: { statuslineContextIcon: "nf-dev-git_branch" } }));
    expect(pill?.parts[0]).toEqual({ kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 });
  });

  test("statuslineContextLabel sets the label, and none leaves it out", () => {
    const named = contextPill(input({ options: { statuslineContextLabel: "context" } }));
    expect(named?.parts[1]).toEqual({ kind: "label", text: "context" });
    const none = contextPill(input({ options: { statuslineContextLabel: "none" } }));
    expect(none?.parts.map((part) => part.kind)).toEqual([
      "progressIcon",
      "progressBar",
      "progressValue",
    ]);
  });

  test("an empty label gives the default label", () => {
    const pill = contextPill(input({ options: { statuslineContextLabel: "  " } }));
    expect(pill?.parts[1]).toEqual({ kind: "label", text: "ctx" });
  });

  test("statuslineContextProgressBar off leaves the progress bar out", () => {
    const pill = contextPill(input({ options: { statuslineContextProgressBar: "off" } }));
    expect(pill?.parts.map((part) => part.kind)).toEqual([
      "progressIcon",
      "label",
      "progressValue",
    ]);
  });

  test("statuslineContextProgressValue percentage shows the share of the window", () => {
    const pill = contextPill(
      input({
        context: { tokens: 46_000, window: 1_000_000 },
        options: { statuslineContextProgressValue: "percentage" },
      }),
    );
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: " 5%" });
  });

  test("statuslineContextProgressValue none leaves the progress value out", () => {
    const pill = contextPill(input({ options: { statuslineContextProgressValue: "none" } }));
    expect(pill?.parts.map((part) => part.kind)).toEqual(["progressIcon", "label", "progressBar"]);
  });

  test("a pill with no part does not show", () => {
    const pill = contextPill(
      input({
        options: {
          statuslineContextIcon: "none",
          statuslineContextLabel: "none",
          statuslineContextProgressBar: "off",
          statuslineContextProgressValue: "none",
        },
      }),
    );
    expect(pill).toBeUndefined();
  });
});

// The usage pills: the loop over `five_hour`, `seven_day` and `spend_limit` of the script, with
// `untilReset` for the reset segment and one break at the warning limit.
describe("a usage pill with each option at its default", () => {
  test("shows the progress icon, its label, the progress bar, the percent and the reset time", () => {
    const pill = usagePill(
      input({
        rateLimits: [{ kind: "seven_day", percentUsed: 6, resetsAt: "2026-12-07T07:00:00.000Z" }],
      }),
      "usage7d",
    );
    expect(pill).toEqual({
      id: "usage7d",
      level: "good",
      colors: pillColors.good,
      parts: [
        { kind: "progressIcon", fraction: 0.06 },
        { kind: "label", text: "7d" },
        { kind: "progressBar", fraction: 0.06, breaks: [0.75] },
        { kind: "progressValue", text: " 6%" },
      ],
      segments: [{ id: "reset", parts: [{ kind: "text", text: "5d 19h" }] }],
    });
  });

  test("the 5h pill takes five_hour and the label 5h", () => {
    const pill = usagePill(
      input({ rateLimits: [{ kind: "five_hour", percentUsed: 42.5 }] }),
      "usage5h",
    );
    expect(pill?.parts).toEqual([
      { kind: "progressIcon", fraction: 0.425 },
      { kind: "label", text: "5h" },
      { kind: "progressBar", fraction: 0.425, breaks: [0.75] },
      { kind: "progressValue", text: "43%" },
    ]);
  });

  test("the spend pill takes spend_limit and the label spend", () => {
    const pill = usagePill(
      input({ rateLimits: [{ kind: "spend_limit", percentUsed: 105 }] }),
      "usageSpend",
    );
    expect(pill?.parts.slice(1)).toEqual([
      { kind: "label", text: "spend" },
      { kind: "progressBar", fraction: 1.05, breaks: [0.75] },
      { kind: "progressValue", text: "105%" },
    ]);
  });

  test("does not show when its limit is not in the list", () => {
    const limits = [{ kind: "seven_day", percentUsed: 6 }];
    expect(usagePill(input({ rateLimits: limits }), "usage5h")).toBeUndefined();
    expect(usagePill(input({ rateLimits: limits }), "usageSpend")).toBeUndefined();
  });

  test("does not show when its percent is not a finite number", () => {
    const limits = [{ kind: "five_hour", percentUsed: Number.NaN }];
    expect(usagePill(input({ rateLimits: limits }), "usage5h")).toBeUndefined();
  });
});

describe("the level of a usage pill (R3.3)", () => {
  const table = [
    [74, "good"],
    [75, "warning"],
    [90, "warning"],
    [100, "warning"],
  ] as const;

  for (const [percentUsed, level] of table) {
    test(`${percentUsed} % is ${level}: a usage pill has no level critical`, () => {
      const pill = usagePill(
        input({ rateLimits: [{ kind: "five_hour", percentUsed }] }),
        "usage5h",
      );
      expect(pill?.level).toBe(level);
      expect(pill?.colors).toEqual(pillColors[level]);
    });
  }

  test("each pill takes its own warning limit, and the break moves with it", () => {
    const rateLimits = [
      { kind: "five_hour", percentUsed: 60 },
      { kind: "seven_day", percentUsed: 60 },
      { kind: "spend_limit", percentUsed: 60 },
    ];
    const options = {
      statuslineUsage5hWarningPercent: 50,
      statuslineUsage7dWarningPercent: 70,
      statuslineUsageSpendWarningPercent: 60,
    };
    const pill5h = usagePill(input({ rateLimits, options }), "usage5h");
    const pill7d = usagePill(input({ rateLimits, options }), "usage7d");
    const pillSpend = usagePill(input({ rateLimits, options }), "usageSpend");
    expect(pill5h?.level).toBe("warning");
    expect(pill5h?.parts).toContainEqual({ kind: "progressBar", fraction: 0.6, breaks: [0.5] });
    expect(pill7d?.level).toBe("good");
    expect(pill7d?.parts).toContainEqual({ kind: "progressBar", fraction: 0.6, breaks: [0.7] });
    expect(pillSpend?.level).toBe("warning");
  });

  test("a warning limit of 0 or 100 puts no break in the bar", () => {
    const rateLimits = [{ kind: "five_hour", percentUsed: 0 }];
    const at0 = usagePill(
      input({ rateLimits, options: { statuslineUsage5hWarningPercent: 0 } }),
      "usage5h",
    );
    expect(at0?.level).toBe("warning");
    expect(at0?.parts).toContainEqual({ kind: "progressBar", fraction: 0, breaks: [] });
    const at100 = usagePill(
      input({ rateLimits, options: { statuslineUsage5hWarningPercent: 100 } }),
      "usage5h",
    );
    expect(at100?.parts).toContainEqual({ kind: "progressBar", fraction: 0, breaks: [] });
  });
});

describe("the reset segment of a usage pill", () => {
  function resetOf(resetsAt?: string) {
    const pill = usagePill(
      input({ rateLimits: [{ kind: "five_hour", percentUsed: 10, resetsAt }] }),
      "usage5h",
    );
    return pill?.segments;
  }

  test("tells hours and minutes under one day", () => {
    expect(resetOf("2026-12-01T14:30:59Z")).toEqual([
      { id: "reset", parts: [{ kind: "text", text: "2h 30m" }] },
    ]);
  });

  test("tells minutes under one hour", () => {
    expect(resetOf("2026-12-01T12:45:00Z")).toEqual([
      { id: "reset", parts: [{ kind: "text", text: "45m" }] },
    ]);
    expect(resetOf("2026-12-01T12:01:00Z")).toEqual([
      { id: "reset", parts: [{ kind: "text", text: "1m" }] },
    ]);
  });

  test("tells days and hours from one day", () => {
    expect(resetOf("2026-12-02T12:00:00Z")).toEqual([
      { id: "reset", parts: [{ kind: "text", text: "1d 0h" }] },
    ]);
  });

  test("does not show under one minute, after the reset, with no time or a wrong time", () => {
    expect(resetOf("2026-12-01T12:00:59Z")).toEqual([]);
    expect(resetOf("2026-12-01T11:00:00Z")).toEqual([]);
    expect(resetOf()).toEqual([]);
    expect(resetOf("soon")).toEqual([]);
  });
});

describe("the account data in a usage pill (R2, DEC-157)", () => {
  const account = {
    fiveHour: { percentUsed: 20, resetsAt: "2026-12-01T13:00:00Z" },
    sevenDay: { percentUsed: 80 },
  };

  test("the 5h and 7d pills take the account figure when the list has no entry", () => {
    const pill5h = usagePill(input({ account }), "usage5h");
    expect(pill5h?.parts).toContainEqual({ kind: "progressValue", text: "20%" });
    expect(pill5h?.segments).toEqual([{ id: "reset", parts: [{ kind: "text", text: "1h 0m" }] }]);
    expect(usagePill(input({ account }), "usage7d")?.level).toBe("warning");
  });

  test("the entry of the list wins over the account figure", () => {
    const pill = usagePill(
      input({ account, rateLimits: [{ kind: "seven_day", percentUsed: 6 }] }),
      "usage7d",
    );
    expect(pill?.parts).toContainEqual({ kind: "progressValue", text: " 6%" });
  });

  test("the spend pill takes no account figure", () => {
    expect(usagePill(input({ account }), "usageSpend")).toBeUndefined();
  });
});

describe("the options of a usage pill (DEC-165 rows 40 to 66)", () => {
  const rateLimits = [{ kind: "seven_day", percentUsed: 6, resetsAt: "2026-12-01T14:30:00Z" }];

  test("statuslineUsage7d off hides the pill", () => {
    expect(
      usagePill(input({ rateLimits, options: { statuslineUsage7d: "off" } }), "usage7d"),
    ).toBeUndefined();
  });

  test("the switch of one pill does not hide another", () => {
    const limits = [...rateLimits, { kind: "spend_limit", percentUsed: 1 }];
    const options = { statuslineUsage7d: "off" };
    expect(usagePill(input({ rateLimits: limits, options }), "usageSpend")?.id).toBe("usageSpend");
  });

  test("the icon option takes none and a code", () => {
    const none = usagePill(
      input({ rateLimits, options: { statuslineUsage7dIcon: "none" } }),
      "usage7d",
    );
    expect(none?.parts[0]).toEqual({ kind: "label", text: "7d" });
    const coded = usagePill(
      input({ rateLimits, options: { statuslineUsage7dIcon: "e725" } }),
      "usage7d",
    );
    expect(coded?.parts[0]).toEqual({ kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 });
  });

  test("the label option sets the label, and none leaves it out", () => {
    const named = usagePill(
      input({ rateLimits, options: { statuslineUsage7dLabel: "week" } }),
      "usage7d",
    );
    expect(named?.parts[1]).toEqual({ kind: "label", text: "week" });
    const none = usagePill(
      input({ rateLimits, options: { statuslineUsage7dLabel: "none" } }),
      "usage7d",
    );
    expect(none?.parts.map((part) => part.kind)).toEqual([
      "progressIcon",
      "progressBar",
      "progressValue",
    ]);
  });

  test("the progress bar option off leaves the progress bar out", () => {
    const pill = usagePill(
      input({ rateLimits, options: { statuslineUsage7dProgressBar: "off" } }),
      "usage7d",
    );
    expect(pill?.parts.map((part) => part.kind)).toEqual([
      "progressIcon",
      "label",
      "progressValue",
    ]);
  });

  test("the progress value option none leaves the percent out, and units is not a value", () => {
    const none = usagePill(
      input({ rateLimits, options: { statuslineUsage7dProgressValue: "none" } }),
      "usage7d",
    );
    expect(none?.parts.map((part) => part.kind)).toEqual(["progressIcon", "label", "progressBar"]);
    const units = usagePill(
      input({ rateLimits, options: { statuslineUsage7dProgressValue: "units" } }),
      "usage7d",
    );
    expect(units?.parts.at(-1)).toEqual({ kind: "progressValue", text: " 6%" });
  });

  test("the reset option off hides the reset segment", () => {
    const pill = usagePill(
      input({ rateLimits, options: { statuslineUsage7dReset: "off" } }),
      "usage7d",
    );
    expect(pill?.segments).toEqual([]);
  });

  test("the reset icon and the reset label come before the reset time", () => {
    const pill = usagePill(
      input({
        rateLimits,
        options: {
          statuslineUsage7dResetIcon: "nf-dev-git_branch",
          statuslineUsage7dResetLabel: "resets in",
        },
      }),
      "usage7d",
    );
    expect(pill?.segments).toEqual([
      {
        id: "reset",
        parts: [
          { kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 },
          { kind: "label", text: "resets in" },
          { kind: "text", text: "2h 30m" },
        ],
      },
    ]);
  });

  test("a pill with no part and no segment does not show", () => {
    const pill = usagePill(
      input({
        rateLimits,
        options: {
          statuslineUsage7dIcon: "none",
          statuslineUsage7dLabel: "none",
          statuslineUsage7dProgressBar: "off",
          statuslineUsage7dProgressValue: "none",
          statuslineUsage7dReset: "off",
        },
      }),
      "usage7d",
    );
    expect(pill).toBeUndefined();
  });
});

// The usage credits pill: `readCredits`, the `cap` rule, the `extra` segments and the two forms of
// the script, with `reloads` in the place of `auto` (DEC-133 rule 6, DEC-163 point 5) and no pill
// for a person with no login (DEC-157). nf-fa-check_circle is U+F058 with the copy U+10F058.
const checkIcon = { kind: "icon", source: 0xf0_58, copy: 0x10_f0_58 } as const;

function creditsInput(
  credits?: AccountCredits,
  overrides: Partial<RightGroupInput> = {},
): RightGroupInput {
  return input({ account: credits === undefined ? undefined : { credits }, ...overrides });
}

describe("the usage credits pill with a monthly spend limit", () => {
  const credits = { usedUsd: 30, totalUsd: 250, monthlyLimitUsd: 100 };

  test("measures against the limit, and the total segment shows the credits left", () => {
    expect(usageCreditsPill(creditsInput(credits))).toEqual({
      id: "usageCredits",
      level: "good",
      colors: pillColors.good,
      parts: [
        { kind: "progressIcon", fraction: 0.3 },
        { kind: "label", text: "credits" },
        { kind: "progressBar", fraction: 0.3, breaks: [0.9] },
        { kind: "progressValue", text: "$30/$100" },
      ],
      segments: [
        {
          id: "total",
          parts: [
            { kind: "label", text: "total" },
            { kind: "text", text: "$220" },
          ],
          short: [{ kind: "text", text: "$220" }],
        },
      ],
    });
  });

  test("rounds the amounts to whole dollars", () => {
    const pill = usageCreditsPill(
      creditsInput({ usedUsd: 29.6, totalUsd: 250.4, monthlyLimitUsd: 100 }),
    );
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "$30/$100" });
    expect(pill?.segments[0]?.short).toEqual([{ kind: "text", text: "$221" }]);
  });

  test("a limit above the credits gives the credits as the full bar and no total segment", () => {
    const pill = usageCreditsPill(
      creditsInput({ usedUsd: 40, totalUsd: 50, monthlyLimitUsd: 500 }),
    );
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "$40/$50" });
    expect(pill?.segments).toEqual([]);
  });
});

describe("the usage credits pill with no limit and no auto reload", () => {
  test("measures against all the credits, with no total segment", () => {
    const pill = usageCreditsPill(creditsInput({ usedUsd: 40, totalUsd: 50 }));
    expect(pill?.level).toBe("warning");
    expect(pill?.parts).toEqual([
      { kind: "progressIcon", fraction: 0.8 },
      { kind: "label", text: "credits" },
      { kind: "progressBar", fraction: 0.8, breaks: [0.9] },
      { kind: "progressValue", text: "$40/$50" },
    ]);
    expect(pill?.segments).toEqual([]);
  });
});

describe("the usage credits pill with auto reload", () => {
  test("with a monthly limit it measures against the limit, and shows total and reloads", () => {
    const pill = usageCreditsPill(
      creditsInput({ usedUsd: 185, totalUsd: 300, monthlyLimitUsd: 200, autoReloadUsd: 25 }),
    );
    expect(pill?.level).toBe("critical");
    expect(pill?.colors).toEqual(pillColors.critical);
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "$185/$200" });
    expect(pill?.segments).toEqual([
      {
        id: "total",
        parts: [
          { kind: "label", text: "total" },
          { kind: "text", text: "$115" },
        ],
        short: [{ kind: "text", text: "$115" }],
      },
      {
        id: "reloads",
        parts: [
          { kind: "label", text: "reloads" },
          { kind: "text", text: "$25" },
        ],
        short: [{ kind: "label", text: "reloads" }],
      },
    ]);
  });

  test("with no limit nothing stops the spending: the check icon and the amount used, no bar", () => {
    const pill = usageCreditsPill(creditsInput({ usedUsd: 40, totalUsd: 60, autoReloadUsd: 25 }));
    expect(pill).toEqual({
      id: "usageCredits",
      colors: pillColors.good,
      parts: [checkIcon, { kind: "label", text: "credits" }, { kind: "text", text: "$40" }],
      segments: [
        {
          id: "total",
          parts: [
            { kind: "label", text: "total" },
            { kind: "text", text: "$20" },
          ],
          short: [{ kind: "text", text: "$20" }],
        },
        {
          id: "reloads",
          parts: [
            { kind: "label", text: "reloads" },
            { kind: "text", text: "$25" },
          ],
          short: [{ kind: "label", text: "reloads" }],
        },
      ],
    });
  });
});

describe("the usage credits pill with no amounts (DEC-157)", () => {
  test("shows the check icon and the label, with no level", () => {
    expect(usageCreditsPill(creditsInput())).toEqual({
      id: "usageCredits",
      colors: pillColors.good,
      parts: [checkIcon, { kind: "label", text: "credits" }],
      segments: [],
    });
  });

  test("takes amounts with no positive total, or no used amount, as no amounts", () => {
    for (const credits of [
      { usedUsd: 10, totalUsd: 0 },
      { usedUsd: Number.NaN, totalUsd: 50 },
      { usedUsd: 10, totalUsd: Number.POSITIVE_INFINITY },
    ]) {
      expect(usageCreditsPill(creditsInput(credits))?.parts).toEqual([
        checkIcon,
        { kind: "label", text: "credits" },
      ]);
    }
  });

  test("takes a used amount below 0 as 0", () => {
    const pill = usageCreditsPill(creditsInput({ usedUsd: -5, totalUsd: 50 }));
    expect(pill?.parts.at(-1)).toEqual({ kind: "progressValue", text: "$0/$50" });
  });
});

describe("when the usage credits pill shows (R2.6, DEC-157)", () => {
  test("a person with no login gets no usage credits pill", () => {
    const pill = usageCreditsPill(creditsInput({ usedUsd: 30, totalUsd: 50 }, { hasLogin: false }));
    expect(pill).toBeUndefined();
  });

  test("a reason in cachedExtraUsageDisabledReason hides the pill", () => {
    const pill = usageCreditsPill(
      creditsInput(undefined, { extraUsageDisabledReason: "org_level_disabled" }),
    );
    expect(pill).toBeUndefined();
  });

  test("null, an empty text or no key shows the pill", () => {
    for (const extraUsageDisabledReason of [null, "", undefined]) {
      const pill = usageCreditsPill(creditsInput(undefined, { extraUsageDisabledReason }));
      expect(pill?.id).toBe("usageCredits");
    }
  });
});

describe("the level of the usage credits pill (R3.4)", () => {
  const table = [
    [74, "good"],
    [75, "warning"],
    [89, "warning"],
    [90, "critical"],
    [120, "critical"],
  ] as const;

  for (const [usedUsd, level] of table) {
    test(`$${usedUsd} of $100 is ${level}`, () => {
      const pill = usageCreditsPill(creditsInput({ usedUsd, totalUsd: 100 }));
      expect(pill?.level).toBe(level);
      expect(pill?.colors).toEqual(pillColors[level]);
    });
  }

  test("takes its limits from the two options, and the break is at the critical limit", () => {
    const options = {
      statuslineUsageCreditsWarningPercent: 50,
      statuslineUsageCreditsCriticalPercent: 60,
    };
    const warning = usageCreditsPill(creditsInput({ usedUsd: 55, totalUsd: 100 }, { options }));
    expect(warning?.level).toBe("warning");
    expect(warning?.parts).toContainEqual({ kind: "progressBar", fraction: 0.55, breaks: [0.6] });
    const critical = usageCreditsPill(creditsInput({ usedUsd: 60, totalUsd: 100 }, { options }));
    expect(critical?.level).toBe("critical");
  });
});

describe("the options of the usage credits pill (DEC-165 rows 67 to 79)", () => {
  const credits = { usedUsd: 30, totalUsd: 250, monthlyLimitUsd: 100, autoReloadUsd: 25 };

  test("statuslineUsageCredits off hides the pill", () => {
    const pill = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCredits: "off" } }),
    );
    expect(pill).toBeUndefined();
  });

  test("the icon option takes none and a name in each form", () => {
    for (const amounts of [credits, undefined]) {
      const none = usageCreditsPill(
        creditsInput(amounts, { options: { statuslineUsageCreditsIcon: "none" } }),
      );
      expect(none?.parts[0]).toEqual({ kind: "label", text: "credits" });
      const named = usageCreditsPill(
        creditsInput(amounts, { options: { statuslineUsageCreditsIcon: "nf-dev-git_branch" } }),
      );
      expect(named?.parts[0]).toEqual({ kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 });
    }
  });

  test("the label option sets the label, and none leaves it out", () => {
    const named = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsLabel: "extra" } }),
    );
    expect(named?.parts[1]).toEqual({ kind: "label", text: "extra" });
    const none = usageCreditsPill(
      creditsInput(undefined, { options: { statuslineUsageCreditsLabel: "none" } }),
    );
    expect(none?.parts).toEqual([checkIcon]);
  });

  test("the progress bar option off leaves the bar out and keeps the progress icon", () => {
    const pill = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsProgressBar: "off" } }),
    );
    expect(pill?.parts).toEqual([
      { kind: "progressIcon", fraction: 0.3 },
      { kind: "label", text: "credits" },
      { kind: "progressValue", text: "$30/$100" },
    ]);
  });

  test("the progress value option takes percentage and none", () => {
    const percentage = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsProgressValue: "percentage" } }),
    );
    expect(percentage?.parts.at(-1)).toEqual({ kind: "progressValue", text: "30%" });
    const none = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsProgressValue: "none" } }),
    );
    expect(none?.parts.map((part) => part.kind)).toEqual(["progressIcon", "label", "progressBar"]);
  });

  test("the switch of each segment hides it", () => {
    const noTotal = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsTotal: "off" } }),
    );
    expect(noTotal?.segments.map((segment) => segment.id)).toEqual(["reloads"]);
    const noReloads = usageCreditsPill(
      creditsInput(credits, { options: { statuslineUsageCreditsReloads: "off" } }),
    );
    expect(noReloads?.segments.map((segment) => segment.id)).toEqual(["total"]);
  });

  test("an icon of a segment comes first, and stays in its short form", () => {
    const pill = usageCreditsPill(
      creditsInput(credits, {
        options: {
          statuslineUsageCreditsTotalIcon: "nf-dev-git_branch",
          statuslineUsageCreditsReloadsIcon: "e725",
        },
      }),
    );
    const icon = { kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 } as const;
    expect(pill?.segments).toEqual([
      {
        id: "total",
        parts: [icon, { kind: "label", text: "total" }, { kind: "text", text: "$220" }],
        short: [icon, { kind: "text", text: "$220" }],
      },
      {
        id: "reloads",
        parts: [icon, { kind: "label", text: "reloads" }, { kind: "text", text: "$25" }],
        short: [icon, { kind: "label", text: "reloads" }],
      },
    ]);
  });

  test("a segment label sets the label, and none leaves the amount alone", () => {
    const pill = usageCreditsPill(
      creditsInput(credits, {
        options: {
          statuslineUsageCreditsTotalLabel: "left",
          statuslineUsageCreditsReloadsLabel: "none",
        },
      }),
    );
    expect(pill?.segments).toEqual([
      {
        id: "total",
        parts: [
          { kind: "label", text: "left" },
          { kind: "text", text: "$220" },
        ],
        short: [{ kind: "text", text: "$220" }],
      },
      { id: "reloads", parts: [{ kind: "text", text: "$25" }] },
    ]);
  });
});

describe("the right group", () => {
  test("holds the pills in the order of the screen, and leaves out a pill with no data", () => {
    const pills = rightPills(
      input({
        rateLimits: [
          { kind: "spend_limit", percentUsed: 10 },
          { kind: "seven_day", percentUsed: 6 },
        ],
        account: { credits: { usedUsd: 30, totalUsd: 50 } },
      }),
    );
    expect(pills.map((pill) => pill.id)).toEqual([
      "context",
      "usage7d",
      "usageSpend",
      "usageCredits",
    ]);
  });

  test("holds all five pills when each has its data", () => {
    const pills = rightPills(
      input({
        rateLimits: [
          { kind: "five_hour", percentUsed: 10 },
          { kind: "seven_day", percentUsed: 6 },
          { kind: "spend_limit", percentUsed: 10 },
        ],
      }),
    );
    expect(pills.map((pill) => pill.id)).toEqual([...rightPillIds]);
  });
});
