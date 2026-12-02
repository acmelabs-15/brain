// The only file of the statusline feature that calls the mods API (SPEC-010 "Code Style"). It
// turns the answers of the API into plain inputs for the plain functions. Each call here catches
// its own error, because one error stops the full mod (DEC-164).
// Mod code: no `node:`, no `Bun`, no `setTimeout`, static imports with no extension (RES-295).
import type { EngineInterface, Timer } from "claude-code";

import { askAccountData, isAccountDataOn, isVariableSet } from "./account";
import type { AccountCalls, AccountEnvironment } from "./account";
import type { AccountFile } from "./account-file";
import { accountFileAt, accountFilePath } from "./account-file";
import type { OptionValues } from "./values";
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
  if (path === undefined) {
    return undefined;
  }
  // `claude plugin validate` refuses `$.fs` as a value: each call is spelled at its call site.
  return accountFileAt(
    {
      stat: (file) => $.fs.stat(file),
      read: (file) => $.fs.read(file),
      write: (file, data, options) => $.fs.write(file, data, options),
    },
    path,
  );
}

/**
 * The facts of the environment for the gates of R6.1 and R6.2. `$.env.get` takes literal names,
 * so `claude plugin validate` lists them. A token variable is read only to know that it is set:
 * its value goes into `isVariableSet` and nowhere else (R6, "Boundaries").
 */
async function accountEnvironment($: EngineInterface): Promise<AccountEnvironment> {
  const nonessentialTrafficOff = isVariableSet(
    await $.env.get("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"),
  );
  const tokenVariableSet =
    isVariableSet(await $.env.get("ANTHROPIC_AUTH_TOKEN")) ||
    isVariableSet(await $.env.get("CLAUDE_CODE_OAUTH_TOKEN"));
  return {
    nonessentialTrafficOff,
    tokenVariableSet,
    configDir: await $.env.get("CLAUDE_CONFIG_DIR"),
    home: await $.env.get("HOME"),
  };
}

/** The mods API calls of one round of the account data. */
function accountCalls($: EngineInterface): AccountCalls {
  return {
    environment: () => accountEnvironment($),
    authorize: () => $.session.authorize(),
    readText: (path) => $.fs.read(path),
    fetch: (url, init) => $.http.fetch(url, { ...init, headers: { ...init.headers } }),
  };
}

/** The version of the plugin from its `plugin.json`, for the client name, or unknown. */
async function pluginVersion($: EngineInterface): Promise<string | undefined> {
  try {
    const text = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`);
    const manifest: unknown = JSON.parse(text);
    const version =
      typeof manifest === "object" && manifest !== null && "version" in manifest
        ? manifest.version
        : undefined;
    return typeof version === "string" ? version : undefined;
  } catch {
    return undefined;
  }
}

/** The one timer of the account data in this copy of the mod. A reload stops it (R1.4). */
let accountTimer: Timer | undefined;

/** The count of starts in this copy of the mod: only the last start may set the timer. */
let accountStarts = 0;

async function startRounds($: EngineInterface, options: OptionValues): Promise<void> {
  // A start that runs again in the same copy of the mod replaces the timer: one timer (R9.6).
  accountStarts += 1;
  const start = accountStarts;
  accountTimer?.cancel();
  accountTimer = undefined;
  // The options are fixed for one copy of the mod: a change reloads the mod and runs the start
  // again (R9.6). So a switch read here holds for each round of this copy.
  if (!isAccountDataOn(options)) {
    return;
  }
  const file = await openAccountFile($);
  if (file === undefined) {
    return;
  }
  const calls = accountCalls($);
  const version = await pluginVersion($);
  if (start !== accountStarts) {
    // A later start runs: it sets the timer.
    return;
  }
  let running = false;
  const round = async (): Promise<void> => {
    if (running) {
      return;
    }
    running = true;
    try {
      await askAccountData({ calls, file, options, version, now: await $.clock.now() });
    } catch (error) {
      $.ui.log(`statusline account data: ${String(error)}`, { to: "debug" });
    } finally {
      running = false;
    }
  };
  // Each minute a session looks in the shared file for an address that is due. A quiet minute
  // costs 2 file calls; the rates of R6.3 decide when a request goes out.
  accountTimer = $.clock.every(60_000, () => {
    void round();
  });
  await round();
}

/**
 * The start of the account data (R6): with both switches on and the version gate passed, one
 * round now and one each minute. A round asks an address only when the shared file says that it
 * is due. The timer stops at a reload, and a start that runs again opens the file again (R9.6).
 * It never rejects: an error goes to the debug log.
 */
export async function startAccountData($: EngineInterface, options: OptionValues): Promise<void> {
  try {
    await startRounds($, options);
  } catch (error) {
    $.ui.log(`statusline account data: ${String(error)}`, { to: "debug" });
  }
}
