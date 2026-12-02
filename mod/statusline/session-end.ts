// The session-end message of the statusline feature (SPEC-010 R8, DEC-143 to DEC-146): at the
// level critical of the context pill, the mod tells the main agent one time to prepare the end of
// the session. `api.ts` gives the mods API calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { contextLevel } from "./levels";
import { contextLimits, isStatuslineOn, pickValue } from "./values";
import type { OptionValues } from "./values";
import { meetsVersionGate } from "./version-gate";

/**
 * The flag of the session-end message, a `$.state` value with `lasts: "transcript"` (R8.4). A
 * value never written reads as `open`, so `/clear` makes the message ready again by itself.
 * - `open`: the mod sends the message when the context gets to critical.
 * - `sent`: the message went in this conversation.
 * - `compacted`: a compaction came. The figures can be those of before the compaction, so the
 *   message is ready again from the first figures below critical (agent's choice).
 */
export type SessionEndFlag = "open" | "sent" | "compacted";

/** The flag and its version, as `$.state.get` gives them. */
export type FlagRead = { readonly value?: SessionEndFlag; readonly version: number };

/** The mods API calls of the session-end message. */
export type SessionEndCalls = {
  /** The Claude Code version from `$.session.version()`, or unknown. */
  readonly version: () => Promise<string | undefined>;
  /** `$.state.get` of the flag. */
  readonly readFlag: () => Promise<FlagRead>;
  /** `$.state.set` of the flag with `lasts: "transcript"` and `ifVersion`. */
  readonly writeFlag: (
    value: SessionEndFlag,
    ifVersion: number,
  ) => Promise<{ readonly isSet: boolean; readonly version: number }>;
  /** `$.session.append` of a `user` row with this text and no `name` (RES-283). */
  readonly append: (text: string) => Promise<void>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** The figures of the context: `$.session.usage().context` or `e.context` of `session.measure`. */
export type ContextReading = { readonly tokens?: number; readonly window: number };

// The text of DEC-146. It is fixed and no option (R8.3).
const TEXT = `The context of this session is at its critical level: {used} of {window} tokens are used. Prepare the end of this session now.

1. Tell the user at once that you prepare the end of the session, and why.
2. Bring the work in progress to a safe point. Wait for each sub-agent and each workflow that runs, and handle its result as usual.
3. Make each change that the next session needs to continue with no problem. Put no state, no log and no "start from here" note into a file; that is against the Brain rules. That information goes into the prompt of step 5.
4. If the user asks for new work, do not start it. Tell the user that the next session does it, and put it into the prompt of step 5.
5. As the last thing, give the user the prompt that starts the next session.
   - In a git worktree: tell the user, outside the prompt, to start the next session in the main checkout, with the cd command. The prompt tells the next agent to switch into this worktree first.
   - In all other cases: tell the user to run /clear first, then give the prompt.`;

/** A whole number with a comma between each group of three digits, such as `1,000,000`. */
function groupDigits(value: number): string {
  return String(Math.round(value)).replaceAll(/\B(?=(?:\d{3})+$)/gu, ",");
}

/** The text of the session-end message with the figures of this moment (R8.3). */
export function sessionEndText(used: number, window: number): string {
  return TEXT.replace("{used}", groupDigits(used)).replace("{window}", groupDigits(window));
}

/** The message goes only while `statusline` and `statuslineSessionEndMessage` are `on` (DEC-145). */
export function isSessionEndMessageOn(options: OptionValues): boolean {
  return isStatuslineOn(options) && pickValue(options, "statuslineSessionEndMessage") === "on";
}

/**
 * The check of R8.2, after a response of a turn and after each turn. At the level critical of
 * R3.2 with the flag `open`, it writes `sent` and then sends the message. The write takes
 * `ifVersion`, so two checks at one time send one message. Below critical, a flag `compacted`
 * goes back to `open`. Screen reader mode is no gate (DEC-161). Below 2.1.334 nothing goes
 * (agent's choice 23). A failed append goes to the debug log and puts the flag back to `open`.
 */
export async function checkSessionEnd(
  calls: SessionEndCalls,
  options: OptionValues,
  context: ContextReading,
): Promise<void> {
  const { tokens, window } = context;
  if (!isSessionEndMessageOn(options) || tokens === undefined) {
    return;
  }
  const isCritical = contextLevel(tokens, window, contextLimits(options)) === "critical";
  const flag = await calls.readFlag();
  if (!isCritical) {
    if (flag.value === "compacted") {
      await calls.writeFlag("open", flag.version);
    }
    return;
  }
  if (flag.value === "sent" || flag.value === "compacted") {
    return;
  }
  if (!meetsVersionGate(await calls.version())) {
    return;
  }
  const written = await calls.writeFlag("sent", flag.version);
  if (!written.isSet) {
    return;
  }
  try {
    await calls.append(sessionEndText(tokens, window));
  } catch (error) {
    calls.log(`statusline session-end message: ${String(error)}`);
    await calls.writeFlag("open", written.version);
  }
}

/**
 * A compaction of the main conversation (`session.compact`, R8.4): the message is ready again when
 * critical comes again. The flag becomes `compacted`, not `open`, because the figures can stay
 * those of before the compaction until the next answer.
 */
export async function noteCompaction(calls: SessionEndCalls, options: OptionValues): Promise<void> {
  if (!isSessionEndMessageOn(options)) {
    return;
  }
  const flag = await calls.readFlag();
  if (flag.value === "compacted" || !meetsVersionGate(await calls.version())) {
    return;
  }
  await calls.writeFlag("compacted", flag.version);
}
