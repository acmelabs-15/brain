/**
 * The text of the statusline setup that an agent follows: the offer at the end of
 * skills/setup-brain/SKILL.md and the flow in skills/setup-brain/STATUSLINE.md (SPEC-010 R11,
 * DEC-216). The test reads the two files and starts each settings.ts and keybinding.ts command
 * that they name, in a throwaway folder. No test runs `claude`.
 */
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const repo = path.join(import.meta.dir, "..", "..", "..", "..");
const skill = await Bun.file(path.join(repo, "skills/setup-brain/SKILL.md")).text();
const reference = await Bun.file(path.join(repo, "skills/setup-brain/STATUSLINE.md")).text();

let work: string;

beforeAll(async () => {
  work = await mkdtemp(path.join(tmpdir(), "brain-statusline-setup-text-"));
});

afterAll(async () => {
  await rm(work, { recursive: true, force: true });
});

/** A command of the two texts that starts settings.ts or keybinding.ts: the script and the rest. */
type Named = { script: string; args: string[] };

/** Each such command in a fenced block of the two texts, with the plugin variables filled in. */
function namedCommands(): Named[] {
  const line = /scripts\/statusline\/setup\/(?<script>settings|keybinding)\.ts"(?<rest>.*)$/u;
  return [skill, reference]
    .flatMap((text) => [...text.matchAll(/```\w*\n(?<body>[\s\S]*?)```/gu)])
    .flatMap((block) => (block.groups?.body ?? "").split("\n"))
    .flatMap((each) => {
      const found = line.exec(each)?.groups;
      if (!found) {
        return [];
      }
      // The one plugin variable after the name of a script is the plugin data folder.
      const dataDir = path.join(work, "data");
      const rest = (found.rest ?? "").replaceAll(/\$\{CLAUDE_PLUGIN_\w+\}/gu, dataDir);
      const args = rest.split(/\s+/u).filter((arg) => arg !== "");
      return [{ script: `${found.script}.ts`, args: args.map((arg) => arg.replaceAll('"', "")) }];
    });
}

/** Starts one named command in the throwaway folder and gives the `result` of its answer. */
async function resultOf({ script, args }: Named): Promise<unknown> {
  // With no install, settings.ts stops before a read or a write of a settings file.
  const noInstall = path.join(work, "plugin-list.json");
  await Bun.write(noInstall, "[]");
  const extra = script === "settings.ts" ? ["--plugin-list", noInstall, "--project", work] : [];
  const child = Bun.spawn(
    [process.execPath, path.join(repo, "scripts/statusline/setup", script), ...args, ...extra],
    {
      cwd: work,
      env: { PATH: process.env.PATH, HOME: work, CLAUDE_CONFIG_DIR: path.join(work, "config") },
    },
  );
  const answer = JSON.parse(await new Response(child.stdout).text()) as { result?: unknown };
  await child.exited;
  return answer.result;
}

describe("the text of the statusline setup", () => {
  test("setup-brain ends with the offer, with its exact text", () => {
    expect(skill).toContain("Enable the Brain statusline?");
  });

  test("the reference file has the exact text of each question of the flow", () => {
    const questions = [
      "You already have a statusline. Show the Brain statusline in its place here?",
      "Yours is not removed. It shows where the Brain statusline is off.",
      "Nothing changes.",
      "Which terminal do you use for Claude Code?",
      "<app> is not installed. Install it with Homebrew?",
    ];
    for (const question of questions) {
      expect(reference).toContain(question);
    }
  });

  test("each settings.ts and keybinding.ts command that the text names exists", async () => {
    const commands = namedCommands();
    const names = commands.map(({ script, args }) => `${script} ${args[0]}`);
    expect([...new Set(names)].toSorted()).toEqual([
      "keybinding.ts bind",
      "keybinding.ts unbind",
      "settings.ts disable",
      "settings.ts enable",
      "settings.ts read",
    ]);
    for (const command of commands) {
      // A command or a flag that the script does not have gives the result "usage".
      expect({ command, result: await resultOf(command) }).not.toEqual({
        command,
        result: "usage",
      });
    }
  });

  test("the reference file has the three findings of the setup test (R11.7, R11.9)", () => {
    // The iTerm2 profile gets the font of the round ends of a pill, and the font install puts
    // that font file into the font folder where the Mac lacks it (DEC-219).
    expect(reference).toContain('write --profile "<guid>" --nerd-font "<terminal file>"');
    expect(reference).toContain("With iTerm2 picked, add `--iterm2` at the end of the install");
    // The last message: when the statusline works, and how to restart the terminal.
    expect(reference).toContain("work from the next Claude Code session in this project");
    expect(reference).toContain("quit the app, for example with Cmd+Q, open it again");
  });

  test("the text names no command that is gone", () => {
    for (const gone of ["move-out", "move-back", "--replace"]) {
      expect(skill).not.toContain(gone);
      expect(reference).not.toContain(gone);
    }
  });
});
