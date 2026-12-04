/**
 * Write the types of the mods API that `mod/tsconfig.json` checks the mod against.
 *
 *   bun scripts/mod/api-types.ts [--if-stale]
 *
 * Claude Code writes `.claude-plugin/types/` beside a mod each time an interactive session loads
 * it from a folder the person owns, with a `.gitignore` that keeps the folder out of git; print
 * mode and `claude plugin validate` do not write it. This script starts such a session in a
 * pseudo-terminal and stops it when the files are complete. The session has a throwaway home and
 * config folder, a dummy API key and a closed base URL, so it reads no login and sends no model
 * request. With `--if-stale` it writes only when the file is missing or another Claude Code
 * version wrote it.
 */
import { mkdtemp, readFile, realpath, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const timeoutMs = 60_000;
const pollMs = 250;
const dummyKey = "sk-ant-dummy-000000000000000000000000000000";
/** Claude Code stores the approval of a key as its last 20 characters. */
const approvedKeyTail = dummyKey.slice(-20);

/** The folder that Claude Code writes, and the file that `mod/tsconfig.json` reads. */
const typeRoot = ".claude-plugin/types";
export const typeFile = `${typeRoot}/claude-code/index.d.ts`;

/** Config of a first start: onboarding done, the project trusted, the dummy key approved. */
export function sessionConfig(project: string): string {
  return JSON.stringify({
    hasCompletedOnboarding: true,
    theme: "dark",
    customApiKeyResponses: { approved: [approvedKeyTail], rejected: [] },
    projects: { [project]: { hasTrustDialogAccepted: true, hasCompletedProjectOnboarding: true } },
  });
}

/** The environment of the session: nothing from the person's home, login or config. */
export function sessionEnv(work: string): Record<string, string> {
  return {
    HOME: work,
    PATH: process.env.PATH ?? "",
    TERM: "xterm-256color",
    LANG: "en_US.UTF-8",
    CLAUDE_CONFIG_DIR: path.join(work, "config"),
    ANTHROPIC_API_KEY: dummyKey,
    // Port 9 (discard) is closed, so a request fails on this machine.
    ANTHROPIC_BASE_URL: "http://127.0.0.1:9",
    CLAUDE_CODE_DISABLE_TERMINAL_TITLE: "1",
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    DISABLE_AUTOUPDATER: "1",
  };
}

/** The Claude Code version that wrote a type file, from its first line; null when unknown. */
export function writtenBy(line: string | null): string | null {
  return (
    line?.match(/^\/\/ Written by Claude Code (?<version>\d+\.\d+\.\d+)\.$/u)?.groups?.version ??
    null
  );
}

async function firstLine(file: string): Promise<string | null> {
  try {
    const text = await readFile(file, "utf-8");
    return text.split("\n", 1)[0] ?? "";
  } catch {
    return null;
  }
}

async function size(file: string): Promise<number | null> {
  try {
    const info = await stat(file);
    return info.size;
  } catch {
    return null;
  }
}

/** The version of the `claude` on the PATH, or null when there is none. */
export async function installedVersion(): Promise<string | null> {
  if (Bun.which("claude") === null) {
    return null;
  }
  const proc = Bun.spawn(["claude", "--version"], { stdout: "pipe", stderr: "ignore" });
  const text = await new Response(proc.stdout).text();
  return text.match(/^(?<version>\d+\.\d+\.\d+)/u)?.groups?.version ?? null;
}

/** Stops a session: SIGTERM, then SIGKILL after 3 s. */
export async function stop(session: Bun.Subprocess): Promise<void> {
  session.kill("SIGTERM");
  const ended = await Promise.race([session.exited.then(() => true), Bun.sleep(3000)]);
  if (ended !== true) {
    session.kill("SIGKILL");
    await session.exited;
  }
}

/** Wait until the session has written all files and the type file stops growing. */
async function waitForTypes(root: string, session: Bun.Subprocess): Promise<string> {
  const target = path.join(root, typeFile);
  const config = path.join(root, typeRoot, "tsconfig.json");
  const end = Date.now() + timeoutMs;
  let last: number | null = null;
  while (Date.now() < end && session.exitCode === null) {
    const now = await size(target);
    const line = await firstLine(target);
    if (now !== null && now === last && writtenBy(line) && (await size(config)) !== null) {
      return line as string;
    }
    last = now;
    await Bun.sleep(pollMs);
  }
  const why = session.exitCode === null ? `in ${timeoutMs / 1000} s` : "before the session ended";
  throw new Error(`Claude Code did not write ${typeFile} ${why}`);
}

/** Start a session on the plugin and wait for a new type file. Returns its first line. */
export async function writeApiTypes(root: string): Promise<string> {
  const work = await mkdtemp(path.join(tmpdir(), "brain-mod-types-"));
  try {
    await rm(path.join(root, typeFile), { force: true });
    const project = path.join(work, "project");
    const configDir = path.join(work, "config");
    await Bun.write(path.join(project, ".keep"), "");
    await Bun.write(path.join(configDir, "settings.json"), '{"promptSuggestionEnabled":false}\n');
    await Bun.write(path.join(configDir, ".claude.json"), sessionConfig(await realpath(project)));
    // A pseudo-terminal makes the session interactive; its screen is not read.
    const session = Bun.spawn(["claude", "--plugin-dir", root], {
      cwd: project,
      env: sessionEnv(work),
      terminal: { cols: 120, rows: 40 },
    });
    try {
      return await waitForTypes(root, session);
    } finally {
      await stop(session);
      session.terminal?.close();
    }
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

if (import.meta.main) {
  const root = path.resolve(import.meta.dir, "../..");
  const written = writtenBy(await firstLine(path.join(root, typeFile)));
  const installed = await installedVersion();
  const current = written !== null && (installed === null || installed === written);
  if (process.argv.includes("--if-stale") && current) {
    process.exit(0);
  }
  if (installed === null) {
    console.error(`claude is not on PATH, so ${typeFile} cannot be written`);
    process.exit(1);
  }
  console.log(`${typeFile}: ${await writeApiTypes(root)}`);
}
