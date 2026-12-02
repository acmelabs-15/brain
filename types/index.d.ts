// The state declaration of the Brain mod. Claude Code reads it only at this path (RES-288).
// Each key starts with the name of its feature, such as `statuslineTick` (DEC-164).
declare module "claude-code" {
  interface PluginState {
    brain: {
      /** The flag of the session-end message, kept with `lasts: "transcript"` (SPEC-010 R8.4). */
      statuslineSessionEnd: "open" | "sent" | { compactedAtTokens: number };
    };
  }
}
