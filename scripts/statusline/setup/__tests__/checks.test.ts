import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { chmod, mkdtemp, readdir, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { compareVersions, MINIMUM_CLAUDE_CODE, runChecks } from "../checks";

// Each test has a throwaway folder with a stand-in `claude` command. No test starts the real one.
let work: string;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-checks-")));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

/** A stand-in `claude` that prints `output` for --version, and its path. */
async function fakeClaude(output: string, exitCode = 0): Promise<string> {
  const file = path.join(work, "claude");
  await writeFile(file, `#!/bin/sh\nprintf '%s\\n' '${output}'\nexit ${exitCode}\n`);
  await chmod(file, 0o755);
  return file;
}

const SCRIPT = path.join(import.meta.dir, "..", "checks.ts");

describe("compareVersions", () => {
  test("compares each number, not the text", () => {
    expect(compareVersions("2.1.334", "2.1.334")).toBe(0);
    expect(compareVersions("2.1.1000", "2.1.334")).toBeGreaterThan(0);
    expect(compareVersions("2.1.99", "2.1.334")).toBeLessThan(0);
    expect(compareVersions("3.0.0", "2.9.999")).toBeGreaterThan(0);
  });
});

describe("runChecks (R11.2)", () => {
  test("passes on Claude Code 2.1.334 on macOS", async () => {
    const claude = await fakeClaude("2.1.334 (Claude Code)");
    const answer = await runChecks({ env: { CLAUDECODE: "1" }, platform: "darwin", claude });
    expect(answer).toEqual({
      result: "ok",
      platform: "darwin",
      claudeCode: "2.1.334",
      message: null,
      checks: [
        { name: "host", ok: true, message: "The host is Claude Code." },
        {
          name: "claude-code",
          ok: true,
          message: `Claude Code 2.1.334 is ${MINIMUM_CLAUDE_CODE} or newer.`,
        },
        { name: "platform", ok: true, message: "The platform is macOS." },
      ],
    });
  });

  test("passes on Linux with a newer version", async () => {
    const claude = await fakeClaude("2.2.0 (Claude Code)");
    const answer = await runChecks({ env: { CLAUDECODE: "1" }, platform: "linux", claude });
    expect(answer.result).toBe("ok");
    expect(answer.claudeCode).toBe("2.2.0");
    expect(answer.checks[2]).toEqual({
      name: "platform",
      ok: true,
      message: "The platform is Linux.",
    });
  });

  test("stops outside Claude Code (DEC-131)", async () => {
    const claude = await fakeClaude("2.1.334 (Claude Code)");
    const answer = await runChecks({ env: {}, platform: "darwin", claude });
    expect(answer.result).toBe("stop");
    expect(answer.checks[0]?.ok).toBe(false);
    expect(answer.message).toBe(
      "The statusline needs Claude Code, and this script does not run inside Claude Code.",
    );
  });

  test("stops on a version before 2.1.334 and tells the person to update (DEC-147)", async () => {
    const claude = await fakeClaude("2.1.333 (Claude Code)");
    const answer = await runChecks({ env: { CLAUDECODE: "1" }, platform: "darwin", claude });
    expect(answer.result).toBe("stop");
    expect(answer.claudeCode).toBe("2.1.333");
    expect(answer.message).toBe(
      "The statusline needs Claude Code 2.1.334 or newer. This machine has 2.1.333. Update Claude Code, then start the setup again.",
    );
  });

  test("stops when the claude command is absent or prints no version", async () => {
    const absent = await runChecks({
      env: { CLAUDECODE: "1" },
      platform: "linux",
      claude: path.join(work, "no-such-claude"),
    });
    expect(absent.result).toBe("stop");
    expect(absent.claudeCode).toBeNull();
    expect(absent.message).toContain("cannot read the version of Claude Code");

    const broken = await runChecks({
      env: { CLAUDECODE: "1" },
      platform: "linux",
      claude: await fakeClaude("error", 3),
    });
    expect(broken.claudeCode).toBeNull();
    expect(broken.result).toBe("stop");
  });

  test("stops on Windows and names the two platforms (DEC-173)", async () => {
    const claude = await fakeClaude("2.1.334 (Claude Code)");
    const answer = await runChecks({ env: { CLAUDECODE: "1" }, platform: "win32", claude });
    expect(answer.result).toBe("stop");
    expect(answer.message).toBe(
      "The statusline setup supports macOS and Linux. This machine is win32, so the setup enables nothing.",
    );
  });

  test("gives the message of the first check that fails", async () => {
    const claude = await fakeClaude("2.1.300 (Claude Code)");
    const answer = await runChecks({ env: {}, platform: "win32", claude });
    expect(answer.checks.map((check) => check.ok)).toEqual([false, false, false]);
    expect(answer.message).toStartWith("The statusline needs Claude Code, and");
  });
});

describe("the command", () => {
  /**
   * Runs the script with a throwaway home and `claude` from `work` first on the PATH. The cache of
   * the Bun transpiler is off, so that only a write of the script itself changes the home.
   */
  function run(args: string[], env: Record<string, string>) {
    return Bun.spawnSync(["bun", SCRIPT, ...args], {
      env: {
        PATH: `${work}:${process.env.PATH}`,
        HOME: work,
        BUN_RUNTIME_TRANSPILER_CACHE_PATH: "0",
        ...env,
      },
    });
  }

  test("prints one JSON answer and exits 0, 1 or 2; --dry-run writes nothing", async () => {
    await fakeClaude("2.1.334 (Claude Code)");
    const before = await readdir(work);
    const ok = run(["--dry-run"], { CLAUDECODE: "1" });
    const platformOk = process.platform === "darwin" || process.platform === "linux";
    expect(ok.exitCode).toBe(platformOk ? 0 : 1);
    expect(JSON.parse(ok.stdout.toString()).claudeCode).toBe("2.1.334");
    expect(await readdir(work)).toEqual(before);

    const stop = run([], { CLAUDECODE: "" });
    expect(stop.exitCode).toBe(1);
    expect(JSON.parse(stop.stdout.toString()).result).toBe("stop");

    const usage = run(["--what"], { CLAUDECODE: "1" });
    expect(usage.exitCode).toBe(2);
    expect(JSON.parse(usage.stdout.toString()).result).toBe("usage");
  });
});
