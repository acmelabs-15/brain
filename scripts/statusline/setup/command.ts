/**
 * A program that a setup script starts: no shell, so no argument is read as shell text.
 */

/** The longest wait for one program. */
const COMMAND_TIMEOUT_MS = 30_000;

/**
 * Runs a program and gives its standard output, or null when the program is absent, exits with a
 * code other than 0, or runs longer than the timeout.
 */
export async function commandOutput(
  command: string[],
  timeoutMs = COMMAND_TIMEOUT_MS,
): Promise<string | null> {
  try {
    const child = Bun.spawn(command, {
      stdout: "pipe",
      stderr: "ignore",
      stdin: "ignore",
      timeout: timeoutMs,
    });
    const [text, code] = await Promise.all([new Response(child.stdout).text(), child.exited]);
    return code === 0 ? text : null;
  } catch {
    // No such program.
    return null;
  }
}
