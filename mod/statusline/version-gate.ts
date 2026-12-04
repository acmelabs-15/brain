// The one version gate of the statusline feature (SPEC-010 R1.2, agent's choice 23; DEC-218, which
// changes DEC-147). Below 2.1.335 the mod draws nothing, asks no address, writes no file and sends
// no session-end message. 2.1.334 does not let a hook of `session.start` register a hook
// (R16.14), and on 2.1.332 and older `$.fs.write` ignores `ifVersion` (RES-295). The file also
// has the rule of the gates of R1.2 that the host value holds (`isGateClosed`).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { HostValue } from "./atoms";

const MINIMUM: readonly [number, number, number] = [2, 1, 335];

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

/**
 * Whether a gate of R1.2 that the host value holds is closed: the managed settings name a
 * `statusLine` command, the session is in screen reader mode, or the version of Claude Code is below the version gate. The
 * draw then gives `next(e)` (R1.3), and only the gate read runs (R16.11, agent's choice 94): the
 * session read, the git read, the pull request read and the account read each ask here at their
 * start, with the host value of the writer's copy. A host value that no gate read wrote yet has
 * no closed gate.
 */
export function isGateClosed(host: HostValue | undefined): boolean {
  return (
    host !== undefined &&
    (host.commandSet || host.isScreenReader || !meetsVersionGate(host.version))
  );
}
