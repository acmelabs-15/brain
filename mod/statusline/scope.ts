// The scope read (SPEC-010 R9.5, DEC-215): the option values at the scope of the plugin. Claude
// Code gives `register` the values of the user settings, of `--settings` and of the managed
// settings, and leaves out an entry of the project settings and of the local settings. So the mod
// reads the key `pluginConfigs` itself, one time for each copy of the mod. `api.ts` gives the
// mods API calls; a test gives a stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { OptionValues } from "./values";

/** The mods API calls of the scope read, each as `api.ts` spells it. */
export type ScopeCalls = {
  /** `$.settings.read` of the key `pluginConfigs`; no value where no file has the key. */
  readonly pluginConfigs: {
    /** With no source: the merge of Claude Code over each settings file. */
    readonly merged: () => Promise<unknown>;
    /** With the source `project`: `.claude/settings.json` of the project. */
    readonly project: () => Promise<unknown>;
    /** With the source `local`: `.claude/settings.local.json` of the project. */
    readonly local: () => Promise<unknown>;
  };
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** What the scope read gives one copy of the mod. */
export type Scope = {
  /** The option values of this copy of the mod: the values at the scope. */
  readonly options: OptionValues;
};

/**
 * The scope read of one copy of the mod, with the `options` of `register` that it is for. A copy
 * of the mod has one `options` object, so it makes the read one time.
 */
export type ScopeMemory = {
  scope?: {
    readonly registered: OptionValues;
    readonly read: Promise<Scope>;
    /** What the read gave; absent while it runs. */
    ended?: Scope;
  };
};

/**
 * The ids of the plugin in `pluginConfigs`: the id of the release, and the id of a plugin that
 * `--plugin-dir` loads. A value of a later id wins. The mods API gives the mod its name, and not
 * the name of its marketplace (agent's choice 181).
 */
const PLUGIN_IDS = ["brain@acmelabs", "brain@inline"] as const;

function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The options that a value of the key `pluginConfigs` sets for the plugin. An entry that is no
 * object and an `options` value that is no object count as absent (agent's choice 184).
 */
function entryOptions(pluginConfigs: unknown): OptionValues {
  if (!isPlainObject(pluginConfigs)) {
    return {};
  }
  const options: Record<string, unknown> = {};
  for (const id of PLUGIN_IDS) {
    const entry = pluginConfigs[id];
    if (isPlainObject(entry) && isPlainObject(entry.options)) {
      Object.assign(options, entry.options);
    }
  }
  return options;
}

/**
 * One scope read (agent's choices 179, 180): three reads at one time. The values are the entry of
 * the plugin in the merge of Claude Code, over the `options` of `register`: so the order is the
 * order of Claude Code, and a managed value still wins. A wrong value stays as it is: the value
 * rules of `values.ts` give its default. When a read fails, the options are those of `register`,
 * and one line goes to the debug log. It never rejects.
 */
async function scopeOf(calls: ScopeCalls, registered: OptionValues): Promise<Scope> {
  try {
    const [merged] = await Promise.all([
      calls.pluginConfigs.merged(),
      calls.pluginConfigs.project(),
      calls.pluginConfigs.local(),
    ]);
    return { options: { ...registered, ...entryOptions(merged) } };
  } catch (error) {
    calls.log(`statusline scope: not read, ${String(error)}`);
    return { options: registered };
  }
}

/**
 * One scope read, with the note of what it gave in the memory, for `optionsNow`. The note is
 * there before a caller that waits for the read goes on.
 */
async function scopeIntoMemory(
  memory: ScopeMemory,
  calls: ScopeCalls,
  registered: OptionValues,
): Promise<Scope> {
  const scope = await scopeOf(calls, registered);
  if (memory.scope?.registered === registered) {
    memory.scope.ended = scope;
  }
  return scope;
}

/**
 * The scope of this copy of the mod. `session.start` starts the read, and a draw of the
 * `StatusLine` site that comes first starts it in its place; both wait for it. It never rejects.
 */
export function readScope(
  memory: ScopeMemory,
  calls: ScopeCalls,
  registered: OptionValues,
): Promise<Scope> {
  if (memory.scope?.registered !== registered) {
    memory.scope = { registered, read: scopeIntoMemory(memory, calls, registered) };
  }
  return memory.scope.read;
}

/**
 * The option values for a hook that does not wait for the scope read: the options at the scope
 * after the read ended, and the `options` of `register` before (agent's choice 186). So with the
 * switch only in a project or local file, an event of the first moments of a session is not noted.
 */
export function optionsNow(memory: ScopeMemory, registered: OptionValues): OptionValues {
  const { scope } = memory;
  return scope?.registered === registered && scope.ended !== undefined
    ? scope.ended.options
    : registered;
}
