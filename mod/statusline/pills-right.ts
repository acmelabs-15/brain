// The pills of the right group (SPEC-010 R2, R2.5, R2.6, R3): the context pill, the usage pills
// `5h`, `7d` and `spend` with their reset segments, and the usage credits pill with the total
// segment and the reloads segment. Each function takes plain values and returns a pill in the
// shared form of `pill.ts`, or `undefined` when the pill does not show. The looks are the ones of
// `~/.claude/statusline.ts`; an option only permits a part (DEC-135, DEC-165, DEC-166).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { copyCode } from "./copy-code";
import type { NameList } from "./icons";
import { contextLevel, usageCreditsLevel, usageLevel } from "./levels";
import { statuslineOptions } from "./options";
import { pillColors } from "./pill";
import type { Part, Pill, PillOf, Segment } from "./pill";
import { contextLimits, iconValue, numberValue, usageCreditsLimits } from "./values";
import type { OptionValues } from "./values";

/** A usage limit as `$.session.usage().rateLimits` gives it (RES-272, RES-271). */
export type RateLimit = {
  /** `five_hour`, `seven_day` or `spend_limit`. Another kind is ignored. */
  readonly kind: string;
  /** The share used, 0 to 100, and past 100 on an exceeded spend limit. */
  readonly percentUsed: number;
  /** When the limit resets, as an ISO 8601 text. */
  readonly resetsAt?: string;
};

/** A usage figure of the account data: the same form as a rate limit, with no kind. */
export type AccountUsage = Omit<RateLimit, "kind">;

/** The credits amounts of the account data, in US dollars. */
export type AccountCredits = {
  /** The credits used this month. */
  readonly usedUsd: number;
  /** All the credits of the account, used and left. */
  readonly totalUsd: number;
  /** The monthly spend limit, when the account has one. */
  readonly monthlyLimitUsd?: number;
  /** The amount of one auto reload, when auto reload is on. */
  readonly autoReloadUsd?: number;
};

/**
 * The account data that the pills may show (R6). `accountPillInputs` of `account-pills.ts` fills
 * it; the age limits of R6.6 apply before: a figure that is too old is absent here.
 */
export type AccountFigures = {
  readonly fiveHour?: AccountUsage;
  readonly sevenDay?: AccountUsage;
  readonly credits?: AccountCredits;
};

/** The plain inputs of the right group. `draw.ts` fills them. */
export type RightGroupInput = {
  /** `$.session.usage().context`: `tokens` and `percent` are absent before the first answer. */
  readonly context: {
    readonly tokens?: number;
    readonly window: number;
    readonly percent?: number;
  };
  /** `$.session.usage().rateLimits`; empty in fast mode and before the first answer. */
  readonly rateLimits: readonly RateLimit[];
  /** The account data, or `undefined` with none (DEC-157). */
  readonly account?: AccountFigures;
  /**
   * `cachedExtraUsageDisabledReason` of the config file of Claude Code: `undefined` when the key
   * is absent. A text that is not empty says that extra usage is off (DEC-157, R2.6).
   */
  readonly extraUsageDisabledReason?: string | null;
  /** Whether the person has a login: a handle of the kind `bearer` (DEC-157). */
  readonly hasLogin: boolean;
  /** The clock time, in milliseconds since 1970, for the reset times. */
  readonly now: number;
  /** The option values of `register(on, options)`. */
  readonly options: OptionValues;
  /** The name list of Nerd Fonts (R5.2). */
  readonly names: NameList;
  /** The codes of the font build (R10.6); with none each code counts as present. */
  readonly fontCodes?: ReadonlySet<number>;
};

/**
 * The value of a pick option: a value that is not in its list gives the default (DEC-134).
 * Proposal: this belongs in `values.ts` beside `numberValue`.
 */
function pickValue(options: OptionValues, key: string): string {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "pick") {
    throw new Error(`${key} is not a pick option of the statusline`);
  }
  const value = options[key];
  return typeof value === "string" && option.values.includes(value) ? value : option.default;
}

/**
 * The label of a label option, or `undefined` for `none`. A value that is not a text, or an empty
 * text, gives the default (as R5.4 for an icon). The text loses its spaces at the start and end.
 * Proposal: this belongs in `values.ts` beside `iconValue`.
 */
function labelValue(options: OptionValues, key: string): string | undefined {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "text" || !option.values.includes("text")) {
    throw new Error(`${key} is not a label option of the statusline`);
  }
  const value = options[key];
  const text = typeof value === "string" && value.trim() !== "" ? value.trim() : option.default;
  return text === "none" ? undefined : text;
}

/** The icon place of a pill: the progress icon for `progress`, a copy for an icon, or nothing. */
function iconParts(input: RightGroupInput, key: string, fraction: number): Part[] {
  const icon = iconValue(input.options, key, input.names, input.fontCodes);
  if (icon.kind === "progress") {
    return [{ kind: "progressIcon", fraction }];
  }
  return icon.kind === "icon" ? [icon] : [];
}

function labelParts(input: RightGroupInput, key: string): Part[] {
  const text = labelValue(input.options, key);
  return text === undefined ? [] : [{ kind: "label", text }];
}

/**
 * The limits on a progress bar: only a limit inside the bar is a break, and two equal limits give
 * one break (the script's `barOf`).
 */
function barBreaks(limits: readonly number[]): number[] {
  return [...new Set(limits.filter((limit) => limit > 0 && limit < 1))];
}

/**
 * The tokens of the context: `tokens`, else `percent` of the window rounded to a whole token, as
 * the script does, else 0 before the first answer. A count that is not finite or is below 0 is 0.
 */
function contextTokens(context: RightGroupInput["context"], hasWindow: boolean): number {
  const { tokens, window, percent } = context;
  const count =
    tokens ?? (hasWindow && percent !== undefined ? Math.round((percent / 100) * window) : 0);
  return Number.isFinite(count) ? Math.max(0, count) : 0;
}

/** Tokens as the script writes them: `460k`, `1M`, `1.3M`. */
function tokenText(tokens: number): string {
  return tokens >= 1_000_000
    ? `${Number((tokens / 1_000_000).toFixed(1))}M`
    : `${Math.round(tokens / 1000)}k`;
}

/** A whole percent, padded to three characters (` 5%`), so that a pill keeps its width. */
function percentText(percent: number): string {
  return `${Math.round(percent)}%`.padStart(3);
}

/**
 * The context pill (R2, R3.2): the tokens of the context against the window, in the form `zones`
 * of the script. With a window that is not a positive number it measures against the critical
 * tokens, as the script measures against 400K.
 */
export function contextPill(input: RightGroupInput): PillOf<"context"> | undefined {
  const { options } = input;
  if (pickValue(options, "statuslineContext") === "off") {
    return undefined;
  }
  const { window } = input.context;
  const hasWindow = Number.isFinite(window) && window > 0;
  const tokens = contextTokens(input.context, hasWindow);
  const limits = contextLimits(options);
  const level = contextLevel(tokens, window, limits);

  // The full measure, and the two limits on it. With a window the limits are the ones of the
  // level rule (DEC-138); with none, the critical tokens are the full bar.
  const full = hasWindow ? window : limits.largeWindowCriticalTokens;
  const critical = hasWindow
    ? Math.min(limits.largeWindowCriticalTokens, (window * limits.smallWindowCriticalPercent) / 100)
    : full;
  const warning = hasWindow
    ? Math.min(
        limits.largeWindowWarningTokens,
        (window * limits.smallWindowWarningPercent) / 100,
        critical,
      )
    : limits.largeWindowWarningTokens;
  const fraction = tokens / full;

  const parts: Part[] = [
    ...iconParts(input, "statuslineContextIcon", fraction),
    ...labelParts(input, "statuslineContextLabel"),
  ];
  if (pickValue(options, "statuslineContextProgressBar") === "on") {
    parts.push({
      kind: "progressBar",
      fraction,
      breaks: barBreaks([warning / full, critical / full]),
    });
  }
  const shown = pickValue(options, "statuslineContextProgressValue");
  if (shown === "units") {
    const used = hasWindow ? tokenText(tokens).padStart(4) : tokenText(tokens);
    parts.push({ kind: "progressValue", text: `${used}/${tokenText(full)}` });
  } else if (shown === "percentage") {
    parts.push({ kind: "progressValue", text: percentText(fraction * 100) });
  }
  if (parts.length === 0) {
    return undefined;
  }
  return { id: "context", level, colors: pillColors[level], parts, segments: [] };
}

/** The name of a usage pill. */
export type UsagePillId = "usage5h" | "usage7d" | "usageSpend";

/** The kind in `rateLimits`, the account figure and the word of the option keys of each usage pill. */
const usageSources = {
  usage5h: { kind: "five_hour", account: "fiveHour", word: "Usage5h" },
  usage7d: { kind: "seven_day", account: "sevenDay", word: "Usage7d" },
  usageSpend: { kind: "spend_limit", account: undefined, word: "UsageSpend" },
} as const;

/**
 * The time to a reset as the script writes it (`untilReset`): `5d 19h`, `2h 30m` or `45m`. A time
 * that is less than one minute away, past or not readable gives `undefined`.
 */
function resetText(resetsAt: string | undefined, now: number): string | undefined {
  const at = resetsAt === undefined ? Number.NaN : Date.parse(resetsAt);
  const minutes = Math.floor((at - now) / 60_000);
  if (!(minutes > 0)) {
    return undefined;
  }
  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  if (days > 0) {
    return `${days}d ${hours}h`;
  }
  return hours > 0 ? `${hours}h ${minutes % 60}m` : `${minutes}m`;
}

/**
 * A segment with data (R2.5, DEC-166): it shows while its switch is on and its data is there, with
 * or without an icon and a label. The icon and the label come before the data.
 */
function dataSegment<Id extends Segment["id"]>(
  input: RightGroupInput,
  id: Id,
  key: string,
  data: string | undefined,
): Segment<Id> | undefined {
  if (data === undefined || pickValue(input.options, key) === "off") {
    return undefined;
  }
  return {
    id,
    parts: [
      ...iconParts(input, `${key}Icon`, 0),
      ...labelParts(input, `${key}Label`),
      { kind: "text", text: data },
    ],
  };
}

/** What the figure and the reset time of a usage pill come from. */
type UsageInput = Pick<RightGroupInput, "rateLimits" | "account" | "now" | "options">;

/**
 * The figure of a usage pill: from `rateLimits`, else for `5h` and `7d` from the account data, as
 * the script does. `undefined` when the pill does not show: its switch is off, or no source has
 * a share that is a number.
 */
function usageFigure(input: UsageInput, id: UsagePillId): AccountUsage | undefined {
  const source = usageSources[id];
  if (pickValue(input.options, `statusline${source.word}`) === "off") {
    return undefined;
  }
  const figure =
    input.rateLimits.find((limit) => limit.kind === source.kind) ??
    (source.account === undefined ? undefined : input.account?.[source.account]);
  return figure !== undefined && Number.isFinite(figure.percentUsed) ? figure : undefined;
}

/**
 * The time to a reset that the reset segment of each usage pill shows at `now`, in the order of
 * the pills; `undefined` where the segment does not show. These are the texts of the right group
 * that follow the clock (R16.11): the timer compares them with those of the last draw.
 */
export function usageResetTexts(input: UsageInput): (string | undefined)[] {
  return (["usage5h", "usage7d", "usageSpend"] as const).map((id) => {
    const figure = usageFigure(input, id);
    const isOff = pickValue(input.options, `statusline${usageSources[id].word}Reset`) === "off";
    return figure === undefined || isOff ? undefined : resetText(figure.resetsAt, input.now);
  });
}

/**
 * A usage pill (R2, R3.3): the share of its limit (`usageFigure`). The pill has warning from its
 * warning limit and no level critical; the progress bar breaks at the warning limit.
 */
export function usagePill<Id extends UsagePillId>(
  input: RightGroupInput,
  id: Id,
): PillOf<Id> | undefined {
  const { options } = input;
  const key = `statusline${usageSources[id].word}`;
  const figure = usageFigure(input, id);
  if (figure === undefined) {
    return undefined;
  }
  const percent = figure.percentUsed;
  const warningPercent = numberValue(options, `${key}WarningPercent`);
  const level = usageLevel(percent, warningPercent);
  const fraction = percent / 100;

  const parts: Part[] = [
    ...iconParts(input, `${key}Icon`, fraction),
    ...labelParts(input, `${key}Label`),
  ];
  if (pickValue(options, `${key}ProgressBar`) === "on") {
    parts.push({ kind: "progressBar", fraction, breaks: barBreaks([warningPercent / 100]) });
  }
  if (pickValue(options, `${key}ProgressValue`) === "percentage") {
    parts.push({ kind: "progressValue", text: percentText(percent) });
  }
  const reset = dataSegment(input, "reset", `${key}Reset`, resetText(figure.resetsAt, input.now));
  const segments = reset === undefined ? [] : [reset];
  if (parts.length === 0 && segments.length === 0) {
    return undefined;
  }
  // The cast is safe: each usage pill has the one segment `reset`, and TypeScript cannot narrow
  // `SegmentIds[Id]` to it for a generic `Id`.
  return { id, level, colors: pillColors[level], parts, segments } as PillOf<Id>;
}

/**
 * The icon that the usage credits pill shows for `progress` when it has no progress bar:
 * nf-fa-check_circle, U+F058, "usage credits are on" (the script's `ICON_CREDITS`, DEC-163 point 7).
 */
const checkIconSource = 0xf0_58;

/** An amount as the script writes it (`usd`): whole US dollars, `$40`. */
function dollarText(amount: number): string {
  return `$${Math.round(amount)}`;
}

function positiveAmount(value: number | undefined): number | undefined {
  return value !== undefined && Number.isFinite(value) && value > 0 ? value : undefined;
}

/** The amounts that the pill can use (the script's `readCredits`), or `undefined` with none. */
function readCredits(credits: AccountCredits | undefined): AccountCredits | undefined {
  const totalUsd = positiveAmount(credits?.totalUsd);
  if (credits === undefined || totalUsd === undefined || !Number.isFinite(credits.usedUsd)) {
    return undefined;
  }
  return {
    usedUsd: Math.max(0, credits.usedUsd),
    totalUsd,
    monthlyLimitUsd: positiveAmount(credits.monthlyLimitUsd),
    autoReloadUsd: positiveAmount(credits.autoReloadUsd),
  };
}

/**
 * The money that can be spent this month, the full progress bar (the script's `cap`): the monthly
 * spend limit, or all the credits when they are less. With auto reload only a monthly spend limit
 * stops the spending, so with no limit there is none.
 */
function creditsCap(credits: AccountCredits): number | undefined {
  if (credits.autoReloadUsd !== undefined) {
    return credits.monthlyLimitUsd;
  }
  return Math.min(credits.monthlyLimitUsd ?? credits.totalUsd, credits.totalUsd);
}

/**
 * A segment with its short form of width step 2 (R4.2): the parts that `keep` holds. A short form
 * with no part would hide data that the segment shows, so the segment then has no short form and
 * keeps its parts (a reloads segment with no icon and no label keeps its amount).
 */
function withShort<Id extends Segment["id"]>(
  segment: Segment<Id> | undefined,
  keep: (part: Part) => boolean,
): Segment<Id> | undefined {
  if (segment === undefined) {
    return undefined;
  }
  const short = segment.parts.filter((part) => keep(part));
  return short.length === 0 ? segment : { ...segment, short };
}

/**
 * The total segment and the reloads segment. The total segment shows the credits left when the
 * full progress bar is not all the credits; the reloads segment shows the amount of one reload.
 * Step 2 keeps the amount of the one and the label of the other; an icon stays.
 */
function creditsSegments(
  input: RightGroupInput,
  credits: AccountCredits | undefined,
  cap: number | undefined,
): Segment<"total" | "reloads">[] {
  const left =
    credits !== undefined && cap !== credits.totalUsd
      ? dollarText(credits.totalUsd - credits.usedUsd)
      : undefined;
  const reload =
    credits?.autoReloadUsd === undefined ? undefined : dollarText(credits.autoReloadUsd);
  const total = withShort(
    dataSegment(input, "total", "statuslineUsageCreditsTotal", left),
    (part) => part.kind !== "label",
  );
  const reloads = withShort(
    dataSegment(input, "reloads", "statuslineUsageCreditsReloads", reload),
    (part) => part.kind !== "text",
  );
  return [total, reloads].filter((segment) => segment !== undefined);
}

/**
 * The parts with no progress bar: no amounts, or nothing that stops the spending. The icon
 * `progress` gives the check icon here, and the amount used follows the label when there is one.
 */
function plainCreditsParts(input: RightGroupInput, credits: AccountCredits | undefined): Part[] {
  const icon = iconValue(input.options, "statuslineUsageCreditsIcon", input.names, input.fontCodes);
  const parts: Part[] = [];
  if (icon.kind === "progress") {
    parts.push({ kind: "icon", source: checkIconSource, copy: copyCode(checkIconSource) });
  } else if (icon.kind === "icon") {
    parts.push(icon);
  }
  parts.push(...labelParts(input, "statuslineUsageCreditsLabel"));
  if (credits !== undefined) {
    parts.push({ kind: "text", text: dollarText(credits.usedUsd) });
  }
  return parts;
}

/** The parts with a progress bar against the cap, which breaks where the pill turns critical. */
function barCreditsParts(
  input: RightGroupInput,
  credits: AccountCredits,
  cap: number,
  criticalPercent: number,
): Part[] {
  const { options } = input;
  const fraction = credits.usedUsd / cap;
  const parts: Part[] = [
    ...iconParts(input, "statuslineUsageCreditsIcon", fraction),
    ...labelParts(input, "statuslineUsageCreditsLabel"),
  ];
  if (pickValue(options, "statuslineUsageCreditsProgressBar") === "on") {
    parts.push({ kind: "progressBar", fraction, breaks: barBreaks([criticalPercent / 100]) });
  }
  const shown = pickValue(options, "statuslineUsageCreditsProgressValue");
  if (shown === "units") {
    const text = `${dollarText(credits.usedUsd)}/${dollarText(cap)}`;
    parts.push({ kind: "progressValue", text });
  } else if (shown === "percentage") {
    parts.push({ kind: "progressValue", text: percentText(fraction * 100) });
  }
  return parts;
}

/**
 * The usage credits pill (R2.6, R3.4). It shows while extra usage is not off and the person has a
 * login (DEC-157). What can stop the spending decides its form, as in the script: with a cap the
 * pill has a progress bar and a level; with no amounts, or with auto reload and no monthly spend
 * limit, it has no progress bar and no level.
 */
export function usageCreditsPill(input: RightGroupInput): PillOf<"usageCredits"> | undefined {
  const reason = input.extraUsageDisabledReason;
  const isOff = typeof reason === "string" && reason !== "";
  if (pickValue(input.options, "statuslineUsageCredits") === "off" || !input.hasLogin || isOff) {
    return undefined;
  }
  const credits = readCredits(input.account?.credits);
  const cap = credits === undefined ? undefined : creditsCap(credits);
  const segments = creditsSegments(input, credits, cap);
  if (credits === undefined || cap === undefined) {
    const parts = plainCreditsParts(input, credits);
    if (parts.length === 0 && segments.length === 0) {
      return undefined;
    }
    return { id: "usageCredits", colors: pillColors.good, parts, segments };
  }
  const limits = usageCreditsLimits(input.options);
  const level = usageCreditsLevel((credits.usedUsd / cap) * 100, limits);
  const parts = barCreditsParts(input, credits, cap, limits.criticalPercent);
  if (parts.length === 0 && segments.length === 0) {
    return undefined;
  }
  return { id: "usageCredits", level, colors: pillColors[level], parts, segments };
}

/**
 * The pills of the right group in the order of the screen (R2): the context pill, the usage pills
 * `5h`, `7d` and `spend`, and the usage credits pill. A pill that does not show is left out.
 */
export function rightPills(input: RightGroupInput): Pill[] {
  const pills: (Pill | undefined)[] = [
    contextPill(input),
    usagePill(input, "usage5h"),
    usagePill(input, "usage7d"),
    usagePill(input, "usageSpend"),
    usageCreditsPill(input),
  ];
  return pills.filter((pill) => pill !== undefined);
}
