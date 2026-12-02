// Fast mode in the keyboard focus of the statusline (SPEC-010 R15.4, R15.7, DEC-187, DEC-190):
// the rules that say whether fast mode can be used now. The hint `f` and the key `f` of the model
// pill use them (`focus.ts`), and the FAST MODE control of the Model dialog.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/**
 * Whether a model id, as `$.session.model()` gives it, names a Haiku model. Fast mode does not
 * run on Haiku (R15.4, R15.7). An unknown model is not Haiku.
 */
export function isHaiku(modelId: string | undefined): boolean {
  return modelId !== undefined && modelId.toLowerCase().includes("haiku");
}
