import { describe, expect, test } from "bun:test";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { sessionAtom } from "../atoms";
import type { SessionValue } from "../atoms";
import { newDrawState } from "../draw";
import { atSessionState } from "../session-read";
import { ON, PROPS, ROOT, draw, readValues, standIn, typicalFacts } from "./draw-stand-in";
import type { SessionFacts, StandInCalls } from "./draw-stand-in";

// SPEC-010 R16.3 and R16.5: the events that change the session value, at seam 2 (Testing
// Strategy). The stand-in for the mods API has the state values with the rules of Claude Code
// (R16.13). A test raises an event as Claude Code does: it calls the function of
// `session-read.ts` that the hook of `api.ts` calls in a session, with what the event holds.

/**
 * A session after its start: the session read and the gate read wrote their state values, and
 * the statusline drew one time, with the write that follows that draw.
 */
async function startedSession(
  change: Partial<StandInCalls> = {},
  facts: SessionFacts = typicalFacts,
) {
  const host = standInHost({ memory: newDrawState });
  const calls = standIn(change, facts, host);
  const site = host.site(() => draw(calls, ON, PROPS, host.memory));
  await readValues(calls, host.memory);
  await site.draw();
  await host.settle();
  /** The session value that the host holds now. */
  async function sessionNow(): Promise<SessionValue | undefined> {
    const { value } = await host.state.get<SessionValue>(sessionAtom.ref);
    return value;
  }
  return { host, calls, site, sessionNow };
}

describe("session.state (R16.3)", () => {
  test("at idle the session read runs: the session value has the new directory, and the site draws one time", async () => {
    let directory = ROOT;
    const { host, calls, site, sessionNow } = await startedSession({
      cwd: () => Promise.resolve(directory),
    });
    const draws = site.trees.length;
    // The person typed `!cd mod`: no other event tells the new directory (RES-308).
    directory = `${ROOT}/mod`;

    atSessionState(host.memory, calls, ON, { status: "busy" });
    await host.settle();
    expect(await sessionNow()).toMatchObject({ directory: ROOT });

    atSessionState(host.memory, calls, ON, { status: "idle" });
    await host.settle();

    expect(await sessionNow()).toMatchObject({ directory: `${ROOT}/mod` });
    expect(site.trees).toHaveLength(draws + 1);
  });
});
