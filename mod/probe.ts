// The call probe of SPEC-010 task 03. A throwaway: the last commit of the task removes it.
// It runs only in a test session whose base URL is a local stand-in, so a person's own session
// never runs it. It proves each mods API call that the spec needs, and writes what each call gave
// to `brain-probe.json` in the data folder of the plugin and in the working directory.
import type { EngineInterface } from "claude-code";

type Result = Record<string, unknown>;

/** The ticks of the probe timer, shown at the `StatusLine` site. */
let ticks = 0;
/** True after `startProbe` found a test session. */
let isOn = false;

function errorText(error: unknown): string {
  return String(error).slice(0, 300);
}

/** Whether this session is a test session: its base URL is a local stand-in. */
async function isProbeSession($: EngineInterface): Promise<boolean> {
  const baseUrl = await $.env.get("ANTHROPIC_BASE_URL");
  return baseUrl?.startsWith("http://127.0.0.1") === true;
}

async function probeVersion($: EngineInterface): Promise<unknown> {
  try {
    return await $.session.version();
  } catch (error) {
    return { threw: errorText(error) };
  }
}

async function probeInfo($: EngineInterface): Promise<unknown> {
  try {
    const info = await $.session.info();
    return { isScreenReader: info.isScreenReader ?? "absent", platform: info.platform };
  } catch (error) {
    return { threw: errorText(error) };
  }
}

async function probeStatusLineSetting($: EngineInterface): Promise<unknown> {
  try {
    const value: unknown = await $.settings.read({ key: "statusLine" });
    return { value: value ?? "undefined" };
  } catch (error) {
    return { threw: errorText(error) };
  }
}

/** Reads `.claude.json` of the config folder; only a throwaway folder, never a person's file. */
async function probeConfigFile($: EngineInterface): Promise<unknown> {
  try {
    const configDir = await $.env.get("CLAUDE_CONFIG_DIR");
    if (configDir === undefined) {
      return { skipped: "no CLAUDE_CONFIG_DIR" };
    }
    const file = `${configDir.replace(/\/+$/u, "")}/.claude.json`;
    const config = JSON.parse(await $.fs.read(file)) as Record<string, unknown>;
    const account = config["oauthAccount"] as Record<string, unknown> | undefined;
    const org = account?.["organizationUuid"];
    return {
      file,
      keys: Object.keys(config),
      organizationUuid: typeof org === "string" ? org : "absent",
    };
  } catch (error) {
    return { threw: errorText(error) };
  }
}

/** Reads the name list of R5.5 (285 KB) from the plugin folder. */
async function probeNameList($: EngineInterface): Promise<unknown> {
  try {
    const file = `${$.plugin.root}/mod/statusline/data/nerd-font-names.txt`;
    const started = Date.now();
    const text = await $.fs.read(file);
    const lines = text.split("\n");
    const worktree = lines.find((line) => line.startsWith("nf-cod-worktree_small "));
    return {
      file,
      chars: text.length,
      lines: lines.length,
      firstLineIsComment: lines[0]?.startsWith("#") === true,
      worktreeLine: worktree ?? "absent",
      ms: Date.now() - started,
    };
  } catch (error) {
    return { threw: errorText(error) };
  }
}

/** Finds the data folder of the plugin, then writes a file there with and without `ifVersion`. */
async function probeDataFolder($: EngineInterface): Promise<{ result: unknown; folder?: string }> {
  const result: Result = {};
  let folder: string | undefined;
  try {
    result["envGet"] = (await $.env.get("CLAUDE_PLUGIN_DATA")) ?? "undefined";
  } catch (error) {
    result["envGet"] = { threw: errorText(error) };
  }
  try {
    const hookEnv = await $.process.hookEnv();
    folder = hookEnv["CLAUDE_PLUGIN_DATA"];
    result["hookEnv"] = folder ?? "undefined";
  } catch (error) {
    result["hookEnv"] = { threw: errorText(error) };
  }
  if (folder === undefined) {
    return { result };
  }
  const file = `${folder}/statusline-probe.json`;
  try {
    const created = await $.fs.write(file, "1", { ifVersion: 0 });
    const held = await $.fs.stat(file);
    const next = await $.fs.write(file, "2", { ifVersion: held.version ?? -1 });
    const stale = await $.fs.write(file, "3", { ifVersion: held.version ?? -1 });
    const again = await $.fs.write(file, "4", { ifVersion: 0 });
    result["writes"] = {
      file,
      createWhileAbsent: created,
      statVersion: held.version ?? "absent",
      writeAtThatVersion: next,
      writeAtTheOldVersion: stale,
      createWhilePresent: again,
      textAfter: await $.fs.read(file),
    };
  } catch (error) {
    result["writes"] = { threw: errorText(error) };
  }
  return { result, folder };
}

/** The 1-second repaint of R1.4. */
function startClock($: EngineInterface): unknown {
  try {
    $.clock.every(1000, () => {
      ticks += 1;
      $.ui.invalidate("ui.render");
    });
    return "started";
  } catch (error) {
    return { threw: errorText(error) };
  }
}

/**
 * The request form of R6.2, as a type check only. Nothing calls it, so no request goes out.
 */
export function usageRequestForm($: EngineInterface, handle: string): Promise<unknown> {
  return $.http.fetch("https://api.anthropic.com/api/oauth/usage", {
    auth: handle,
    headers: { "anthropic-beta": "oauth-2025-04-20", "user-agent": "brain-statusline/0.13.0" },
    timeoutMs: 15_000,
    redirect: "manual",
  });
}

/** Runs each probe and writes the results. Called from the one `session.start` hook. */
export async function startProbe($: EngineInterface): Promise<void> {
  if (!(await isProbeSession($))) {
    return;
  }
  isOn = true;
  const data = await probeDataFolder($);
  const results: Result = {
    pluginRoot: $.plugin.root,
    pluginName: $.plugin.name,
    version: await probeVersion($),
    info: await probeInfo($),
    statusLineSetting: await probeStatusLineSetting($),
    configFile: await probeConfigFile($),
    nameList: await probeNameList($),
    dataFolder: data.result,
    clock: startClock($),
  };
  const text = JSON.stringify(results, null, 1);
  $.ui.log(`brain-probe: ${JSON.stringify(results)}`, { to: "debug" });
  $.ui.log("brain-probe: start done");
  if (data.folder !== undefined) {
    await $.fs.write(`${data.folder}/brain-probe.json`, text);
  }
  await $.fs.write("brain-probe.json", text);
}

/** The ticks of the timer in a test session; undefined elsewhere, so the probe draws nothing. */
export function probeTicks(): number | undefined {
  return isOn ? ticks : undefined;
}
