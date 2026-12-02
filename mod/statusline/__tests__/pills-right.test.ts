import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { pillColors } from "../pill";
import { contextPill } from "../pills-right";
import type { RightGroupInput } from "../pills-right";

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
});

describe("the level and the breaks of the context pill (R3.2, DEC-138)", () => {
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
