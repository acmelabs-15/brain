import { describe, expect, test } from "bun:test";

// SPEC-010 R16.14 (agent's choices 74 and 185): which hooks the mod registers, and where. The
// hooks that are there only while the switch `statusline` is on are registered in `session.start`,
// with `on`, and never in `register`. `register.ts` imports the types of the mods API, which the
// root type check cannot resolve. So this file imports it at run time, by a path that the type
// check does not follow; Bun drops the type imports.
const REGISTER_FILE = "../register";

type Handler = (
  $: unknown,
  e: Record<string, unknown>,
  next: (e: unknown) => Promise<unknown>,
) => unknown;
/** `on(event, hook)` or `on(event, matcher, hook)`: the stand-in reads the first two. */
type On = (event: string, matcherOrHook: unknown) => void;

const { register } = (await import(REGISTER_FILE)) as {
  register: (on: On, options: Record<string, unknown>) => void;
};

/** The hooks that are there only while the switch is on (R16.14). */
const SWITCH_HOOKS = [
  "command.run",
  "ui.key",
  "ui.scroll",
  "ui.render AbovePrompt",
  "ui.render Pane",
  "ui.close",
  "session.state",
  "config.set",
  "session.load",
];

/** A promise that never ends: a call chain of the mod that waits for it does nothing more. */
const never = Promise.withResolvers<never>().promise;

/** A call of the mods API that the stand-in does not answer: each path of names is a call. */
function unanswered(): unknown {
  return new Proxy(() => never, { get: () => unanswered() });
}

/** What a test session has beside the `options` of `register`. */
type Session = {
  /** The key `pluginConfigs` of the project settings; absent with no such key (R9.5). */
  readonly projectPluginConfigs?: unknown;
  /**
   * False: the plugin data folder has no record of the font build, so the statusline font is not
   * set up (R1.7). With no value, the folder has a record with no list of codes.
   */
  readonly hasFontRecord?: boolean;
};

/** What a test reads of a session after `session.start` ran. */
type Seen = {
  /** The name of each hook that `register` registered. */
  atRegister: string[];
  /** The name of each hook that is there after `session.start` ran. */
  afterStart: string[];
  /** Each line of `$.ui.log` that is for the person: a call with no `to`. */
  notices: string[];
  /** The count of the timers that `$.clock.every` started. */
  timers: number;
};

/**
 * A stand-in for `$` in `session.start`: the calls that the start of the statusline needs an
 * answer of, and each other call waits with no end. `$.settings.read` answers the key
 * `pluginConfigs`: for the source `project` the value of the session, for the source `local` no
 * value, and with no source the same value as for `project`, as the merge of Claude Code gives it
 * where no other file has the key (RES-317, P1). The record of the font build is the file
 * `statusline-font.json` in the plugin data folder that `$.process.hookEnv()` names.
 */
function standIn$(session: Session, seen: Seen): unknown {
  const answered: Record<string, unknown> = {
    plugin: { name: "brain", root: "/plugin" },
    ui: {
      log: (text: string, options?: { to?: string }) => {
        if (options?.to === undefined) {
          seen.notices.push(text);
        }
      },
    },
    clock: {
      every: () => {
        seen.timers += 1;
        return { cancel: () => {} };
      },
      after: () => never,
      now: () => never,
    },
    process: { hookEnv: () => Promise.resolve({ CLAUDE_PLUGIN_DATA: "/data" }) },
    fs: {
      exists: (file: string) =>
        file === "/data/statusline-font.json"
          ? Promise.resolve(session.hasFontRecord !== false)
          : never,
      read: (file: string) =>
        file === "/data/statusline-font.json" ? Promise.resolve("{}") : never,
    },
    settings: {
      read: (request: { source?: string; key: string }) => {
        if (request.key !== "pluginConfigs") {
          return never;
        }
        return Promise.resolve(
          request.source === "local" ? undefined : session.projectPluginConfigs,
        );
      },
    },
  };
  return new Proxy(answered, { get: (target, name: string) => target[name] ?? unanswered() });
}

/**
 * One copy of the mod in one session: `register`, then its `session.start` hook, with a person at
 * the prompt. A render hook has the name of its site.
 */
async function hookedEvents(
  options: Record<string, unknown>,
  session: Session = {},
): Promise<Seen> {
  const events: string[] = [];
  const seen: Seen = { atRegister: [], afterStart: events, notices: [], timers: 0 };
  let start: Handler | undefined;
  register((event, matcherOrHook) => {
    const site =
      typeof matcherOrHook === "object" && matcherOrHook !== null && "component" in matcherOrHook
        ? ` ${String(matcherOrHook.component)}`
        : "";
    events.push(`${event}${site}`);
    if (event === "session.start" && typeof matcherOrHook === "function") {
      start = matcherOrHook as Handler;
    }
  }, options);
  seen.atRegister = [...events];
  await start?.(
    standIn$(session, seen),
    { cwd: "/project", surface: "terminal", isInteractive: true },
    () => Promise.resolve({ cwd: "/project" }),
  );
  return seen;
}

/** The key `pluginConfigs` of a settings file with this value of the switch. */
function switchEntry(value: string): unknown {
  return { "brain@acmelabs": { options: { statusline: value } } };
}

describe("the hooks that are there only while the switch is on (R16.14)", () => {
  test("register registers none of them, also with the switch on in its options", async () => {
    const { atRegister } = await hookedEvents({ statusline: "on" });
    for (const event of SWITCH_HOOKS) {
      expect(atRegister).not.toContain(event);
    }
  });

  test("with the switch on in the user settings, each one is there after session.start", async () => {
    const { afterStart } = await hookedEvents({ statusline: "on" });
    for (const event of SWITCH_HOOKS) {
      expect(afterStart).toContain(event);
    }
  });

  test("with the switch on only in a project entry, each one is there after session.start", async () => {
    const { afterStart } = await hookedEvents(
      { statusline: "off" },
      { projectPluginConfigs: switchEntry("on") },
    );
    for (const event of SWITCH_HOOKS) {
      expect(afterStart).toContain(event);
    }
  });

  test("with the switch off at the scope, none is there after session.start", async () => {
    const sessions: [Record<string, unknown>, Session][] = [
      // The default of the option is `off`.
      [{}, {}],
      [{ statusline: "off" }, {}],
      [{ statusline: "on" }, { projectPluginConfigs: switchEntry("off") }],
    ];
    for (const [options, session] of sessions) {
      const { afterStart } = await hookedEvents(options, session);
      for (const event of SWITCH_HOOKS) {
        expect(afterStart).not.toContain(event);
      }
    }
  });

  test("with the switch on and no record of the font build, none is there, no timer starts, and session.start writes the line of R1.7 one time", async () => {
    const seen = await hookedEvents({ statusline: "on" }, { hasFontRecord: false });
    for (const event of SWITCH_HOOKS) {
      expect(seen.afterStart).not.toContain(event);
    }
    expect(seen.timers).toBe(0);
    expect(seen.notices).toEqual([
      "The Brain statusline is on for this project, but its font is not set up on this Mac. Run /setup-brain to set it up.",
    ]);
  });

  test("with the switch on and a record, one timer starts, and no line comes", async () => {
    const seen = await hookedEvents({ statusline: "on" });
    expect(seen.timers).toBe(1);
    expect(seen.notices).toEqual([]);
  });
});
