// The state declaration of the Brain mod. Claude Code reads it only at this path (RES-288).
// Each key starts with the name of its feature, such as `statuslineTick` (DEC-164).
declare module "claude-code" {
  interface PluginState {
    brain: {
      /** The flag of the session-end message, kept with `lasts: "transcript"` (SPEC-010 R8.4). */
      statuslineSessionEnd: "open" | "sent" | { compactedAtTokens: number };
      /**
       * The fixed cut of the directory name for this session only, which the key `t` of the
       * directory pill sets (SPEC-010 R15.6, agent's choice 42). It has no `lasts`: it stays
       * through a reload of the mod and ends with the session. Absent: the option decides.
       */
      statuslineSessionDirectoryCut: "on" | "off";
    };
  }
}
