import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { bindFocusKey } from "../keybinding";

// Each test has a throwaway config folder. No test reads or writes the real ~/.claude.
let work: string;
let file: string;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-keybinding-")));
  await mkdir(path.join(work, "config"));
  file = path.join(work, "config", "keybindings.json");
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const firstWrite = new Date("2026-12-02T10:00:00.000Z");
const secondWrite = new Date("2026-12-02T11:00:00.000Z");

/** The file that the setup makes when the config folder has none. */
const onlyTheFocusKey = `{
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+x s": "command:statusline-focus"
      }
    }
  ]
}
`;

describe("the binding of the focus key, with no keybindings file", () => {
  test("a write twice gives the same file, with only the binding of the setup", async () => {
    const first = await bindFocusKey(file, { now: firstWrite });
    const second = await bindFocusKey(file, { now: secondWrite });

    expect(first).toEqual({
      result: "written",
      file,
      backup: null,
      binding: { context: "Chat", keys: "ctrl+x s", action: "command:statusline-focus" },
      other: [],
      notChanged: [],
      reformatted: false,
    });
    expect(second.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(onlyTheFocusKey);
    expect(await readdir(path.dirname(file))).toEqual(["keybindings.json"]);
  });
});

/** The form of a keybindings file of a person, with a Chat block between two other blocks. */
const personFile = `{
  "$schema": "https://www.schemastore.org/claude-code-keybindings.json",
  "$docs": "https://code.claude.com/docs/en/keybindings",
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+t": null
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "ctrl+e": "chat:externalEditor",
        "meta+g": "command:compact"
      }
    },
    {
      "context": "Select",
      "bindings": {
        "ctrl+q": "select:cancel"
      }
    }
  ]
}
`;

const personFileWithTheFocusKey = `{
  "$schema": "https://www.schemastore.org/claude-code-keybindings.json",
  "$docs": "https://code.claude.com/docs/en/keybindings",
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+t": null
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "ctrl+e": "chat:externalEditor",
        "meta+g": "command:compact",
        "ctrl+x s": "command:statusline-focus"
      }
    },
    {
      "context": "Select",
      "bindings": {
        "ctrl+q": "select:cancel"
      }
    }
  ]
}
`;

describe("the binding of the focus key, in the keybindings file of a person", () => {
  test("a write twice gives the same file, with the binding at the end of the Chat block", async () => {
    await Bun.write(file, personFile);

    const first = await bindFocusKey(file, { now: firstWrite });
    const second = await bindFocusKey(file, { now: secondWrite });

    expect(first.result).toBe("written");
    expect(first.reformatted).toBe(false);
    expect(second).toEqual({ ...first, result: "unchanged", backup: null });
    expect(await Bun.file(file).text()).toBe(personFileWithTheFocusKey);
  });

  test("keeps a copy of the old file before the write, and one copy only", async () => {
    await Bun.write(file, personFile);

    const first = await bindFocusKey(file, { now: firstWrite });
    await bindFocusKey(file, { now: secondWrite });

    const copy = `${file}.before-brain-2026-12-02T10-00-00-000Z`;
    expect(first.backup).toBe(copy);
    expect(await Bun.file(copy).text()).toBe(personFile);
    expect(await readdir(path.dirname(file))).toEqual([
      "keybindings.json",
      "keybindings.json.before-brain-2026-12-02T10-00-00-000Z",
    ]);
  });

  test("a dry run answers would-write and writes nothing", async () => {
    await Bun.write(file, personFile);

    const plan = await bindFocusKey(file, { dryRun: true });

    expect(plan.result).toBe("would-write");
    expect(plan.backup).toBeNull();
    expect(await Bun.file(file).text()).toBe(personFile);
    expect(await readdir(path.dirname(file))).toEqual(["keybindings.json"]);
  });

  test("a file with no Chat block gets one at the end of the list", async () => {
    await Bun.write(
      file,
      `{
  "bindings": [
    {
      "context": "Select",
      "bindings": {
        "ctrl+q": "select:cancel"
      }
    }
  ]
}
`,
    );

    await bindFocusKey(file, { now: firstWrite });

    expect(await Bun.file(file).text()).toBe(`{
  "bindings": [
    {
      "context": "Select",
      "bindings": {
        "ctrl+q": "select:cancel"
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "ctrl+x s": "command:statusline-focus"
      }
    }
  ]
}
`);
  });

  test("keeps an indent of four spaces and a file end with no newline", async () => {
    await Bun.write(
      file,
      `{
    "bindings": [
        {
            "context": "Chat",
            "bindings": {
                "ctrl+e": "chat:externalEditor"
            }
        }
    ]
}`,
    );

    const answer = await bindFocusKey(file, { now: firstWrite });

    expect(answer.reformatted).toBe(false);
    expect(await Bun.file(file).text()).toBe(`{
    "bindings": [
        {
            "context": "Chat",
            "bindings": {
                "ctrl+e": "chat:externalEditor",
                "ctrl+x s": "command:statusline-focus"
            }
        }
    ]
}`);
  });

  test("says reformatted for a file in one line, and keeps each key, value and the key order", async () => {
    const oneLine = `{"$docs":"https://code.claude.com/docs/en/keybindings","bindings":[{"context":"Chat","bindings":{"ctrl+s":null,"ctrl+e":"chat:externalEditor"}}]}`;
    await Bun.write(file, oneLine);

    const plan = await bindFocusKey(file, { dryRun: true });
    const answer = await bindFocusKey(file, { now: firstWrite });

    expect([plan.reformatted, answer.reformatted]).toEqual([true, true]);
    expect(await Bun.file(file).text()).toBe(`{
  "$docs": "https://code.claude.com/docs/en/keybindings",
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+s": null,
        "ctrl+e": "chat:externalEditor",
        "ctrl+x s": "command:statusline-focus"
      }
    }
  ]
}`);
  });
});
