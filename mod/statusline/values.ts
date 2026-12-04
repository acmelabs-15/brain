// The option values of the statusline: what the mod uses for each value that it gets from
// `register(on, options)` (SPEC-010 R9.5). A number option declares no `min` and no `max`
// (DEC-134), so this code applies the rules of R3.5 to each number. An icon option takes the
// forms of R5.1, and a value that the mod cannot use gives the default (R5.4).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { CopyCodeError, copyCode } from "./copy-code";
import type { FixedCut } from "./cut";
import { iconSource } from "./icons";
import type { NameList } from "./icons";
import type { ContextLimits, UsageCreditsLimits } from "./levels";
import { leastCutLength, statuslineOptions } from "./options";
import type { NumberOption, TextOption } from "./options";

/** The option values as the second argument of `register` gives them, by key. */
export type OptionValues = Readonly<Record<string, unknown>>;

function numberOption(key: string): NumberOption {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "number") {
    throw new Error(`${key} is not a number option of the statusline`);
  }
  return option;
}

/**
 * The value of a number option by the rules of R3.5: a value that is not a finite number, or is
 * below 0, gives the default; a percent above 100 gives 100. A cut length, in cells, is a whole
 * number from 9 (R4.1, the agent's choice 25): a number that is not whole gives the whole number
 * below it, and a number below 9 gives 9.
 */
export function numberValue(options: OptionValues, key: string): number {
  const option = numberOption(key);
  const value = options[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return option.default;
  }
  if (option.unit === "cells") {
    return Math.max(leastCutLength, Math.floor(value));
  }
  return option.unit === "percent" ? Math.min(value, 100) : value;
}

/** The value of a pick option: a value that is not in its list gives the default (DEC-134). */
export function pickValue(options: OptionValues, key: string): string {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "pick") {
    throw new Error(`${key} is not a pick option of the statusline`);
  }
  const value = options[key];
  return typeof value === "string" && option.values.includes(value) ? value : option.default;
}

/** The main switch `statusline` is `on`. Its default is `off` (DEC-131). */
export function isStatuslineOn(options: OptionValues): boolean {
  return pickValue(options, "statusline") === "on";
}

/** The four limits of the context pill (R3.2). A warning limit above its critical limit takes the critical value. */
export function contextLimits(options: OptionValues): ContextLimits {
  const largeWindowCriticalTokens = numberValue(
    options,
    "statuslineContextLargeWindowCriticalTokens",
  );
  const smallWindowCriticalPercent = numberValue(
    options,
    "statuslineContextSmallWindowCriticalPercent",
  );
  return {
    largeWindowWarningTokens: Math.min(
      numberValue(options, "statuslineContextLargeWindowWarningTokens"),
      largeWindowCriticalTokens,
    ),
    largeWindowCriticalTokens,
    smallWindowWarningPercent: Math.min(
      numberValue(options, "statuslineContextSmallWindowWarningPercent"),
      smallWindowCriticalPercent,
    ),
    smallWindowCriticalPercent,
  };
}

/** The two limits of the usage credits pill (R3.4). A warning limit above the critical limit takes the critical value. */
export function usageCreditsLimits(options: OptionValues): UsageCreditsLimits {
  const criticalPercent = numberValue(options, "statuslineUsageCreditsCriticalPercent");
  return {
    warningPercent: Math.min(
      numberValue(options, "statuslineUsageCreditsWarningPercent"),
      criticalPercent,
    ),
    criticalPercent,
  };
}

/** The length option of each cut switch (R9.1). */
const cutLengthKeys = {
  statuslineDirectoryCut: "statuslineDirectoryCutLength",
  statuslineRepoCut: "statuslineRepoCutLength",
  statuslineRepoBranchCut: "statuslineRepoBranchCutLength",
} as const;

/** The switch option of a fixed cut: of the directory name, the repo name or the branch name. */
export type CutSwitchKey = keyof typeof cutLengthKeys;

/** The fixed cut that the options give a name (R4.1): its switch and its length. */
export function fixedCutOf(options: OptionValues, key: CutSwitchKey): FixedCut {
  return {
    on: pickValue(options, key) === "on",
    length: numberValue(options, cutLengthKeys[key]),
  };
}

/** What an icon option gives the pill: no icon, the progress icon, the host logo, or a copy. */
export type IconValue =
  | { readonly kind: "none" }
  | { readonly kind: "progress" }
  | { readonly kind: "host" }
  | { readonly kind: "icon"; readonly source: number; readonly copy: number };

function iconOption(key: string): TextOption {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "text" || !option.values.includes("name")) {
    throw new Error(`${key} is not an icon option of the statusline`);
  }
  return option;
}

function readIcon(
  value: unknown,
  option: TextOption,
  names: NameList,
  fontCodes: ReadonlySet<number> | undefined,
): IconValue | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const text = value.trim();
  if (text === "none" || text === "progress" || text === "host") {
    return option.values.includes(text) ? { kind: text } : undefined;
  }
  const source = iconSource(text, names);
  if (source === undefined || (fontCodes !== undefined && !fontCodes.has(source))) {
    return undefined;
  }
  try {
    return { kind: "icon", source, copy: copyCode(source) };
  } catch (error) {
    // A code that gets no copy code is a value that the mod cannot use (R5.4).
    if (error instanceof CopyCodeError) {
      return undefined;
    }
    throw error;
  }
}

/**
 * The icon of an icon option (R5.1). An empty text, a name or code that the list does not hold,
 * `progress` or `host` on an option that does not take it, and a code that the built font does not
 * hold each give the default of the option (R5.4). `fontCodes` is the record of the font build;
 * with no record each code counts as present. A default that the built font does not hold gives no
 * icon.
 */
export function iconValue(
  options: OptionValues,
  key: string,
  names: NameList,
  fontCodes?: ReadonlySet<number>,
): IconValue {
  const option = iconOption(key);
  return (
    readIcon(options[key], option, names, fontCodes) ??
    readIcon(option.default, option, names, fontCodes) ?? { kind: "none" }
  );
}
