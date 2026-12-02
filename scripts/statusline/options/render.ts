/**
 * Write the `userConfig` block of `.claude-plugin/plugin.json` from the option table of the
 * statusline, `mod/statusline/options.ts` (SPEC-010 R9.2, R9.4).
 *
 *   bun run statusline:options            write the block
 *   bun run statusline:options -- --check exit 1 if the block differs from a fresh render
 *
 * Each option is one flat field (DEC-142). A pick is a `string` with `options`, a free text is a
 * `string`, and a number is a `number` with no `min` and no `max` (DEC-134). The other fields of
 * the manifest stay as they are.
 */
import { statuslineOptions } from "../../../mod/statusline/options";
import type { StatuslineOption } from "../../../mod/statusline/options";
import { readIfPresent } from "../../lib/files";

export const manifestPath = ".claude-plugin/plugin.json";

export type UserConfigField = {
  type: "string" | "number";
  title: string;
  description: string;
  options?: readonly string[];
  default: string | number;
};

export function userConfigField(option: StatuslineOption): UserConfigField {
  const head = {
    type: option.kind === "number" ? "number" : "string",
    title: option.title,
    description: option.definition,
  } as const;
  return option.kind === "pick"
    ? { ...head, options: option.values, default: option.default }
    : { ...head, default: option.default };
}

/** The manifest text with its `userConfig` block made from `options`. */
export function renderManifest(text: string, options: readonly StatuslineOption[]): string {
  const doc = JSON.parse(text) as Record<string, unknown>;
  doc.userConfig = Object.fromEntries(
    options.map((option) => [option.key, userConfigField(option)]),
  );
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/** Returns each output that differs from a fresh render. Writes them unless `check`. */
export async function renderAll(root: string, check: boolean): Promise<string[]> {
  const full = `${root}/${manifestPath}`;
  const current = await readIfPresent(full);
  if (current === null) {
    throw new Error(`${manifestPath} is missing in ${root}`);
  }
  const next = renderManifest(current, statuslineOptions);
  if (next === current) {
    return [];
  }
  if (!check) {
    await Bun.write(full, next);
  }
  return [manifestPath];
}

if (import.meta.main) {
  const check = process.argv.includes("--check");
  const changed = await renderAll(process.cwd(), check);
  for (const out of changed) {
    console.log(`${check ? "drift  " : "written"} ${out}`);
  }
  if (check && changed.length > 0) {
    console.log(`${changed.length} output(s) differ from the option table`);
    process.exit(1);
  }
  if (changed.length === 0) {
    console.log("every output matches the option table");
  }
}
