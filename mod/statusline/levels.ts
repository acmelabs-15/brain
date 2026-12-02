// The levels of SPEC-010 R3 (DEC-132, DEC-137, DEC-138): what the context pill, a usage pill and
// the usage credits pill tell the user to do. A limit counts from its value on, as in the script.
// `values.ts` applies the rules of R3.5 to the option values. These functions also hold the warning
// limit at the critical limit themselves: for the context pill only the two derived limits can
// show that a token limit is above a share limit.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** What a pill tells the user to do (DEC-132). */
export type Level = "good" | "warning" | "critical";

/** The four limits of the context pill (DEC-139), with the option values of R3.2. */
export type ContextLimits = {
  readonly largeWindowWarningTokens: number;
  readonly largeWindowCriticalTokens: number;
  readonly smallWindowWarningPercent: number;
  readonly smallWindowCriticalPercent: number;
};

/** The two limits of the usage credits pill (DEC-137), in percent of the money that can be spent. */
export type UsageCreditsLimits = {
  readonly warningPercent: number;
  readonly criticalPercent: number;
};

function levelOf(value: number, warning: number, critical: number): Level {
  if (value >= critical) {
    return "critical";
  }
  return value >= warning ? "warning" : "good";
}

/**
 * The level of the context pill (R3.2, DEC-138): warning from the smaller of the warning tokens
 * and the warning share of the window, critical from the smaller of the critical tokens and the
 * critical share. A warning limit above the critical limit takes the critical value (R3.5). A
 * window that is not a positive number leaves only the token limits.
 */
export function contextLevel(tokens: number, window: number, limits: ContextLimits): Level {
  const hasWindow = Number.isFinite(window) && window > 0;
  const share = (percent: number): number =>
    hasWindow ? (window * percent) / 100 : Number.POSITIVE_INFINITY;
  const critical = Math.min(
    limits.largeWindowCriticalTokens,
    share(limits.smallWindowCriticalPercent),
  );
  const warning = Math.min(
    limits.largeWindowWarningTokens,
    share(limits.smallWindowWarningPercent),
    critical,
  );
  return levelOf(tokens, warning, critical);
}

/** The level of a usage pill (R3.3): warning from its warning limit. It has no level critical. */
export function usageLevel(percent: number, warningPercent: number): Level {
  return percent >= warningPercent ? "warning" : "good";
}

/**
 * The level of the usage credits pill (R3.4): warning and critical from their limits. A warning
 * limit above the critical limit takes the critical value (R3.5).
 */
export function usageCreditsLevel(percent: number, limits: UsageCreditsLimits): Level {
  const warning = Math.min(limits.warningPercent, limits.criticalPercent);
  return levelOf(percent, warning, limits.criticalPercent);
}
