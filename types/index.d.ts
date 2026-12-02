// The state declaration of the Brain mod. Claude Code reads it only at this path (RES-288).
// Each key starts with the name of its feature, such as `statuslineTick` (DEC-164).
declare module "claude-code" {
  interface PluginState {
    brain: Record<never, never>;
  }
}
