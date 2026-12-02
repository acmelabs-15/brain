// The option values of the statusline: what the mod uses for each value that it gets from
// `register(on, options)` (SPEC-010 R9.5). A number option declares no `min` and no `max`
// (DEC-134), so this code applies the rules of R3.5 to each number.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { ContextLimits, UsageCreditsLimits } from "./levels";
import { statuslineOptions } from "./options";
import type { NumberOption } from "./options";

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
 * below 0, gives the default; a percent above 100 gives 100.
 */
export function numberValue(options: OptionValues, key: string): number {
  const option = numberOption(key);
  const value = options[key];
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) {
    return option.default;
  }
  return option.unit === "percent" ? Math.min(value, 100) : value;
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
