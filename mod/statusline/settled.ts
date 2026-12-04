// A read of the mods API that can fail without stopping a draw (SPEC-010 "Code Style", DEC-164).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

/** The answer of a call, or `fallback` when it fails. */
export async function settled<T>(read: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await read();
  } catch {
    return fallback;
  }
}
