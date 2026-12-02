// The one version gate of the statusline feature (SPEC-010 R1.2, agent's choice 23, DEC-147).
// Below 2.1.334 the mod draws nothing, asks no address, writes no file and sends no session-end
// message, because on 2.1.332 and older `$.fs.write` ignores `ifVersion` (RES-295).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

const MINIMUM: readonly [number, number, number] = [2, 1, 334];

/**
 * Whether the Claude Code version passes the gate. A development build counts as the release
 * that it is built from. An unknown version passes (agent's choice 2).
 */
export function meetsVersionGate(version?: string): boolean {
  const groups = /^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)/u.exec(version ?? "")?.groups;
  if (groups === undefined) {
    return true;
  }
  const parts = [Number(groups.major), Number(groups.minor), Number(groups.patch)];
  for (const [index, minimum] of MINIMUM.entries()) {
    const part = parts[index] ?? 0;
    if (part !== minimum) {
      return part > minimum;
    }
  }
  return true;
}
