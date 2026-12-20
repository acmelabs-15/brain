/**
 * The Claude Code session of the screen test: its config, its environment, its version and its end.
 * The session has a throwaway home and config folder, a dummy API key and a closed base URL, so it
 * reads no login and sends no model request.
 */
import path from "node:path";

const dummyKey = "sk-ant-dummy-000000000000000000000000000000";
/** Claude Code stores the approval of a key as its last 20 characters. */
const approvedKeyTail = dummyKey.slice(-20);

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
