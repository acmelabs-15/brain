/**
 * Write the types of the mods API that `mod/tsconfig.json` checks the mod against.
 *
 *   bun scripts/mod/api-types.ts [--if-missing]
 *
 * Claude Code writes `.claude-plugin/types/` beside a mod each time an interactive session loads
 * it from a folder the person owns, with a `.gitignore` that keeps the folder out of git; print
 * mode and `claude plugin validate` do not write it. This script starts such a session in a
 * pseudo-terminal and stops it when the file is there. The session has a throwaway config folder,
 * a dummy API key and a closed base URL, so it reads no login and sends no model request.
 */
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const timeoutMs = 60_000;
const dummyKey = "sk-ant-dummy-000000000000000000000000000000";

/** The file that `mod/tsconfig.json` reads, below the plugin root. */
export const typeFile = ".claude-plugin/types/claude-code/index.d.ts";

/** Config of a first start: onboarding done, the project trusted, the dummy key approved. */
export function sessionConfig(project: string): string {
  return JSON.stringify({
    hasCompletedOnboarding: true,
    theme: "dark",
    customApiKeyResponses: { approved: [dummyKey.slice(-20)], rejected: [] },
    projects: { [project]: { hasTrustDialogAccepted: true, hasCompletedProjectOnboarding: true } },
  });
}

/** The environment of the session: nothing from the person's login or config, no request. */
export function sessionEnv(configDir: string): Record<string, string> {
  return {
    HOME: process.env.HOME ?? "",
    PATH: process.env.PATH ?? "",
    TERM: "xterm-256color",
    LANG: "en_US.UTF-8",
    CLAUDE_CONFIG_DIR: configDir,
    ANTHROPIC_API_KEY: dummyKey,
    // Port 9 (discard) is closed, so a request fails on this machine.
    ANTHROPIC_BASE_URL: "http://127.0.0.1:9",
    CLAUDE_CODE_DISABLE_TERMINAL_TITLE: "1",
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    DISABLE_AUTOUPDATER: "1",
  };
}

async function firstLine(file: string): Promise<string | null> {
  try {
    const text = await readFile(file, "utf-8");
    return text.split("\n", 1)[0] ?? "";
  } catch {
    return null;
  }
}

/** Start a session on the plugin and wait for a new type file. Returns its first line. */
export async function writeApiTypes(root: string): Promise<string> {
  const target = path.join(root, typeFile);
  await rm(target, { force: true });
  const work = await mkdtemp(path.join(tmpdir(), "brain-mod-types-"));
  const configDir = path.join(work, "config");
  const project = path.join(work, "project");
  await Bun.write(path.join(project, ".keep"), "");
  await Bun.write(path.join(configDir, "settings.json"), '{"promptSuggestionEnabled":false}\n');
  await writeFile(path.join(configDir, ".claude.json"), sessionConfig(await realpath(project)));
  const session = Bun.spawn(["claude", "--plugin-dir", root], {
    cwd: project,
    env: sessionEnv(configDir),
    // A pseudo-terminal makes the session interactive; its screen is not read.
    terminal: { cols: 120, rows: 40 },
  });
  try {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      const line = await firstLine(target);
      if (line?.startsWith("// Written by Claude Code")) {
        return line;
      }
      await Bun.sleep(250);
    }
    throw new Error(`Claude Code did not write ${typeFile} in ${timeoutMs / 1000} s`);
  } finally {
    session.kill();
    await session.exited;
    await rm(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dir, "../..");
  if (process.argv.includes("--if-missing") && (await firstLine(path.join(root, typeFile)))) {
    process.exit(0);
  }
  if (Bun.which("claude") === null) {
    console.error(`claude is not on PATH, so ${typeFile} cannot be written`);
    process.exit(1);
  }
  console.log(`${typeFile}: ${await writeApiTypes(root)}`);
}
