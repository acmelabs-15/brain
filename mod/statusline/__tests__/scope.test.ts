import { describe, expect, test } from "bun:test";

import { newDrawState } from "../draw";
import { optionsNow, readScope, startScope } from "../scope";
import {
  ENGINE,
  ON,
  PROPS,
  SCOPE_CALLS,
  draw,
  readAndDraw,
  standIn,
  textOf,
  typicalFacts,
} from "./draw-stand-in";
import type { SessionFacts } from "./draw-stand-in";

// SPEC-010 R9.5 (DEC-215): the options at the scope of the plugin. Claude Code gives `register`
// no entry of the project settings and of the local settings, so the mod reads them. The tests
// are at seam 2: the stand-in answers `$.settings.read` for the key `pluginConfigs` with the value of
// one source. It has no merge over the sources: since 2.1.353 the merge of Claude Code leaves out
// the two files of the project.

/** The key `pluginConfigs` of a settings file with the options of the release of the plugin. */
function entry(options: unknown, id = "brain@acmelabs"): Record<string, unknown> {
  return { [id]: { options } };
}

/** The typical session with these values of `pluginConfigs` in its settings files. */
function sessionWith(pluginConfigs: SessionFacts["pluginConfigs"]): SessionFacts {
  return { ...typicalFacts, pluginConfigs };
}

/** The four reads of `pluginConfigs` of the scope read, as the stand-in logs them. */
const SETTINGS_READS = SCOPE_CALLS.filter((name) => name.startsWith("settings.read"));

/** The `options` of `register` of a person who did not set the switch: its default. */
const REGISTERED = { statusline: "off" } as const;

describe("the options at the scope of the plugin (R9.5)", () => {
  test("with the switch on only in the project entry, the mod draws", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "on" }) }));
    const tree = await readAndDraw(calls, REGISTERED);
    expect(textOf(tree)).toContain("ctx");
  });

  test("with the switch on only in the local entry, the mod draws", async () => {
    const calls = standIn({}, sessionWith({ local: entry({ statusline: "on" }) }));
    const tree = await readAndDraw(calls, REGISTERED);
    expect(textOf(tree)).toContain("ctx");
  });

  test("the local entry wins over the project entry", async () => {
    const calls = standIn(
      {},
      sessionWith({
        project: entry({ statusline: "on" }),
        local: entry({ statusline: "off" }),
      }),
    );
    expect(await readAndDraw(calls, REGISTERED)).toBe(ENGINE);
  });

  test("the project entry wins over the value of the user settings", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "off" }) }));
    expect(await readAndDraw(calls, ON)).toBe(ENGINE);
  });

  test.each(["flag", "policy"] as const)(
    "the source %s wins over the project entry and the local entry",
    async (source) => {
      const calls = standIn(
        {},
        sessionWith({
          project: entry({ statusline: "on" }),
          local: entry({ statusline: "on" }),
          [source]: entry({ statusline: "off" }),
        }),
      );
      expect(await readAndDraw(calls, REGISTERED)).toBe(ENGINE);
    },
  );

  test("the managed settings win over --settings", async () => {
    const calls = standIn(
      {},
      sessionWith({ flag: entry({ statusline: "off" }), policy: entry({ statusline: "on" }) }),
    );
    expect(textOf(await readAndDraw(calls, REGISTERED))).toContain("ctx");
  });

  test("another option of the project entry shows too: a label", async () => {
    const calls = standIn(
      {},
      sessionWith({ project: entry({ statusline: "on", statuslineContextLabel: "window" }) }),
    );
    const text = textOf(await readAndDraw(calls, REGISTERED));
    expect(text).toContain("window");
    expect(text).not.toContain("ctx");
  });

  test("the entry brain@inline wins over the entry brain@acmelabs", async () => {
    const calls = standIn(
      {},
      sessionWith({
        project: {
          ...entry({ statusline: "on", statuslineContextLabel: "inline" }, "brain@inline"),
          ...entry({ statusline: "off", statuslineContextLabel: "release" }),
        },
      }),
    );
    expect(textOf(await readAndDraw(calls, REGISTERED))).toContain("inline");
  });

  test("one copy of the mod makes the four reads one time, for session.start and many draws", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "on" }) }));
    const state = newDrawState();

    await readScope(state, calls, REGISTERED);
    await draw(calls, REGISTERED, PROPS, state);
    await draw(calls, REGISTERED, PROPS, state);

    expect(calls.asked.filter((name) => SETTINGS_READS.includes(name))).toEqual(SETTINGS_READS);
  });

  test("a hook that does not wait has the options of register before the read ended, and the options at the scope after it (agent's choice 186)", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "on" }) }));
    const state = newDrawState();

    const read = readScope(state, calls, REGISTERED);
    expect(optionsNow(state, REGISTERED)).toEqual({ statusline: "off" });
    await read;
    expect(optionsNow(state, REGISTERED)).toEqual({ statusline: "on" });
  });

  test("a draw that comes first starts the scope read, and the draw waits for it", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "on" }) }));
    const state = newDrawState();

    await draw(calls, REGISTERED, PROPS, state);

    expect(calls.asked.slice(0, 4)).toEqual(SETTINGS_READS);
    expect(calls.asked).toContain("state.get statuslineSession");
  });
});

describe("a value of a project or local entry that the mod cannot use (R9.5, agent's choice 184)", () => {
  test("a wrong value gives the default and stops nothing", async () => {
    const calls = standIn(
      {},
      sessionWith({
        project: entry({
          statusline: "on",
          statuslineAccountData: 7,
          statuslineDirectoryCutLength: "long",
          statuslineContextIcon: "no-such-icon",
        }),
      }),
    );
    const tree = await readAndDraw(calls, REGISTERED);
    expect(textOf(tree)).toContain("ctx");
    expect(calls.asked.filter((name) => name.startsWith("log "))).toEqual([]);
  });

  test("a switch that is no value of its list counts as the default off", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: true }) }));
    expect(await readAndDraw(calls, REGISTERED)).toBe(ENGINE);
  });

  test.each([
    ["an entry that is no object", { "brain@acmelabs": "on" }],
    ["options that are no object", entry("on")],
    ["options that are a list", entry(["statusline", "on"])],
    ["a key pluginConfigs that is no object", "on"],
  ])("%s counts as absent", async (_name, project) => {
    const calls = standIn({}, sessionWith({ project }));
    const scope = await readScope(newDrawState(), calls, ON);
    expect(scope.options).toEqual(ON);
    expect(calls.asked.filter((name) => name.startsWith("log "))).toEqual([]);
  });

  test("a read that fails gives the options of register and one line in the debug log", async () => {
    const calls = standIn({}, sessionWith({ project: entry({ statusline: "off" }) }));
    const broken = {
      ...calls,
      pluginConfigs: {
        ...calls.pluginConfigs,
        project: () => Promise.reject(new Error("refused")),
      },
    };
    const scope = await readScope(newDrawState(), broken, ON);
    expect(scope.options).toEqual(ON);
    expect(calls.asked.filter((name) => name.startsWith("log "))).toEqual([
      "log statusline scope: not read, Error: refused",
    ]);
  });
});

// The line of SPEC-010 R1.7, as the spec has it.
const FONT_LINE =
  "The Brain statusline is on for this project, but its font is not set up on this Mac. Run /setup-brain to set it up.";

/** The lines that `session.start` wrote for the person, with `$.ui.log`. */
function notices(calls: { readonly asked: readonly string[] }): string[] {
  return calls.asked.filter((name) => name.startsWith("notice "));
}

describe("the font check (R1.7, DEC-217)", () => {
  /** A session with no record of the font build, and the switch on in the project entry. */
  const noFont: SessionFacts = {
    ...sessionWith({ project: entry({ statusline: "on" }) }),
    fontRecord: null,
  };

  test("with the switch on at the scope and no record, the options of the copy have the switch off, and the mod draws nothing", async () => {
    const calls = standIn({}, noFont);
    const state = newDrawState();

    const scope = await readScope(state, calls, REGISTERED);

    expect(scope.options.statusline).toBe("off");
    expect(await readAndDraw(calls, REGISTERED, PROPS, state)).toBe(ENGINE);
  });

  test("session.start then writes the line of R1.7 one time", async () => {
    const calls = standIn({}, noFont);
    await startScope(newDrawState(), calls, REGISTERED, true);
    expect(notices(calls)).toEqual([`notice ${FONT_LINE}`]);
  });

  test("the line does not come with the switch off", async () => {
    const calls = standIn({}, { ...typicalFacts, fontRecord: null });
    await startScope(newDrawState(), calls, REGISTERED, true);
    expect(notices(calls)).toEqual([]);
  });

  test("the line does not come with a record, and the mod draws", async () => {
    const calls = standIn({}, { ...noFont, fontRecord: "{}" });
    const state = newDrawState();
    await startScope(state, calls, REGISTERED, true);
    expect(notices(calls)).toEqual([]);
    expect(textOf(await readAndDraw(calls, REGISTERED, PROPS, state))).toContain("ctx");
  });

  test("the line does not come where no person is at the prompt", async () => {
    const calls = standIn({}, noFont);
    const scope = await startScope(newDrawState(), calls, REGISTERED, false);
    expect(notices(calls)).toEqual([]);
    expect(scope.options.statusline).toBe("off");
  });

  test("the scope read and the icons share one read of the record", async () => {
    const calls = standIn();
    const state = newDrawState();

    await startScope(state, calls, ON, true);
    await readAndDraw(calls, ON, PROPS, state);
    await draw(calls, ON, PROPS, state);

    expect(calls.asked.filter((name) => name === "fs.read font record")).toHaveLength(1);
    expect(calls.asked).toContain("fs.read names");
  });
});
