/**
 * Write the types of the mods API that `mod/tsconfig.json` checks the mod against.
 *
 *   bun scripts/mod/api-types.ts
 *
 * Anthropic keeps these types in the Claude Code repository on GitHub. This script downloads the
 * file of one commit and checks its SHA-256, so the type check needs no Claude Code and gives the
 * same result each day. The bytes are those that Claude Code 2.1.335 writes beside a mod, after its
 * first line. The file has no open license, so git ignores it and the script holds its address only.
 *
 * Claude Code writes its own version to the same path when an interactive session loads the mod
 * from this folder. The hash then differs, and the next run puts the pinned file back.
 *
 * For a new minimum version of Claude Code, find its commit in the history of the file, then change
 * the three values of API_TYPES:
 * https://github.com/anthropics/claude-code/commits/main/mods/types/claude-code.d.ts
 */
import path from "node:path";

export const API_TYPES = {
  /** The minimum version of the statusline (DEC-218). */
  claudeCode: "2.1.335",
  url: "https://raw.githubusercontent.com/anthropics/claude-code/cd0d917542f2e5047352fc0bd7a1a488605d039a/mods/types/claude-code.d.ts",
  sha256: "e3d65aa76b062258decc57398ab5b5d2402a9634eec1cd843fb46a76db88ffed",
};

/** The file that `mod/tsconfig.json` reads, at the path that Claude Code uses. */
export const typeFile = ".claude-plugin/types/claude-code/index.d.ts";

const hashOf = (bytes: ArrayBuffer): string =>
  new Bun.CryptoHasher("sha256").update(bytes).digest("hex");

/** Writes the type file under `root`, unless the pinned file is there already. */
export async function writeApiTypes(
  root: string,
  source = API_TYPES,
): Promise<"present" | "downloaded"> {
  const file = Bun.file(path.join(root, typeFile));
  if ((await file.exists()) && hashOf(await file.arrayBuffer()) === source.sha256) {
    return "present";
  }
  const response = await fetch(source.url);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} for ${source.url}`);
  }
  const bytes = await response.arrayBuffer();
  if (hashOf(bytes) !== source.sha256) {
    throw new Error(`The SHA-256 is not ${source.sha256} for ${source.url}`);
  }
  await Bun.write(file, bytes);
  return "downloaded";
}

if (import.meta.main) {
  const result = await writeApiTypes(path.resolve(import.meta.dir, "../.."));
  console.log(`${typeFile}: ${result}, Claude Code ${API_TYPES.claudeCode}`);
}
