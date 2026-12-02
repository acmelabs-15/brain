// The effort level of the model pill (SPEC-010 R2.3, DEC-151): a chain of sources. From the first
// `turn.step` its typed value wins. Before it, the text of the `Welcome` site when it matches the
// strict pattern, else the saved setting of the model, else no effort segment until the first turn.
// `api.ts` reads the sources; this file only picks one.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** The sources of the effort level, as `api.ts` reads them. */
export type EffortSources = {
  /**
   * The last `turn.step` event, absent before the first turn. Its `effort` is `e.effort`, which is
   * absent on a model with no effort (RES-272).
   */
  readonly turnStep?: { readonly effort?: string };
  /** `props.model` of the `Welcome` site, such as `Haiku 5.5 with low effort`. */
  readonly welcomeText?: string;
  /** The value of `$.settings.read({ key: "modelSettings" })`, as it comes. */
  readonly savedSettings?: unknown;
};

// The text of the `Welcome` site, tested on Claude Code 2.1.334 (RES-272, DEC-151).
const WELCOME_EFFORT = /^(?:.+) with (?<level>low|medium|high|xhigh|max) effort$/u;

function nonEmptyText(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function savedEffort(savedSettings: unknown, modelId: string | undefined): string | undefined {
  if (modelId === undefined || typeof savedSettings !== "object" || savedSettings === null) {
    return undefined;
  }
  const model: unknown = (savedSettings as Readonly<Record<string, unknown>>)[modelId];
  if (typeof model !== "object" || model === null) {
    return undefined;
  }
  return nonEmptyText((model as Readonly<Record<string, unknown>>).effortLevel);
}

/**
 * The effort level of the model pill, or `undefined` for no effort segment. `modelId` is
 * `$.session.model()`, the key of the saved setting.
 */
export function effortLevel(sources: EffortSources, modelId?: string): string | undefined {
  if (sources.turnStep !== undefined) {
    return nonEmptyText(sources.turnStep.effort);
  }
  const welcome = WELCOME_EFFORT.exec(sources.welcomeText ?? "")?.groups?.level;
  return welcome ?? savedEffort(sources.savedSettings, modelId);
}
