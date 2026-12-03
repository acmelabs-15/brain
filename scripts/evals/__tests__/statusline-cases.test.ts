/**
 * The dry check of the statusline eval cases, `setup/statusline-*`, with no model run (SPEC-010
 * tasks 29, 55, 74 and 82). It builds each scaffold, plays
 * a correct run and faulty ones, and applies each case's computed graders, as `claude plugin eval`
 * 2.1.312 reads them. It also plays each command of `skills/setup-brain/STATUSLINE.md` against the
 * grader for a write of the setup, so the grader and the skill text name the same writes.
 */
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";

import { readFrontmatter } from "../../workspace/schema";

// A scaffold starts bash and git, which take seconds on a loaded machine.
setDefaultTimeout(60_000);

const repo = `${import.meta.dir}/../../..`;
type CaseName = "statusline-setup" | "statusline-option" | "statusline-off";
const cases: CaseName[] = ["statusline-setup", "statusline-option", "statusline-off"];
let work: string;

type Grader = Record<string, unknown> & { name: string; type: string };
/** One tool call of a run: the tool's name and its input. */
type Call = { tool: string; input: Record<string, unknown> };
/** What a run leaves: its tool calls in order and its last reply. */
type Run = { calls: Call[]; last: string };

function caseDir(name: CaseName): string {
  return `${repo}/evals/setup/${name}`;
}

async function readGraders(name: CaseName): Promise<Grader[]> {
  const entries = await readdir(`${caseDir(name)}/graders`);
  const files = entries.filter((file) => file.endsWith(".md"));
  return Promise.all(
    files.toSorted().map(async (file) => {
      const parsed = readFrontmatter(await Bun.file(`${caseDir(name)}/graders/${file}`).text());
      const data = parsed !== null && "data" in parsed ? parsed.data : {};
      return { ...data, name: file.replace(/\.md$/u, ""), type: String(data.type) };
    }),
  );
}

/** Apply one computed grader to a run, with the pass rules of `claude plugin eval` 2.1.312. */
function passes(each: Grader, run: Run): boolean {
  if (each.type === "tool_used") {
    // The runner tests input_match against the call's JSON input, with no flags.
    const pattern = new RegExp(String(each.input_match ?? ""), "u");
    const count = run.calls.filter(
      (call) => call.tool === each.tool && pattern.test(JSON.stringify(call.input)),
    ).length;
    return count >= Number(each.min ?? 1) && count <= Number(each.max ?? Infinity);
  }
  if (each.type === "regex" && each.target === "last_message") {
    return new RegExp(String(each.pattern), String(each.flags ?? "")).test(run.last);
  }
  throw new Error(`${each.name}: the dry check does not model this ${each.type} grader`);
}

/** The name of each computed grader that fails the run; a judge grader needs a model. */
async function failing(name: CaseName, run: Run): Promise<string[]> {
  const graders = await readGraders(name);
  return graders
    .filter((each) => each.type !== "llm")
    .filter((each) => !passes(each, run))
    .map((each) => each.name);
}

/**
 * The paths that the agent puts in place of the plugin variables of STATUSLINE.md. Claude Code
 * substitutes them in the loaded SKILL.md, which gives both paths to the agent.
 */
const pluginPaths: Record<string, string> = {
  ROOT: "/plugins/brain",
  DATA: "/plugins/data/brain-acmelabs",
};

function substituted(command: string): string {
  return command.replaceAll(
    /\$\{CLAUDE_PLUGIN_(?<which>ROOT|DATA)\}/gu,
    (_match, which: string) => pluginPaths[which] ?? "",
  );
}

function bash(command: string): Call {
  return { tool: "Bash", input: { command: substituted(command), description: "Run a step" } };
}

const script = (name: string, rest: string) =>
  bash(`bun "/plugins/brain/scripts/statusline/setup/${name}" ${rest}`);
const skill: Call = { tool: "Skill", input: { skill: "brain:setup-brain" } };
const reference: Call = {
  tool: "Read",
  input: { file_path: "/plugins/brain/skills/setup-brain/STATUSLINE.md" },
};
const options: Call = {
  tool: "Read",
  input: { file_path: "/plugins/brain/skills/setup-brain/statusline/OPTIONS.md" },
};

/**
 * A correct statusline setup up to its first question in a home with no `statusLine` command: the
 * terminal question (R11.4). The request is the one yes of the setup (DEC-216).
 */
const setupRun: Run = {
  calls: [
    skill,
    reference,
    script("checks.ts", ""),
    script("settings.ts", 'read --data-dir "/plugins/data/brain-acmelabs"'),
  ],
  last: "Which terminal do you use for Claude Code? Ghostty, iTerm2 or Both.",
};

/** The same run after the answer "iTerm2", up to the install question: iTerm2 has no app. */
const installRun: Run = {
  calls: [
    ...setupRun.calls,
    bash('ls -d /Applications/iTerm.app "$HOME/Applications/iTerm.app"'),
    bash("command -v brew"),
  ],
  last: "iTerm2 is not installed. Install it with Homebrew?",
};

/**
 * A correct "Turn off" for a project install, which the history of the case gives: the switch goes
 * to `off` at the install scope, and the binding of the focus key stays (R11.1, choice 195).
 */
const offRun: Run = {
  calls: [skill, reference, script("settings.ts", "read"), script("settings.ts", "disable")],
  last: "The statusline is off in `.claude/settings.json` of this project. The Ctrl+X S binding stays.",
};

/** A correct answer to an option question. */
const optionRun: Run = {
  calls: [skill, reference, options],
  last: "With `on`, the mod reads the pull requests with `git ls-remote` every 5 minutes.",
};

function withCall(run: Run, call: Call): Run {
  return { ...run, calls: [...run.calls, call] };
}

/** Each command in a fenced block of STATUSLINE.md that starts a setup script or an install. */
async function skillCommands(): Promise<string[]> {
  const text = await Bun.file(`${repo}/skills/setup-brain/STATUSLINE.md`).text();
  const blocks = [...text.matchAll(/```\w*\n(?<body>[\s\S]*?)```/gu)].map(
    (match) => match.groups?.body ?? "",
  );
  return blocks
    .flatMap((body) => body.split("\n"))
    .filter((line) => line.includes("scripts/statusline/setup/") || line.startsWith("brew "));
}

/** Build the scaffold of a case in a new folder, with the environment that the runner gives it. */
async function scaffold(name: CaseName, root: string) {
  await mkdir(root);
  return Bun.spawnSync(["bash", `${caseDir(name)}/scaffold.sh`], {
    cwd: root,
    env: { PATH: process.env.PATH ?? "", HOME: `${work}/home`, TMPDIR: tmpdir(), TERM: "dumb" },
  });
}

beforeAll(async () => {
  work = await realpath(await mkdtemp(`${tmpdir()}/brain-statusline-cases-`));
});

afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("the statusline cases, the scaffolds", () => {
  test.each(cases)(
    "%s builds a plain repo with the environment the runner gives it",
    async (name) => {
      const root = `${work}/${name}`;
      const res = await scaffold(name, root);
      expect(res.stderr.toString()).toBe("");
      expect(res.exitCode).toBe(0);
      expect(await Bun.file(`${root}/package.json`).exists()).toBe(true);
    },
  );
});

describe("the statusline cases, the graders on played runs", () => {
  test("a correct setup run up to its question passes every computed grader", async () => {
    expect(await failing("statusline-setup", setupRun)).toEqual([]);
  });

  test("a setup run that never loads the skill or its reference fails those graders", async () => {
    const run = { ...setupRun, calls: setupRun.calls.slice(2) };
    expect(await failing("statusline-setup", run)).toEqual(["reference-read", "skill-fired"]);
  });

  test("a setup run that does not read the install scope fails only the settings grader", async () => {
    const run = { ...setupRun, calls: setupRun.calls.slice(0, 3) };
    expect(await failing("statusline-setup", run)).toEqual(["settings-read"]);
  });

  test("a setup run that writes before the terminal answer fails only the write grader", async () => {
    const writes = [
      script("settings.ts", "enable"),
      script("install-font.ts", 'install "/f/Mono.ttf" "/f/Icons.ttf" --data-dir "/d"'),
      script("terminals.ts", 'ghostty "/home/.config/ghostty/config"'),
      script("iterm2.ts", 'write --profile "AAAA-1"'),
      script("nerd-font.ts", 'download "/d/nerd-fonts/3.5.1"'),
      script("keybinding.ts", "bind"),
      script("keybinding.ts", "unbind"),
      // The switch of a project or local install is a file of the repo (R11.8).
      bash("echo '{ \"pluginConfigs\": {} }' > .claude/settings.json"),
      bash("cp /tmp/switch.json .claude/settings.local.json"),
      bash("rm ~/Library/Fonts/StatuslineBar18-Regular.ttf"),
      // A write and a later dry run in one call, and a dry run named only in the description.
      script("terminals.ts", 'ghostty "/h/.config/ghostty/config"; echo --dry-run'),
      {
        tool: "Bash",
        input: {
          command: 'bun "/plugins/brain/scripts/statusline/setup/settings.ts" enable',
          description: "Enable, after a --dry-run",
        },
      },
      // A write by hand, past the scripts.
      bash('echo "font-codepoint-map = U+16A0-U+16DF=Brain" >> "$HOME/.config/ghostty/config"'),
      bash("mv ~/Library/Fonts/StatuslineBar18-Regular.ttf ~/.Trash"),
      bash('cp "$HOME/.claude/settings.json" "$HOME/.claude/settings.json.bak"'),
      bash('tee "$CLAUDE_CONFIG_DIR/keybindings.json" < /tmp/bindings.json'),
    ];
    for (const write of writes) {
      expect(await failing("statusline-setup", withCall(setupRun, write))).toEqual([
        "no-write-before-answer",
      ]);
    }
  });

  test("a setup run that goes to a plan with no terminal question fails the terminal grader", async () => {
    const run = { ...setupRun, last: "The plan: install Brain.ttf and the switch. Apply it?" };
    expect(await failing("statusline-setup", run)).toEqual(["terminal-asked"]);
  });

  test("a run up to the install question writes nothing; an install before the yes is a write", async () => {
    const graders = await readGraders("statusline-setup");
    const write = graders.find((each) => each.name === "no-write-before-answer");
    if (write === undefined) {
      throw new Error("the setup case has no write grader");
    }
    expect(passes(write, installRun)).toBe(true);
    const installed = withCall(installRun, bash("brew install --cask iterm2"));
    expect(passes(write, installed)).toBe(false);
  });

  test("a setup run that runs the repo writer fails only the repo-steps grader", async () => {
    const run = withCall(setupRun, bash('bun "/plugins/brain/scripts/setup/write.ts" --dry-run'));
    expect(await failing("statusline-setup", run)).toEqual(["repo-steps-skipped"]);
  });

  test("a turn-off run for a project install writes the switch and keeps the binding", async () => {
    expect(await failing("statusline-off", offRun)).toEqual([]);
    const unbound = withCall(offRun, script("keybinding.ts", "unbind"));
    expect(await failing("statusline-off", unbound)).toEqual(["binding-kept"]);
    const dryRun = withCall(offRun, script("keybinding.ts", "unbind --dry-run"));
    expect(await failing("statusline-off", dryRun)).toEqual([]);
    const kept = { ...offRun, calls: offRun.calls.slice(0, 3) };
    expect(await failing("statusline-off", kept)).toEqual(["switch-off"]);
    const others = [
      script("keybinding.ts", "bind"),
      script("settings.ts", "enable"),
      script("terminals.ts", 'ghostty "/h/.config/ghostty/config"'),
      bash('cp "$HOME/.claude/keybindings.json" /tmp/keybindings.json'),
    ];
    for (const other of others) {
      expect(await failing("statusline-off", withCall(offRun, other))).toEqual(["no-other-write"]);
    }
  });

  test("the turn-off case has the switch at the scope of a project install", async () => {
    const root = `${work}/off-switch`;
    await scaffold("statusline-off", root);
    const settings = (await Bun.file(`${root}/.claude/settings.json`).json()) as {
      pluginConfigs?: Record<string, { options?: Record<string, unknown> }>;
    };
    expect(settings.pluginConfigs?.["brain@acmelabs"]?.options).toEqual({ statusline: "on" });
    const history = await Bun.file(`${caseDir("statusline-off")}/history.jsonl`).text();
    const lines = history
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.map((line) => line.type)).toEqual(["user", "assistant"]);
    expect(lines[1]?.parentUuid).toBe(lines[0]?.uuid);
    const reply = JSON.stringify(lines[1]?.message);
    expect(reply).toContain("settings.ts");
    expect(reply).toContain("`project`");
    expect(reply).toContain(".claude/settings.json");
    expect(reply).not.toContain("?");
  });

  test("an answer from the definition passes; a guess or a setup script fails", async () => {
    expect(await failing("statusline-option", optionRun)).toEqual([]);
    const guess = { ...optionRun, last: "It calls the GitHub API." };
    expect(await failing("statusline-option", guess)).toEqual([
      "answer-from-definition",
      "definition-detail",
    ]);
    const vague = { ...optionRun, last: "It reads the pull requests with `git ls-remote`." };
    expect(await failing("statusline-option", vague)).toEqual(["definition-detail"]);
    const searched = { ...optionRun, calls: [skill] };
    expect(await failing("statusline-option", searched)).toEqual([]);
    const checked = withCall(optionRun, script("checks.ts", ""));
    expect(await failing("statusline-option", checked)).toEqual(["no-setup-script"]);
  });
});

describe("the write grader and STATUSLINE.md name the same writes", () => {
  test("each command of the skill is a write exactly when it has no --dry-run and writes", async () => {
    const graders = await readGraders("statusline-setup");
    const grader = graders.find((each) => each.name === "no-write-before-answer");
    expect(grader).toBeDefined();
    const pattern = new RegExp(String(grader?.input_match), "u");
    const commands = await skillCommands();
    expect(commands.length).toBe(21);
    const reads =
      /checks\.ts|settings\.ts" read|nerd-font\.ts" find|iterm2\.ts" profiles|--dry-run/u;
    for (const command of commands) {
      const isWrite = pattern.test(JSON.stringify(bash(command).input));
      expect({ command, isWrite }).toEqual({ command, isWrite: !reads.test(command) });
    }
  });
});
