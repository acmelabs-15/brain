// Writes the name list of Nerd Fonts that the mod ships (SPEC-010 R5.5, DEC-159): one line
// `nf-<name> <code>` for each name of `glyphnames.json` of Nerd Fonts 3.5.1. The mod turns an
// icon option into a code with it; a mod cannot import JSON (RES-291 B3). The list is under the
// MIT License of Nerd Fonts; its notice is in licenses/nerd-fonts.LICENSE.
//
//   bun scripts/statusline/font/names.ts [glyphnames.json]
//
// With no file, the script downloads the pinned release. It stops when the SHA-256 is not the
// one of RES-291.
import path from "node:path";

const NERD_FONTS_RELEASE = "3.5.1";
const GLYPHNAMES_URL = `https://raw.githubusercontent.com/ryanoasis/nerd-fonts/v${NERD_FONTS_RELEASE}/glyphnames.json`;
const GLYPHNAMES_SHA256 = "d2fa6615a38eb527462cb71ff17aa44b1d6453d437ed263ab8d5b458393669e8";
export const NAME_LIST = path.join(
  import.meta.dir,
  "../../../mod/statusline/data/nerd-font-names.txt",
);

const HEADER = `# Nerd Fonts ${NERD_FONTS_RELEASE} glyphnames.json, MIT License: licenses/nerd-fonts.LICENSE. Written by scripts/statusline/font/names.ts.`;
const CODE = /^[0-9a-f]{4,5}$/u;
const NAME = /^[a-z0-9_-]+$/u;
const NAME_LIST_LINE = /^nf-\S+ (?<code>[0-9a-f]{4,5})$/u;
const DOWNLOAD_TIMEOUT_MS = 30_000;

type Glyphnames = { METADATA?: { version?: unknown } | null } & Record<string, unknown>;

/** The parsed `glyphnames.json`, when its bytes have the pinned SHA-256. */
export function checkedGlyphnames(bytes: Uint8Array): unknown {
  const sha256 = new Bun.CryptoHasher("sha256").update(bytes).digest("hex");
  if (sha256 !== GLYPHNAMES_SHA256) {
    throw new Error(
      `glyphnames.json has the SHA-256 ${sha256}, not ${GLYPHNAMES_SHA256} of Nerd Fonts ${NERD_FONTS_RELEASE} (RES-291)`,
    );
  }
  return JSON.parse(new TextDecoder().decode(bytes));
}

/** The text of the name list: a line that names the source, then `nf-<name> <code>` lines. */
export function nameList(glyphnames: unknown): string {
  const { METADATA: metadata, ...icons } = glyphnames as Glyphnames;
  if (metadata?.version !== NERD_FONTS_RELEASE) {
    throw new Error(
      `glyphnames.json is of Nerd Fonts ${String(metadata?.version)}, not ${NERD_FONTS_RELEASE}`,
    );
  }
  const lines = [HEADER];
  for (const [name, icon] of Object.entries(icons)) {
    if (!NAME.test(name)) {
      throw new Error(`the name ${name} has a character other than a-z, 0-9, _ and -`);
    }
    const code = (icon as { code?: unknown } | null)?.code;
    if (typeof code !== "string" || !CODE.test(code)) {
      throw new Error(`${name} has the code ${String(code)}, not 4 or 5 hex digits`);
    }
    lines.push(`nf-${name} ${code}`);
  }
  return `${lines.join("\n")}\n`;
}

/** Each code of the name list of Nerd Fonts (R5.5) one time, in the order of the list. */
export function nameListCodes(text: string): number[] {
  const codes = new Set<number>();
  for (const line of text.split("\n")) {
    const code = NAME_LIST_LINE.exec(line)?.groups?.code;
    if (code !== undefined) {
      codes.add(Number.parseInt(code, 16));
    }
  }
  return [...codes];
}

async function glyphnamesBytes(file: string | undefined): Promise<Uint8Array> {
  if (file !== undefined) {
    return await Bun.file(file).bytes();
  }
  const answer = await fetch(GLYPHNAMES_URL, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) });
  if (!answer.ok) {
    throw new Error(`${GLYPHNAMES_URL} answered ${answer.status}`);
  }
  return new Uint8Array(await answer.arrayBuffer());
}

async function main(args: string[]): Promise<number> {
  try {
    const text = nameList(checkedGlyphnames(await glyphnamesBytes(args[0])));
    await Bun.write(NAME_LIST, text);
    console.log(
      `${path.relative(process.cwd(), NAME_LIST)}: ${new TextEncoder().encode(text).length} bytes`,
    );
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

if (import.meta.main) {
  process.exitCode = await main(process.argv.slice(2));
}
