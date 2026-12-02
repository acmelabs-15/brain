// The rows of the statusline in `/config` (SPEC-010 R9.7). While `statuslineAllOptions` is `off`,
// the menu shows only the 5 rows that DEC-165 marks as visible, and hides each detail row
// (DEC-152). A hidden row still takes a value from `settings.json` and from `/config key=value`
// (RES-280). A change of the switch reloads the mod, and the menu then asks again (RES-290), so
// the options of this copy of the mod decide each answer.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { statuslineOptions } from "./options";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

/** The keys of the detail rows: each option that DEC-165 does not mark as visible. */
const detailKeys = new Set(statuslineOptions.filter((row) => !row.visible).map((row) => row.key));

/** The part of a `/config` row that this answer reads and changes (`ConfigDescribeInput`). */
type ConfigRow = { readonly key: string; readonly isHidden: boolean };

/**
 * The answer of the `config.describe` hook for one `/config` row: the row with `isHidden: true`
 * for a detail row of the statusline while `statuslineAllOptions` is not `on`, else the row as it
 * is. A plugin row has the key `<plugin>.<field>` (RES-290), and `plugin` is the name of this
 * plugin, so the rows of Claude Code and of other plugins stay as they are.
 */
export function describeStatuslineRow<T extends ConfigRow>(
  plugin: string,
  row: T,
  options: OptionValues,
): T {
  const prefix = `${plugin}.`;
  const hidden =
    row.key.startsWith(prefix) &&
    detailKeys.has(row.key.slice(prefix.length)) &&
    pickValue(options, "statuslineAllOptions") !== "on";
  return hidden ? { ...row, isHidden: true } : row;
}
