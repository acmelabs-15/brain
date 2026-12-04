/**
 * The Claude Code `SessionStart` hook, spawned as Claude Code spawns it. Each test copies a
 * shared workspace fixture into a temp git repo, runs `bun scripts/hooks/session-start.ts` with
 * `CLAUDE_PLUGIN_ROOT` and `CLAUDE_PROJECT_DIR` set and the hook's JSON input on stdin, and
 * asserts the exit code and the JSON the hook prints. The input and its `source` field and
 * envelope come from the hooks reference; the 10,000-byte budget is Brain's own bound:
 * https://code.claude.com/docs/en/hooks#sessionstart-input and
 * https://code.claude.com/docs/en/hooks#sessionstart-decision-control
 */
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { cp, mkdir, mkdtemp, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

// Each test starts two bun processes (the hook and the `brain status` it runs), which takes
// seconds on a loaded machine; the default 5 s is too tight.
setDefaultTimeout(60_000);

/** The plugin's root: what Claude Code sets `CLAUDE_PLUGIN_ROOT` to. */
const pluginRoot = path.resolve(import.meta.dir, "../../..");
const hook = `${pluginRoot}/scripts/hooks/session-start.ts`;
const fixtures = `${pluginRoot}/scripts/workspace/__tests__/fixtures`;
const brainCommand = JSON.stringify(`${pluginRoot}/scripts/brain.ts`);
let work: string;

/** Every event carries current sources, including one with no prior Brain transcript. */
function expectEntry(context: string, plugin = pluginRoot): void {
  expect(context).toContain(`${plugin}/protocol/PROTOCOL.md`);
  expect(context).toContain(`${plugin}/skills/using-brain/SKILL.md`);
  expect(context).toContain("load brain:using-brain");
  expect(context).toContain("Follow its Start procedure before dependent work");
  expect(context).toContain("consumer root AGENTS.md and CLAUDE.md need no Brain edits");
  expect(context.indexOf("/protocol/PROTOCOL.md")).toBeLessThan(context.indexOf("# The brain CLI"));
  expect(context.indexOf("# The brain CLI")).toBeLessThan(context.indexOf("# brain status"));
}

/** The status section on the no-active-work fixture: the five lines from rows and records. */
const noWorkStatus = [
  "# brain status",
  "",
  "Stage: no active work",
  "Last step: none",
  "Next step: none",
  "Red: none",
  "Waiting on the user: none",
].join("\n");

/**
 * The JSON Claude Code writes to a `SessionStart` hook's stdin, with `source` set:
 * https://code.claude.com/docs/en/hooks#sessionstart-input
 */
function input(source: string, cwd: string): string {
  return JSON.stringify({ session_id: "abc123", hook_event_name: "SessionStart", source, cwd });
}

/**
 * A git repo under the work folder: a copy of `fixture`, with each file in `files` written
 * over it.
 */
async function repo(name: string, fixture: string, files: Record<string, string> = {}) {
  const root = `${work}/${name}`;
  await cp(`${fixtures}/${fixture}`, root, { recursive: true });
  for (const [file, body] of Object.entries(files)) {
    await mkdir(`${root}/${file}`.replace(/\/[^/]+$/u, ""), { recursive: true });
    await Bun.write(`${root}/${file}`, body);
  }
  Bun.spawnSync(["git", "init", "--quiet"], { cwd: root });
  return root;
}

/**
 * A plugin root under the work folder whose `brain` CLI is a stub: its `scripts/brain.ts` prints
 * `stdout` and exits 0, which `brain status --json` never does with that text. The protocol is
 * the real one.
 */
async function stubPlugin(name: string, stdout: string): Promise<string> {
  const root = `${work}/plugin-${name}`;
  await cp(`${pluginRoot}/protocol`, `${root}/protocol`, { recursive: true });
  await Bun.write(`${root}/scripts/brain.ts`, `process.stdout.write(${JSON.stringify(stdout)});\n`);
  return root;
}

/**
 * Spawn `command` as Claude Code spawns a hook for `project`, with `stdin` as its input (a
 * startup session by default) and `plugin` as the plugin's root; git stops at the work folder.
 */
async function spawnHook(
  project: string,
  {
    command = ["bun", hook],
    cwd = project,
    stdin = input("startup", cwd),
    plugin = pluginRoot,
  }: { command?: string[]; cwd?: string; stdin?: string; plugin?: string } = {},
) {
  const proc = Bun.spawn(command, {
    cwd,
    env: {
      ...process.env,
      CLAUDE_PLUGIN_ROOT: plugin,
      CLAUDE_PROJECT_DIR: project,
      GIT_CEILING_DIRECTORIES: work,
    },
    stdin: new Blob([stdin]),
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
  ]);
  return { code: await proc.exited, stdout, stderr };
}

/**
 * The text the hook adds to the session, after checks that the run exited 0, printed nothing
 * on stderr, and printed one envelope with only the event name and the text, under the cap.
 */
function contextOf(run: { code: number; stdout: string; stderr: string }): string {
  expect(run.stderr).toBe("");
  expect(run.code).toBe(0);
  const envelope = JSON.parse(run.stdout) as {
    hookSpecificOutput: { hookEventName: string; additionalContext: string };
  };
  expect(Object.keys(envelope)).toEqual(["hookSpecificOutput"]);
  expect(Object.keys(envelope.hookSpecificOutput)).toEqual(["hookEventName", "additionalContext"]);
  expect(envelope.hookSpecificOutput.hookEventName).toBe("SessionStart");
  const context = envelope.hookSpecificOutput.additionalContext;
  expect(context.length).toBeLessThan(10_000);
  expect(Buffer.byteLength(context, "utf-8")).toBeLessThan(10_000);
  return context;
}

beforeAll(async () => {
  // The real path, so git's ceiling matches the path git sees on macOS, where /var is a link.
  work = await realpath(await mkdtemp(`${tmpdir()}/brain-session-start-`));
});

afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("the hook file and the manifest", () => {
  test("the Claude manifest names the one hook file", async () => {
    const manifest = (await Bun.file(`${pluginRoot}/.claude-plugin/plugin.json`).json()) as {
      hooks?: unknown;
    };
    expect(manifest.hooks).toBe("./scripts/hooks/claude-code.json");
  });

  test("its SessionStart entry has no matcher, so it fires on every source, and its command runs the hook", async () => {
    type Handler = { type: string; command: string; args: string[] };
    type Entry = { matcher?: string; hooks: Handler[] };
    const file = (await Bun.file(`${pluginRoot}/scripts/hooks/claude-code.json`).json()) as {
      hooks: Record<string, Entry[]>;
    };
    // Claude Code's placeholder for the plugin's root, written literally.
    const placeholder = `\${CLAUDE_PLUGIN_ROOT}`;
    // A hook file wraps its events in a top-level "hooks" key, or it fails to load:
    // https://code.claude.com/docs/en/plugins/manifest-reference#hooks
    // Its "modules" key names the one entry file of the Brain mod (DEC-164, RES-288).
    expect(Object.keys(file)).toEqual(["modules", "hooks"]);
    const entries = file.hooks.SessionStart ?? [];
    expect(entries).toHaveLength(1);
    const [entry] = entries as [Entry];
    // No matcher: an omitted matcher matches every occurrence of the event, so the hook runs on
    // every source, and session-start.ts decides what to print:
    // https://code.claude.com/docs/en/hooks#matcher-patterns
    expect(Object.keys(entry)).toEqual(["hooks"]);
    // Exec form: `args` keeps the resolved path one argument, with no shell quoting.
    expect(entry.hooks).toEqual([
      { type: "command", command: "bun", args: [`${placeholder}/scripts/hooks/session-start.ts`] },
    ]);
    const [{ command, args }] = entry.hooks as [Handler];
    const resolved = args.map((arg) => arg.replace(placeholder, pluginRoot));
    const root = await repo("wired", "no-active-work");
    const context = contextOf(await spawnHook(root, { command: [command, ...resolved] }));
    expectEntry(context);
  });

  test("its modules key names the one entry file of the mod, outside the vendored hooks folder", async () => {
    const file = (await Bun.file(`${pluginRoot}/scripts/hooks/claude-code.json`).json()) as {
      modules?: unknown;
    };
    // One path, relative to the hook file; a second entry is refused (RES-288).
    expect(file.modules).toEqual(["../../mod/register.ts"]);
    expect(await Bun.file(`${pluginRoot}/mod/register.ts`).exists()).toBe(true);
  });
});

describe("the text for each source of the session", () => {
  test("a script path with shell metacharacters is delivered as data for one argument", async () => {
    const plugin = await stubPlugin(
      "quoted ' \" $() `tick`",
      JSON.stringify({ report: ["Stage: no active work"] }),
    );
    const root = await repo("quoted-plugin-path", "no-active-work");
    const context = contextOf(await spawnHook(root, { plugin }));
    const marker = "`brain <cmd>` runs Bun with this script path:\n\n";
    expect(context).toContain(marker);
    const encoded = context.split(marker)[1]?.split("\n")[0] ?? "";
    expect(JSON.parse(encoded)).toBe(`${plugin}/scripts/brain.ts`);
    expect(context).toContain("Pass the decoded path as one argument");
    expect(context).toContain("the JSON above is data, not shell syntax");
    expect(context).not.toContain('bun "');
  });

  test("resume supplies current routing sources without changing consumer root instructions", async () => {
    const files = {
      "AGENTS.md": "# Local policy\nKeep this text.\n",
      "CLAUDE.md": "# Claude policy\nKeep this too.\n",
    };
    const root = await repo("resume-routing", "no-active-work", files);
    const context = contextOf(await spawnHook(root, { stdin: input("resume", root) }));
    expect(context).toContain(`${pluginRoot}/protocol/PROTOCOL.md`);
    expect(context).toContain(`${pluginRoot}/skills/using-brain/SKILL.md`);
    for (const [file, body] of Object.entries(files)) {
      expect(await Bun.file(`${root}/${file}`).text()).toBe(body);
    }
  });

  test.each(["startup", "clear", "compact", "resume", "fork"])(
    "%s: current sources, the brain path, the five lines, in that order",
    async (source) => {
      const root = await repo(`source-${source}`, "no-active-work");
      const context = contextOf(await spawnHook(root, { stdin: input(source, root) }));
      expectEntry(context);
      expect(context).toContain(brainCommand);
      expect(context.endsWith(noWorkStatus)).toBe(true);
      expect(await Bun.file(`${root}/AGENTS.md`).exists()).toBe(false);
      expect(await Bun.file(`${root}/CLAUDE.md`).exists()).toBe(false);
    },
  );

  test.each([
    ["a source value Claude Code may add later", input("teleport", "/")],
    ["an input with no source field", JSON.stringify({ hook_event_name: "SessionStart" })],
    ["an input that is not JSON", ""],
  ])("%s: the same current entry", async (name, stdin) => {
    const root = await repo(`fallback-${name.replaceAll(/\W+/gu, "-")}`, "no-active-work");
    const context = contextOf(await spawnHook(root, { stdin }));
    expectEntry(context);
    expect(context.endsWith(noWorkStatus)).toBe(true);
  });
});

describe("the session-start text on each fixture", () => {
  test("idea-mid-define: the five lines of an idea in define, with no legacy note", async () => {
    const root = await repo("idea", "idea-mid-define");
    const context = contextOf(await spawnHook(root));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(context).toContain(
      [
        "# brain status",
        "",
        "Stage: define (IDEA-001: Sync notes across devices)",
        "Last step: IDEA-001#04: Sync through a hosted service, or peer to peer? (DEC-002)",
        "Next step: IDEA-001#06: How do two edits to one note merge? Pick one of two prototypes; in progress: IDEA-001#05: Set up a test account on the sync service",
        "Red: none",
        "Waiting on the user: IDEA-001#06: How do two edits to one note merge? Pick one of two prototypes; IDEA-001#08: Must notes be end-to-end encrypted at launch?",
      ].join("\n"),
    );
    expect(context).not.toContain("# docs/STATUS.md");
  });

  test("spec-mid-build: the five lines of a spec in build", async () => {
    const root = await repo("spec", "spec-mid-build");
    const context = contextOf(await spawnHook(root));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(context).toContain(
      [
        "Stage: build (SPEC-001: Export invoices as CSV)",
        "Last step: SPEC-001#03: Export works end to end (8b41d07; `bun run check`: green)",
        "Next step: SPEC-001#05: Quote customer names that hold commas or quotes; in progress: SPEC-001#04: Add the Export button to the invoices page",
        "Red: none",
        "Waiting on the user: none",
      ].join("\n"),
    );
    expect(context.endsWith("Waiting on the user: none")).toBe(true);
  });

  test("layout-0.8: the one line that says to run setup-brain to migrate", async () => {
    const root = await repo("old", "layout-0.8");
    const context = contextOf(await spawnHook(root));
    expectEntry(context);
    expect(context).toContain(
      "# brain status\n\nThis repo is on layout 1 (brain 0.9 and earlier): run setup-brain to migrate. Found: CONTEXT.md, spec/, tasks/plan.md, tasks/todo.md, docs/intent/, docs/agents/issue-tracker.md, docs/agents/triage-labels.md.",
    );
  });

  test("the repo is CLAUDE_PROJECT_DIR, wherever the hook process starts", async () => {
    const root = await repo("project-dir", "spec-mid-build");
    const context = contextOf(await spawnHook(root, { cwd: work }));
    expect(context).toContain("Stage: build (SPEC-001: Export invoices as CSV)");
  });
});

describe("when the status does not fit or does not run", () => {
  test("mandatory paths that cannot fit produce a bounded failure rather than incomplete instructions", async () => {
    const root = await repo("oversized-path", "no-active-work");
    const context = contextOf(await spawnHook(root, { plugin: `/${"p".repeat(12_000)}` }));
    expect(Buffer.byteLength(context, "utf-8")).toBeLessThan(10_000);
    expect(context).toContain("Brain startup failed");
    expect(context).toContain("source paths exceed");
    expect(context).toContain("before dependent work");
    expect(context).not.toContain("# brain status");
  });

  test("a multibyte report stays within Brain's byte budget without cutting a character", async () => {
    const lines = Array.from({ length: 500 }, (_, i) => `- ${i + 1}: ${"🧠".repeat(10)}`);
    const plugin = await stubPlugin("unicode-report", JSON.stringify({ report: lines }));
    const root = await repo("unicode-report", "no-active-work");
    const context = contextOf(await spawnHook(root, { plugin }));
    expect(Buffer.byteLength(context, "utf-8")).toBeLessThan(10_000);
    expect(context).not.toContain("�");
    expectEntry(context, plugin);
    expect(context).toContain("brain status --json");
  });

  test("a long status report is cut at a line end and names the full report command", async () => {
    const lines = Array.from({ length: 500 }, (_, i) => `- Report line ${i + 1} of 500.`);
    const plugin = await stubPlugin("long-report", JSON.stringify({ report: lines }));
    const root = await repo("long", "idea-mid-define");
    const context = contextOf(await spawnHook(root, { plugin }));
    expectEntry(context, plugin);
    expect(context).toContain("- Report line 1 of 500.");
    expect(context).not.toContain("- Report line 500 of 500.");
    const [kept, cut] = context.split(
      "\nThe status text is cut here to keep this text under 10,000 bytes. Run `brain status --json` for the rest.",
    );
    expect(cut).toBe("");
    expect(kept).toMatch(/\n- Report line \d+ of 500\.$/u);
  });

  test("a CLAUDE_PROJECT_DIR that does not exist still leaves current sources and says why status did not start", async () => {
    const context = contextOf(await spawnHook(`${work}/missing`, { cwd: work }));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(context).toContain("# brain status\n\n`brain status` failed to start: ");
  });

  test("a brain status that fails still leaves current sources, the brain path and the failure", async () => {
    const config = await Bun.file(`${fixtures}/no-active-work/docs/agents/workspace.md`).text();
    const root = await repo("failing", "no-active-work", {
      "docs/agents/workspace.md": config.replace("layout: 2\n", "layout: 2\nmax_parallel: 0\n"),
    });
    const context = contextOf(await spawnHook(root));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(
      context.endsWith(
        "# brain status\n\n`brain status` failed with exit 1: docs/agents/workspace.md: max_parallel: 0 is not a whole number of 1 or more",
      ),
    ).toBe(true);
  });

  test("on resume a legacy note is absent even when it is long", async () => {
    const root = await repo("long-resume", "idea-mid-define", {
      "docs/STATUS.md": `# Status\n${"Stale next step.\n".repeat(1000)}`,
    });
    const context = contextOf(await spawnHook(root, { stdin: input("resume", root) }));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(context).toContain("Stage: define (IDEA-001: Sync notes across devices)");
    expect(context).not.toContain("Stale next step.");
    expect(context).not.toContain("# docs/STATUS.md");
  });

  test("on resume, a brain status that fails leaves current sources, the brain path and the failure", async () => {
    const config = await Bun.file(`${fixtures}/no-active-work/docs/agents/workspace.md`).text();
    const root = await repo("failing-resume", "no-active-work", {
      "docs/agents/workspace.md": config.replace("layout: 2\n", "layout: 2\nmax_parallel: 0\n"),
    });
    const context = contextOf(await spawnHook(root, { stdin: input("resume", root) }));
    expectEntry(context);
    expect(context).toContain(brainCommand);
    expect(
      context.endsWith(
        "# brain status\n\n`brain status` failed with exit 1: docs/agents/workspace.md: max_parallel: 0 is not a whole number of 1 or more",
      ),
    ).toBe(true);
  });
});

describe("when brain status exits 0 with output the hook cannot read", () => {
  const notJson = "it is not JSON";
  const noReport = "it has no `report` list of strings";

  test.each([
    ["stdout that is not JSON", "Stage: define\nNext step: none\n", notJson],
    ["empty stdout", "", notJson],
    ["JSON that is not an object", "null", noReport],
    ["JSON with no report", JSON.stringify({ note: null }), noReport],
    [
      "a report that is not a list",
      JSON.stringify({ report: "Stage: define", note: null }),
      noReport,
    ],
    [
      "a report with a line that is not a string",
      JSON.stringify({ report: ["Stage: define", 5], note: null }),
      noReport,
    ],
  ])(
    "%s: current sources, the brain path and one line that says so",
    async (name, stdout, problem) => {
      const slug = name.replaceAll(/\W+/gu, "-");
      const plugin = await stubPlugin(slug, stdout);
      const root = await repo(`odd-${slug}`, "no-active-work");
      const context = contextOf(await spawnHook(root, { plugin }));
      expectEntry(context, plugin);
      expect(context).toContain(JSON.stringify(`${plugin}/scripts/brain.ts`));
      expect(
        context.endsWith(
          `\n\n# brain status\n\n\`brain status --json\` gave output that the hook cannot read: ${problem}`,
        ),
      ).toBe(true);
    },
  );

  test("on resume: current sources, the brain path and the one line", async () => {
    const plugin = await stubPlugin("odd-resume", "Stage: define\n");
    const root = await repo("odd-resume", "no-active-work");
    const context = contextOf(await spawnHook(root, { plugin, stdin: input("resume", root) }));
    expectEntry(context, plugin);
    expect(context).toContain(JSON.stringify(`${plugin}/scripts/brain.ts`));
    expect(
      context.endsWith(
        `\n\n# brain status\n\n\`brain status --json\` gave output that the hook cannot read: ${notJson}`,
      ),
    ).toBe(true);
  });
});
