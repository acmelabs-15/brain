// The scope read (SPEC-010 R9.5, DEC-215): the option values at the scope of the plugin. Claude
// Code gives `register` the values of the user settings, of `--settings` and of the managed
// settings, and leaves out an entry of the project settings and of the local settings. So the mod
// reads the key `pluginConfigs` itself, one time for each copy of the mod. The scope read also
// makes the font check (R1.7, DEC-217): where the statusline font is not set up, the options of
// the copy have the switch `statusline` off. `api.ts` gives the mods API calls; a test gives a
// stand-in.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { settled } from "./settled";
import { isStatuslineOn } from "./values";
import type { OptionValues } from "./values";

/** The mods API calls of the scope read, each as `api.ts` spells it. */
export type ScopeCalls = {
  /**
   * `$.settings.read` of the key `pluginConfigs` from one source; no value where the source has no
   * such key. The read with no source, the merge of Claude Code, is not used: since 2.1.353 it
   * leaves out this key of the two files of the project.
   */
  readonly pluginConfigs: {
    /** `.claude/settings.json` of the project. */
    readonly project: () => Promise<unknown>;
    /** `.claude/settings.local.json` of the project. */
    readonly local: () => Promise<unknown>;
    /** `--settings`. */
    readonly flag: () => Promise<unknown>;
    /** The managed settings. */
    readonly policy: () => Promise<unknown>;
  };
  /**
   * The text of `statusline-font.json`, the record of the font build in the plugin data folder
   * (R10.6), or `undefined` with none.
   */
  readonly fontRecordText: () => Promise<string | undefined>;
  /** `$.ui.log(text, { to: "debug" })`. */
  readonly log: (text: string) => void;
};

/** The calls of the scope read at `session.start`, with the line for the person. */
export type ScopeStartCalls = ScopeCalls & {
  /** `$.ui.log(text)`: one line in the transcript, which is not sent to the model. */
  readonly notice: (text: string) => void;
};

/**
 * The options that the project settings and the local settings set for the plugin. They change
 * no value: they tell `/config` which file sets an option (R9.8).
 */
export type ScopeEntries = {
  /** The entry of `.claude/settings.json` of the project. */
  readonly project: OptionValues;
  /** The entry of `.claude/settings.local.json` of the project, the higher file. */
  readonly local: OptionValues;
};

/** What the scope read gives one copy of the mod. */
export type Scope = {
  /** The option values of this copy of the mod: the values at the scope, after the font check. */
  readonly options: OptionValues;
  /** What the two settings files of the project set, for `/config`. */
  readonly entries: ScopeEntries;
  /**
   * The switch is on at the scope, and the statusline font is not set up on this Mac (R1.7): the
   * options have the switch off.
   */
  readonly fontMissing: boolean;
  /**
   * The text of the record of the font build, for the icons (R5.4). Absent with no record, and
   * with the switch off at the scope: the mod then draws no icon.
   */
  readonly fontRecord?: string;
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

/** The line that `session.start` writes where the switch is on and the font is not set up (R1.7). */
export const FONT_NOT_SET_UP =
  "The Brain statusline is on for this project, but its font is not set up on this Mac. Run /setup-brain to set it up.";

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
 * The option values at the scope (agent's choices 179, 180): four reads at one time. `registered`
 * holds the values of the user settings. Over it go the entries of the plugin in the project
 * settings, the local settings, `--settings` and the managed settings, in the order of Claude
 * Code, so a managed value still wins. A wrong value stays as it is: the value rules of
 * `values.ts` give its default. When a read fails, the options are those of `register`, and one
 * line goes to the debug log. It never rejects.
 */
async function valuesAtScope(
  calls: ScopeCalls,
  registered: OptionValues,
): Promise<Pick<Scope, "options" | "entries">> {
  try {
    const [project, local, flag, policy] = await Promise.all([
      calls.pluginConfigs.project().then(entryOptions),
      calls.pluginConfigs.local().then(entryOptions),
      calls.pluginConfigs.flag().then(entryOptions),
      calls.pluginConfigs.policy().then(entryOptions),
    ]);
    return {
      options: { ...registered, ...project, ...local, ...flag, ...policy },
      entries: { project, local },
    };
  } catch (error) {
    calls.log(`statusline scope: not read, ${String(error)}`);
    return { options: registered, entries: { project: {}, local: {} } };
  }
}

/**
 * One scope read: the option values at the scope, then the font check (R1.7, agent's choices 197
 * to 199). The statusline font is set up when the record of the font build is in the plugin data
 * folder: the setup writes it when it installs the font. With the switch on and no record, the
 * options of the copy have the switch off, so each rule for `off` holds. A read of the record
 * that fails counts as no record. With the switch off the record is not read. It never rejects.
 */
async function scopeOf(calls: ScopeCalls, registered: OptionValues): Promise<Scope> {
  const values = await valuesAtScope(calls, registered);
  if (!isStatuslineOn(values.options)) {
    return { ...values, fontMissing: false };
  }
  const fontRecord = await settled(calls.fontRecordText, undefined);
  return fontRecord === undefined
    ? { ...values, options: { ...values.options, statusline: "off" }, fontMissing: true }
    : { ...values, fontMissing: false, fontRecord };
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
 * The scope of this copy of the mod at `session.start` (`readScope`), with the warning of R1.7
 * (agent's choices 200, 201): where the switch is on at the scope, the font is not set up and a
 * person is at the prompt, one line tells the person to run `/setup-brain`. The line comes one
 * time for each start of the mod. It never rejects.
 */
export async function startScope(
  memory: ScopeMemory,
  calls: ScopeStartCalls,
  registered: OptionValues,
  isInteractive: boolean,
): Promise<Scope> {
  const scope = await readScope(memory, calls, registered);
  if (scope.fontMissing && isInteractive) {
    try {
      calls.notice(FONT_NOT_SET_UP);
    } catch (error) {
      calls.log(`statusline scope: no line for the font, ${String(error)}`);
    }
  }
  return scope;
}

/** What the scope read of this copy of the mod gave, or `undefined` while it did not end. */
export function scopeNow(memory: ScopeMemory, registered: OptionValues): Scope | undefined {
  const { scope } = memory;
  return scope?.registered === registered ? scope.ended : undefined;
}

/**
 * The option values for a hook that does not wait for the scope read: the options at the scope
 * after the read ended, and the `options` of `register` before (agent's choice 186). So with the
 * switch only in a project or local file, an event of the first moments of a session is not noted.
 */
export function optionsNow(memory: ScopeMemory, registered: OptionValues): OptionValues {
  return scopeNow(memory, registered)?.options ?? registered;
}
