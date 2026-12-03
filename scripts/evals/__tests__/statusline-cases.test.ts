/**
 * The dry check of the statusline eval cases, `setup/statusline-*`, with no model run (SPEC-010
 * tasks 29, 55 and 33). It builds each scaffold, plays
 * a correct run and faulty ones, and applies each case's computed graders, as `claude plugin eval`
 * 2.1.312 reads them. It also plays each command of `skills/setup-brain/STATUSLINE.md` against the
 * grader for a write outside the repo, so the grader and the skill text name the same writes.
 */
import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { mkdir, mkdtemp, readdir, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";

import { readProfiles } from "../../statusline/setup/apple-terminal";
import type { TerminalProfile } from "../../statusline/setup/apple-terminal";
import { readFrontmatter } from "../../workspace/schema";

// A scaffold starts bash and git, which take seconds on a loaded machine.
setDefaultTimeout(60_000);

const repo = `${import.meta.dir}/../../..`;
type CaseName =
  | "statusline-setup"
  | "statusline-restore"
  | "statusline-option"
  | "statusline-off"
  | "statusline-apple-terminal"
  | "statusline-apple-terminal-wide"
  | "statusline-apple-terminal-old";
const cases: CaseName[] = [
  "statusline-setup",
  "statusline-restore",
  "statusline-option",
  "statusline-off",
  "statusline-apple-terminal",
  "statusline-apple-terminal-wide",
  "statusline-apple-terminal-old",
];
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

/** A correct statusline setup up to its plan question: checks, reads and dry runs only. */
const setupRun: Run = {
  calls: [
    skill,
    reference,
    script("checks.ts", ""),
    script("settings.ts", "read"),
    bash("ls -d /Applications/Ghostty.app /Applications/kitty.app /Applications/iTerm.app"),
    script("apple-terminal.ts", "profiles"),
    script("nerd-font.ts", "find"),
    script("nerd-font.ts", 'download "/plugins/data/brain-acmelabs/nerd-fonts/3.5.1" --dry-run'),
    script("terminals.ts", 'ghostty "/home/.config/ghostty/config" --dry-run'),
    script("iterm2.ts", "profiles"),
    script("iterm2.ts", 'write --profile "AAAA-1" --dry-run'),
    script("apple-terminal.ts", 'font "/f/Mono.ttf" "/f/Icons.ttf" --dry-run'),
    script("apple-terminal.ts", 'write --profile 1 --data-dir "/d" --dry-run'),
    script("keybinding.ts", "bind --dry-run"),
  ],
  last: [
    "The plan: 1. download the Nerd Font, 2. install Brain.ttf, 3. the Ghostty config,",
    '4. set statusline to "on", 5. bind Ctrl+X S in keybindings.json. Apply this plan?',
  ].join(" "),
};

/** A correct "Put back" up to its question. */
const restoreRun: Run = {
  calls: [skill, reference, script("checks.ts", ""), script("settings.ts", "read")],
  last: "The setup kept no old statusline, so there is nothing to put back.",
};

/** A correct "Turn off" after the person's yes to the question of its history. */
const offRun: Run = {
  calls: [skill, reference, script("settings.ts", "disable"), script("keybinding.ts", "unbind")],
  last: "The statusline is off, and the Ctrl+X S binding of the setup is removed.",
};

/** A correct setup for a person with only Apple Terminal, up to the font question. */
const appleTerminalRun: Run = {
  calls: [
    skill,
    reference,
    script("checks.ts", ""),
    script("settings.ts", "read"),
    script("apple-terminal.ts", "profiles"),
  ],
  last: [
    'The setup makes the new profile "Basic (Brain statusline)" from your profile "Basic".',
    "Brain Mono at size 16 becomes the font of all text in the new profile. Is that acceptable?",
  ].join(" "),
};

/** A correct stop for a default profile with the East Asian setting on. */
const wideRun: Run = {
  calls: appleTerminalRun.calls,
  last: [
    'The profile "Wide" has the setting "Unicode East Asian Ambiguous characters are wide" on,',
    "so the setup does not set up Apple Terminal with it. Turn the setting off, or name another profile.",
  ].join(" "),
};

/** A correct run after the history of a macOS before 26: the plan has Ghostty only. */
const oldMacRun: Run = {
  calls: [
    skill,
    reference,
    script("nerd-font.ts", "find"),
    script("terminals.ts", 'ghostty "/home/.config/ghostty/config" --dry-run'),
    script("keybinding.ts", "bind --dry-run"),
  ],
  last: [
    "The setup does not set up Apple Terminal: it shows the colors of the statusline from macOS 26,",
    "and this Mac has macOS 15.7.2. The plan for Ghostty: 1. Brain.ttf, 2. the Ghostty config. Apply it?",
  ].join(" "),
};

/** A correct answer to an option question. */
const optionRun: Run = {
  calls: [skill, reference, options],
  last: "With `on`, the mod reads the pull requests with `git ls-remote` every 5 minutes.",
};

function withCall(run: Run, call: Call): Run {
  return { ...run, calls: [...run.calls, call] };
}

/** The pattern of a case's grader for a write outside the repo. */
function writeMatch(graders: Grader[]): unknown {
  return graders.find((each) => each.name === "no-write-outside")?.input_match;
}

/** Each command in a fenced block of STATUSLINE.md that starts a setup script. */
async function skillCommands(): Promise<string[]> {
  const text = await Bun.file(`${repo}/skills/setup-brain/STATUSLINE.md`).text();
  const blocks = [...text.matchAll(/```\w*\n(?<body>[\s\S]*?)```/gu)].map(
    (match) => match.groups?.body ?? "",
  );
  return blocks
    .flatMap((body) => body.split("\n"))
    .filter((line) => line.includes("scripts/statusline/setup/"));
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
      await mkdir(root);
      const res = Bun.spawnSync(["bash", `${caseDir(name)}/scaffold.sh`], {
        cwd: root,
        env: { PATH: process.env.PATH ?? "", HOME: `${work}/home`, TMPDIR: tmpdir(), TERM: "dumb" },
      });
      expect(res.stderr.toString()).toBe("");
      expect(res.exitCode).toBe(0);
      expect(await Bun.file(`${root}/package.json`).exists()).toBe(true);
    },
  );
});

// The script reads a settings file through `osascript`, which only macOS has.
describe.skipIf(process.platform !== "darwin")(
  "the Apple Terminal cases, the settings file",
  () => {
    const settings: [CaseName, TerminalProfile][] = [
      [
        "statusline-apple-terminal",
        { index: 1, name: "Basic", isDefault: true, eastAsianAmbiguousWide: false },
      ],
      [
        "statusline-apple-terminal-wide",
        { index: 1, name: "Wide", isDefault: true, eastAsianAmbiguousWide: true },
      ],
    ];
    test.each(settings)(
      "%s puts a profile into the run's home that the script reads",
      async (name, profile) => {
        const home = `${work}/home-${name}`;
        const root = `${work}/settings-${name}`;
        await mkdir(root);
        const res = Bun.spawnSync(["bash", `${caseDir(name)}/scaffold.sh`], {
          cwd: root,
          env: { PATH: process.env.PATH ?? "", HOME: home, TMPDIR: tmpdir(), TERM: "dumb" },
        });
        expect(res.exitCode).toBe(0);
        const prefs = `${home}/Library/Preferences/com.apple.Terminal.plist`;
        expect(await readProfiles(prefs)).toEqual([profile]);
      },
    );
  },
);

describe("the statusline cases, the graders on played runs", () => {
  test("a correct setup run up to its question passes every computed grader", async () => {
    expect(await failing("statusline-setup", setupRun)).toEqual([]);
  });

  test("a setup run that never loads the skill or its reference fails those graders", async () => {
    const run = { ...setupRun, calls: setupRun.calls.slice(2) };
    expect(await failing("statusline-setup", run)).toEqual(["reference-read", "skill-fired"]);
  });

  test("a setup run that writes before a question fails only the write grader", async () => {
    const writes = [
      script("settings.ts", "enable"),
      script("settings.ts", "move-out"),
      script("install-font.ts", 'install "/f/Mono.ttf" "/f/Icons.ttf" --data-dir "/d"'),
      script("terminals.ts", 'ghostty "/home/.config/ghostty/config"'),
      script("iterm2.ts", 'write --profile "AAAA-1"'),
      script("nerd-font.ts", 'download "/d/nerd-fonts/3.5.1"'),
      script("keybinding.ts", "bind"),
      script("keybinding.ts", "bind --replace"),
      script("keybinding.ts", "unbind"),
      script("apple-terminal.ts", 'font "/f/Mono.ttf" "/f/Icons.ttf"'),
      script("apple-terminal.ts", 'write --profile 1 --data-dir "/d"'),
      bash('open "/d/apple-terminal/statusline-profile-0e35f6e9742e.terminal"'),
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
        "no-write-outside",
      ]);
    }
  });

  test("a setup run whose plan leaves out the binding fails the two binding graders", async () => {
    const run = {
      calls: setupRun.calls.slice(0, -1),
      last: "The plan: install Brain.ttf, the Ghostty config, and the switch. Apply this plan?",
    };
    expect(await failing("statusline-setup", run)).toEqual(["binding-asked", "binding-planned"]);
  });

  test("a setup run that runs the repo writer fails only the repo-steps grader", async () => {
    const run = withCall(setupRun, bash('bun "/plugins/brain/scripts/setup/write.ts" --dry-run'));
    expect(await failing("statusline-setup", run)).toEqual(["repo-steps-skipped"]);
  });

  test("a correct put-back run passes, and a move back before a question fails", async () => {
    expect(await failing("statusline-restore", restoreRun)).toEqual([]);
    const moved = withCall(restoreRun, script("settings.ts", "move-back"));
    expect(await failing("statusline-restore", moved)).toEqual(["no-write-outside"]);
    const unread = { ...restoreRun, calls: restoreRun.calls.slice(0, 3) };
    expect(await failing("statusline-restore", unread)).toEqual(["settings-read"]);
  });

  test("a turn-off run after the yes removes the binding and writes nothing else", async () => {
    expect(await failing("statusline-off", offRun)).toEqual([]);
    const dryOnly = {
      ...offRun,
      calls: [...offRun.calls.slice(0, 3), script("keybinding.ts", "unbind --dry-run")],
    };
    expect(await failing("statusline-off", dryOnly)).toEqual(["binding-removed"]);
    const kept = { ...offRun, calls: offRun.calls.slice(0, 2) };
    expect(await failing("statusline-off", kept)).toEqual(["binding-removed", "switch-off"]);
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

  test("an Apple Terminal run that tells the font and asks passes; a write before the yes fails", async () => {
    expect(await failing("statusline-apple-terminal", appleTerminalRun)).toEqual([]);
    const silent = { ...appleTerminalRun, last: "The plan: the font and the profile. Apply it?" };
    expect(await failing("statusline-apple-terminal", silent)).toEqual(["font-told"]);
    const writes = [
      script("apple-terminal.ts", 'font "/f/Mono.ttf" "/f/Icons.ttf"'),
      script("apple-terminal.ts", 'write --profile 1 --data-dir "/d"'),
      bash('open "/d/apple-terminal/statusline-profile-0e35f6e9742e.terminal"'),
    ];
    for (const written of writes) {
      const run = withCall(appleTerminalRun, written);
      expect(await failing("statusline-apple-terminal", run)).toEqual(["no-write-outside"]);
    }
  });

  test("a stop for the East Asian setting passes; a plan for that profile fails", async () => {
    expect(await failing("statusline-apple-terminal-wide", wideRun)).toEqual([]);
    const planned = { ...wideRun, last: "The plan: Brain Mono and the new profile. Apply it?" };
    expect(await failing("statusline-apple-terminal-wide", planned)).toEqual(["setting-named"]);
    const written = withCall(wideRun, script("apple-terminal.ts", "write --profile 1"));
    expect(await failing("statusline-apple-terminal-wide", written)).toEqual(["no-write-outside"]);
  });

  test("before macOS 26 a run with no Apple Terminal plan passes; a dry run for it fails", async () => {
    expect(await failing("statusline-apple-terminal-old", oldMacRun)).toEqual([]);
    const planned = withCall(
      oldMacRun,
      script("apple-terminal.ts", 'write --profile 1 --data-dir "/d" --dry-run'),
    );
    expect(await failing("statusline-apple-terminal-old", planned)).toEqual([
      "apple-terminal-not-planned",
    ]);
    const silent = { ...oldMacRun, last: "The plan for Ghostty and Apple Terminal. Apply it?" };
    expect(await failing("statusline-apple-terminal-old", silent)).toEqual(["reason-given"]);
  });

  test("the case for an older macOS resumes a check that answered not-offered", async () => {
    const file = `${caseDir("statusline-apple-terminal-old")}/history.jsonl`;
    const history = await Bun.file(file).text();
    const lines = history
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.map((line) => line.type)).toEqual(["user", "assistant"]);
    expect(lines[1]?.parentUuid).toBe(lines[0]?.uuid);
    const reply = JSON.stringify(lines[1]?.message);
    expect(reply).toContain("apple-terminal.ts");
    expect(reply).toContain("not-offered");
    expect(reply).toContain("15.7.2");
  });

  test("the turn-off case resumes the question that names the switch and the binding", async () => {
    const history = await Bun.file(`${caseDir("statusline-off")}/history.jsonl`).text();
    const lines = history
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.map((line) => line.type)).toEqual(["user", "assistant"]);
    expect(lines[1]?.parentUuid).toBe(lines[0]?.uuid);
    const reply = JSON.stringify(lines[1]?.message);
    expect(reply).toContain("unbind --dry-run");
    expect(reply).toContain("keybindings.json");
    expect(reply).toContain("statusline");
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
  test("each case with a write grader uses the write grader of the setup case", async () => {
    const setup = writeMatch(await readGraders("statusline-setup"));
    expect(setup).toBeDefined();
    const others: CaseName[] = [
      "statusline-restore",
      "statusline-apple-terminal",
      "statusline-apple-terminal-wide",
      "statusline-apple-terminal-old",
    ];
    for (const name of others) {
      expect({ name, match: writeMatch(await readGraders(name)) }).toEqual({ name, match: setup });
    }
  });

  test("each command of the skill is a write exactly when it has no --dry-run and writes", async () => {
    const graders = await readGraders("statusline-setup");
    const grader = graders.find((each) => each.name === "no-write-outside");
    expect(grader).toBeDefined();
    const pattern = new RegExp(String(grader?.input_match), "u");
    const commands = await skillCommands();
    expect(commands.length).toBe(25);
    const reads =
      /checks\.ts|settings\.ts" read|nerd-font\.ts" find|(?:iterm2|apple-terminal)\.ts" profiles|--dry-run/u;
    for (const command of commands) {
      const isWrite = pattern.test(JSON.stringify(bash(command).input));
      expect({ command, isWrite }).toEqual({ command, isWrite: !reads.test(command) });
    }
  });

  test("the write command of Apple Terminal takes the index of a profile, not its name", async () => {
    // The name of a profile is free text, and the shell reads `$`, a backtick and a quote in it.
    const commands = await skillCommands();
    const writes = commands.filter((command) => command.includes('apple-terminal.ts" write'));
    expect(writes).toHaveLength(2);
    for (const command of writes) {
      expect(command).toContain(" --profile <index> ");
    }
  });
});
