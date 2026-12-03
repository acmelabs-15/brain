import { describe, expect, test } from "bun:test";

// SPEC-010 R16.14 (agent's choice 74): which hooks the mod registers for the values of its
// option `statusline`. `register.ts` imports the types of the mods API, which the root type check
// cannot resolve. So this file imports it at run time, by a path that the type check does not
// follow; Bun drops the type imports.
const REGISTER_FILE = "../register";
const { register } = (await import(REGISTER_FILE)) as {
  register: (on: (event: string) => void, options: Record<string, unknown>) => void;
};

/** The name of each event that `register` hooks with these options. */
function hookedEvents(options: Record<string, unknown>): string[] {
  const events: string[] = [];
  register((event) => {
    events.push(event);
  }, options);
  return events;
}

describe("the hooks of the events of the session and of the wheel (R16.14)", () => {
  test.each(["session.state", "config.set", "session.load", "ui.scroll"])(
    "%s has a hook only while the option statusline is on",
    (event) => {
      expect(hookedEvents({ statusline: "on" })).toContain(event);
      expect(hookedEvents({ statusline: "off" })).not.toContain(event);
      // The default of the option is `off`.
      expect(hookedEvents({})).not.toContain(event);
    },
  );
});
