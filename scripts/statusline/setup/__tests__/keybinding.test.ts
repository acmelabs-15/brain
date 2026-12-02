import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { lstat, mkdir, mkdtemp, readdir, realpath, rm, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { bindFocusKey, unbindFocusKey } from "../keybinding";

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

/** A keybindings file with one Chat block that holds `bindings`, in the form of the setup. */
function chatFile(bindings: string): string {
  return `{
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
${bindings}
      }
    }
  ]
}
`;
}

describe("a binding of ctrl+x s to another action", () => {
  const stashFile = chatFile(`        "ctrl+x s": "chat:stash",
        "ctrl+e": "chat:externalEditor"`);

  test("is named, and the write changes nothing without replace", async () => {
    await Bun.write(file, stashFile);

    const plan = await bindFocusKey(file, { dryRun: true });
    const answer = await bindFocusKey(file, { now: firstWrite });

    expect(plan.result).toBe("bound-to-other");
    expect(answer.result).toBe("bound-to-other");
    expect(answer.other).toEqual([{ context: "Chat", keys: "ctrl+x s", action: "chat:stash" }]);
    expect(answer.backup).toBeNull();
    expect(await Bun.file(file).text()).toBe(stashFile);
    expect(await readdir(path.dirname(file))).toEqual(["keybindings.json"]);
  });

  test("changes in its place with replace, after a copy of the old file", async () => {
    await Bun.write(file, stashFile);

    const plan = await bindFocusKey(file, { replace: true, dryRun: true });
    const first = await bindFocusKey(file, { replace: true, now: firstWrite });
    const second = await bindFocusKey(file, { replace: true, now: secondWrite });

    expect(plan.result).toBe("would-write");
    expect(plan.other).toEqual([{ context: "Chat", keys: "ctrl+x s", action: "chat:stash" }]);
    expect(first.result).toBe("written");
    expect(first.other).toEqual([{ context: "Chat", keys: "ctrl+x s", action: "chat:stash" }]);
    expect(await Bun.file(first.backup ?? "").text()).toBe(stashFile);
    expect(second.result).toBe("unchanged");
    expect(second.other).toEqual([]);
    expect(await Bun.file(file).text()).toBe(
      chatFile(`        "ctrl+x s": "command:statusline-focus",
        "ctrl+e": "chat:externalEditor"`),
    );
  });

  test("is found in another spelling of the keys, and replace writes the keys of the setup", async () => {
    await Bun.write(
      file,
      chatFile(`        "ctrl+e": "chat:externalEditor",
        "Control+X  S": "command:compact"`),
    );

    const answer = await bindFocusKey(file, { now: firstWrite });
    await bindFocusKey(file, { replace: true, now: firstWrite });

    expect(answer.result).toBe("bound-to-other");
    expect(answer.other).toEqual([
      { context: "Chat", keys: "Control+X  S", action: "command:compact" },
    ]);
    expect(await Bun.file(file).text()).toBe(
      chatFile(`        "ctrl+e": "chat:externalEditor",
        "ctrl+x s": "command:statusline-focus"`),
    );
  });

  test("is named when the action is null, which takes the keys from each action", async () => {
    await Bun.write(file, chatFile(`        "ctrl+x s": null`));

    const answer = await bindFocusKey(file, { now: firstWrite });

    expect(answer.result).toBe("bound-to-other");
    expect(answer.other).toEqual([{ context: "Chat", keys: "ctrl+x s", action: null }]);
  });

  test("goes from each Chat block with replace, and the first place gets the binding of the setup", async () => {
    const twoBlocks = `{
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+e": "chat:externalEditor",
        "ctrl+x s": "chat:stash"
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "CTRL+X S": "command:compact",
        "meta+g": "command:compact"
      }
    }
  ]
}
`;
    await Bun.write(file, twoBlocks);

    const answer = await bindFocusKey(file, { replace: true, now: firstWrite });

    expect(answer.other).toEqual([
      { context: "Chat", keys: "ctrl+x s", action: "chat:stash" },
      { context: "Chat", keys: "CTRL+X S", action: "command:compact" },
    ]);
    expect(await Bun.file(file).text()).toBe(`{
  "bindings": [
    {
      "context": "Chat",
      "bindings": {
        "ctrl+e": "chat:externalEditor",
        "ctrl+x s": "command:statusline-focus"
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "meta+g": "command:compact"
      }
    }
  ]
}
`);
  });
});

describe("a binding that the write does not change", () => {
  test("the binding of the setup in another spelling of the keys counts as written", async () => {
    const spelled = chatFile(`        "Ctrl+X S": "command:statusline-focus"`);
    await Bun.write(file, spelled);

    const answer = await bindFocusKey(file, { now: firstWrite });

    expect(answer.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(spelled);
  });

  test("ctrl+x s in another context and ctrl+x alone are named and stay", async () => {
    await Bun.write(
      file,
      `{
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+x s": "app:toggleTodos"
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "ctrl+x": "chat:newline"
      }
    }
  ]
}
`,
    );

    const plan = await bindFocusKey(file, { dryRun: true });
    const answer = await bindFocusKey(file, { now: firstWrite });

    const named = [
      { context: "Global", keys: "ctrl+x s", action: "app:toggleTodos" },
      { context: "Chat", keys: "ctrl+x", action: "chat:newline" },
    ];
    expect(plan.result).toBe("would-write");
    expect(plan.notChanged).toEqual(named);
    expect(answer.result).toBe("written");
    expect(answer.notChanged).toEqual(named);
    expect(await Bun.file(file).text()).toBe(`{
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+x s": "app:toggleTodos"
      }
    },
    {
      "context": "Chat",
      "bindings": {
        "ctrl+x": "chat:newline",
        "ctrl+x s": "command:statusline-focus"
      }
    }
  ]
}
`);
  });
});

describe("turn it off: the binding of the setup goes", () => {
  const focusBinding = { context: "Chat", keys: "ctrl+x s", action: "command:statusline-focus" };

  test("gives back the keybindings file of the start, after a copy of the old file", async () => {
    await Bun.write(file, personFile);
    await bindFocusKey(file, { now: firstWrite });

    const answer = await unbindFocusKey(file, { now: secondWrite });

    const copy = `${file}.before-brain-2026-12-02T11-00-00-000Z`;
    expect(answer).toEqual({
      result: "written",
      file,
      backup: copy,
      removed: [focusBinding],
      fileRemoved: false,
      reformatted: false,
    });
    expect(await Bun.file(file).text()).toBe(personFile);
    expect(await Bun.file(copy).text()).toBe(personFileWithTheFocusKey);
  });

  test("removes the file that the setup made, so the config folder is as at the start", async () => {
    await bindFocusKey(file, { now: firstWrite });

    const answer = await unbindFocusKey(file, { now: secondWrite });

    expect(answer.result).toBe("written");
    expect(answer.fileRemoved).toBe(true);
    expect(await Bun.file(answer.backup ?? "").text()).toBe(onlyTheFocusKey);
    expect(await readdir(path.dirname(file))).toEqual([
      "keybindings.json.before-brain-2026-12-02T11-00-00-000Z",
    ]);
  });

  test("removes the Chat block that the setup made, and gives back the file of the start", async () => {
    const noChatBlock = `{
  "$docs": "https://code.claude.com/docs/en/keybindings",
  "bindings": [
    {
      "context": "Select",
      "bindings": {
        "ctrl+q": "select:cancel"
      }
    }
  ]
}
`;
    await Bun.write(file, noChatBlock);
    await bindFocusKey(file, { now: firstWrite });

    const answer = await unbindFocusKey(file, { now: secondWrite });

    expect(answer.fileRemoved).toBe(false);
    expect(await Bun.file(file).text()).toBe(noChatBlock);
  });

  test("a dry run answers would-write and writes nothing", async () => {
    await Bun.write(file, personFileWithTheFocusKey);

    const plan = await unbindFocusKey(file, { dryRun: true });

    expect(plan.result).toBe("would-write");
    expect(plan.removed).toEqual([focusBinding]);
    expect(await Bun.file(file).text()).toBe(personFileWithTheFocusKey);
    expect(await readdir(path.dirname(file))).toEqual(["keybindings.json"]);
  });

  test("changes nothing when the file has no binding of the setup", async () => {
    const stashFile = chatFile(`        "ctrl+x s": "chat:stash"`);
    await Bun.write(file, stashFile);

    const answer = await unbindFocusKey(file, { now: firstWrite });

    expect(answer).toEqual({
      result: "unchanged",
      file,
      backup: null,
      removed: [],
      fileRemoved: false,
      reformatted: false,
    });
    expect(await Bun.file(file).text()).toBe(stashFile);
    expect(await readdir(path.dirname(file))).toEqual(["keybindings.json"]);
  });

  test("changes nothing and makes no file when there is no keybindings file", async () => {
    const answer = await unbindFocusKey(file, { now: firstWrite });

    expect(answer.result).toBe("unchanged");
    expect(await readdir(path.dirname(file))).toEqual([]);
  });

  test("leaves the same keys and command in another context", async () => {
    const globalFile = `{
  "bindings": [
    {
      "context": "Global",
      "bindings": {
        "ctrl+x s": "command:statusline-focus"
      }
    }
  ]
}
`;
    await Bun.write(file, globalFile);

    const answer = await unbindFocusKey(file, { now: firstWrite });

    expect(answer.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(globalFile);
  });

  test("keeps a block that has more than its context and its bindings", async () => {
    await Bun.write(
      file,
      `{
  "bindings": [
    {
      "context": "Chat",
      "note": "my keys",
      "bindings": {
        "Ctrl+X S": "command:statusline-focus"
      }
    }
  ]
}
`,
    );

    const answer = await unbindFocusKey(file, { now: firstWrite });

    expect(answer.removed).toEqual([
      { context: "Chat", keys: "Ctrl+X S", action: "command:statusline-focus" },
    ]);
    expect(await Bun.file(file).text()).toBe(`{
  "bindings": [
    {
      "context": "Chat",
      "note": "my keys",
      "bindings": {}
    }
  ]
}
`);
  });

  test("keeps a symlinked keybindings file, and writes an empty list into its target", async () => {
    const target = path.join(work, "dotfiles-keybindings.json");
    await Bun.write(target, onlyTheFocusKey);
    await symlink(target, file);

    const answer = await unbindFocusKey(file, { now: firstWrite });

    const link = await lstat(file);
    expect(answer.fileRemoved).toBe(false);
    expect(link.isSymbolicLink()).toBe(true);
    expect(await Bun.file(target).text()).toBe(`{
  "bindings": []
}
`);
  });
});
