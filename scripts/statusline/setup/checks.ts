/**
 * The first checks of the statusline setup (SPEC-010 R11.2). The setup in skills/setup-brain
 * starts this script before each other step and stops when a check fails.
 *
 *   bun scripts/statusline/setup/checks.ts [--dry-run]
 *
 * The three checks, in this order:
 *   host         the script runs inside Claude Code (DEC-131). Claude Code sets CLAUDECODE=1 in each
 *                program that it starts. Source: https://code.claude.com/docs/en/env-vars#variables
 *   claude-code  `claude --version` gives 2.1.334 or newer (DEC-147).
 *   platform     the platform is macOS or Linux (DEC-173).
 *
 * It prints one JSON answer: { result, platform, claudeCode, message, checks }. result is "ok" or
 * "stop"; message is the text for the person from the first check that fails, else null. Exit 0
 * for "ok", 1 for "stop", 2 for a usage error. The script writes nothing; --dry-run is accepted so
 * that each setup script has the same flag.
 */

export const MINIMUM_CLAUDE_CODE = "2.1.334";

const VERSION = /^(?<version>\d+\.\d+\.\d+)\b/u;
const PLATFORM_NAMES: Partial<Record<NodeJS.Platform, string>> = {
  darwin: "macOS",
  linux: "Linux",
};
/** The longest wait for `claude --version`. */
const VERSION_TIMEOUT_MS = 15_000;

export type Check = { name: "host" | "claude-code" | "platform"; ok: boolean; message: string };
export type ChecksAnswer = {
  result: "ok" | "stop";
  platform: string;
  /** The version that `claude --version` gives, or null when it gives none. */
  claudeCode: string | null;
  message: string | null;
  checks: Check[];
};
export type ChecksInput = {
  env: Record<string, string | undefined>;
  platform: NodeJS.Platform;
  /** The command of Claude Code, `claude` on the PATH by default. */
  claude?: string;
};

/** Below 0 when a is older than b, 0 when equal, above 0 when a is newer. */
export function compareVersions(a: string, b: string): number {
  const left = a.split(".").map(Number);
  const right = b.split(".").map(Number);
  for (let index = 0; index < Math.max(left.length, right.length); index += 1) {
    const difference = (left[index] ?? 0) - (right[index] ?? 0);
    if (difference !== 0) {
      return difference;
    }
  }
  return 0;
}

/** The version that `claude --version` prints, such as "2.1.334", or null. */
async function claudeCodeVersion(claude: string): Promise<string | null> {
  try {
    const child = Bun.spawn([claude, "--version"], {
      stdout: "pipe",
      stderr: "ignore",
      stdin: "ignore",
      timeout: VERSION_TIMEOUT_MS,
    });
    const [output, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    return code === 0 ? (VERSION.exec(output.trim())?.groups?.version ?? null) : null;
  } catch {
    // No such command.
    return null;
  }
}

function hostCheck(env: ChecksInput["env"]): Check {
  return env.CLAUDECODE === "1"
    ? { name: "host", ok: true, message: "The host is Claude Code." }
    : {
        name: "host",
        ok: false,
        message:
          "The statusline needs Claude Code, and this script does not run inside Claude Code.",
      };
}

function versionCheck(version: string | null): Check {
  if (version === null) {
    return {
      name: "claude-code",
      ok: false,
      message: `The setup cannot read the version of Claude Code from "claude --version". The statusline needs Claude Code ${MINIMUM_CLAUDE_CODE} or newer.`,
    };
  }
  return compareVersions(version, MINIMUM_CLAUDE_CODE) >= 0
    ? {
        name: "claude-code",
        ok: true,
        message: `Claude Code ${version} is ${MINIMUM_CLAUDE_CODE} or newer.`,
      }
    : {
        name: "claude-code",
        ok: false,
        message: `The statusline needs Claude Code ${MINIMUM_CLAUDE_CODE} or newer. This machine has ${version}. Update Claude Code, then start the setup again.`,
      };
}

function platformCheck(platform: NodeJS.Platform): Check {
  const name = PLATFORM_NAMES[platform];
  return name
    ? { name: "platform", ok: true, message: `The platform is ${name}.` }
    : {
        name: "platform",
        ok: false,
        message: `The statusline setup supports macOS and Linux. This machine is ${platform}, so the setup enables nothing.`,
      };
}

/** Runs the three checks of R11.2. */
export async function runChecks({
  env,
  platform,
  claude = "claude",
}: ChecksInput): Promise<ChecksAnswer> {
  const claudeCode = await claudeCodeVersion(claude);
  const checks = [hostCheck(env), versionCheck(claudeCode), platformCheck(platform)];
  const failed = checks.find((check) => !check.ok);
  return {
    result: failed ? "stop" : "ok",
    platform,
    claudeCode,
    message: failed?.message ?? null,
    checks,
  };
}

const USAGE = "bun scripts/statusline/setup/checks.ts [--dry-run]";

/** Runs the checks, prints the JSON answer and gives the exit code. */
export async function main(argv: string[]): Promise<number> {
  if (argv.length > 1 || (argv.length === 1 && argv[0] !== "--dry-run")) {
    console.log(JSON.stringify({ result: "usage", message: "unknown argument", usage: USAGE }));
    return 2;
  }
  const answer = await runChecks({ env: process.env, platform: process.platform });
  console.log(JSON.stringify(answer, null, 2));
  return answer.result === "ok" ? 0 : 1;
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
