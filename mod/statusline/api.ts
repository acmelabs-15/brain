// The only file of the statusline feature that calls the mods API (SPEC-010 "Code Style"). It
// turns the answers of the API into plain inputs for the plain functions. Each call here catches
// its own error, because one error stops the full mod (DEC-164).
// Mod code: no `node:`, no `Bun`, no `setTimeout`, static imports with no extension (RES-295).
import type { EngineInterface } from "claude-code";

import type { AccountFile } from "./account-file";
import { accountFileAt, accountFilePath } from "./account-file";
import { meetsVersionGate } from "./version-gate";

/** The Claude Code version, as `$.session.version()` gives it (RES-295), or unknown. */
async function claudeCodeVersion($: EngineInterface): Promise<string | undefined> {
  try {
    const answer = await $.session.version();
    return answer.base ?? answer.version;
  } catch {
    return undefined;
  }
}

/**
 * The shared account file of R6.5, `statusline-account.json` in `CLAUDE_PLUGIN_DATA`, which only
 * `$.process.hookEnv()` gives (RES-295). `undefined` below 2.1.334 (R1.2, agent's choice 23) and
 * when the data folder is not known: the mod then writes no file and asks no address. It makes two
 * API calls, so the start function opens the file once and keeps it. The file keeps no contents
 * in memory, so each read goes to the disk, and a start that runs again reads it again (R9.6).
 */
export async function openAccountFile($: EngineInterface): Promise<AccountFile | undefined> {
  if (!meetsVersionGate(await claudeCodeVersion($))) {
    return undefined;
  }
  let env: Record<string, string>;
  try {
    env = await $.process.hookEnv();
  } catch {
    return undefined;
  }
  const path = accountFilePath(env.CLAUDE_PLUGIN_DATA);
  return path === undefined ? undefined : accountFileAt($.fs, path);
}
