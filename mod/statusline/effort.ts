// The effort level of the model pill (SPEC-010 R2.3, R16.9; DEC-151, DEC-187): the newer of two
// notes gives it, the last `turn.step` of the main conversation or the last text of the live
// `Welcome` site. Before the first note, and for a text that names no effort level: the variable
// `CLAUDE_CODE_EFFORT_LEVEL`, else the saved setting of the model, else `medium`.
// The notes and the other sources are fields of the session value. `session-events.ts` writes the
// notes and `session-read.ts` the other sources; this file only picks one.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { SessionValue } from "./atoms";

/** The fields of the session value that give the effort level (R16.9). */
export type EffortFields = Pick<
  SessionValue,
  "effortStep" | "effortWelcome" | "effortNewer" | "effortVariable" | "effortSaved"
>;

// The text of the `Welcome` site, tested on Claude Code 2.1.334 (RES-272, DEC-151).
const WELCOME_EFFORT = /^.+ with (?<level>low|medium|high|xhigh|max) effort$/u;

/** The five effort levels: the variable counts only when it holds one of them (R2.3). */
const VARIABLE_EFFORT = /^(?:low|medium|high|xhigh|max)$/u;

/** The last step of the chain: the default effort level of each model (DEC-187, RES-302). */
const DEFAULT_EFFORT = "medium";

function nonEmptyText(value: unknown): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

function asRecord(value: unknown): Readonly<Record<string, unknown>> | undefined {
  return typeof value === "object" && value !== null
    ? (value as Readonly<Record<string, unknown>>)
    : undefined;
}

/**
 * The saved effort level of a model: `effortLevel` of its entry in the saved settings, the value
 * of `$.settings.read({ key: "modelSettings" })`. Absent with no model id and with no entry.
 */
export function savedEffort(
  savedSettings: unknown,
  modelId: string | undefined,
): string | undefined {
  if (modelId === undefined) {
    return undefined;
  }
  return nonEmptyText(asRecord(asRecord(savedSettings)?.[modelId])?.effortLevel);
}

/**
 * The effort level of the session, which the model pill shows and the Model dialog opens with
 * (R16.9). A `turn.step` that is the newer note gives its effort level; it is `undefined`, for no
 * effort segment, on a model with no effort level. Else the `Welcome` text gives the effort level
 * that it names. A text that names none goes on to the chain, and an older `turn.step` counts
 * for nothing then.
 */
export function effortLevel(session: EffortFields): string | undefined {
  if (session.effortNewer === "step") {
    return nonEmptyText(session.effortStep?.level);
  }
  const welcome = WELCOME_EFFORT.exec(session.effortWelcome ?? "")?.groups?.level;
  const variable = VARIABLE_EFFORT.exec(session.effortVariable ?? "")?.[0];
  return welcome ?? variable ?? session.effortSaved ?? DEFAULT_EFFORT;
}
