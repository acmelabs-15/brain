// The rows of the statusline in `/config` (SPEC-010 R9.7, R9.8). While `statuslineAllOptions` is
// `off`, the menu shows only the 5 rows that DEC-165 marks as visible, and hides each detail row
// (DEC-152). A hidden row still takes a value from `settings.json` and from `/config key=value`
// (RES-280). A change of the switch reloads the mod, and the menu then asks again (RES-290), so
// the options of this copy of the mod decide each answer. A row whose option the project settings
// or the local settings set gets one sentence in its help text (DEC-215).
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import { statuslineOptions } from "./options";
import type { ScopeEntries } from "./scope";
import { pickValue } from "./values";
import type { OptionValues } from "./values";

/** The keys of the detail rows: each option that DEC-165 does not mark as visible. */
const detailKeys = new Set(statuslineOptions.filter((row) => !row.visible).map((row) => row.key));

/** The part of a `/config` row that this answer reads and changes (`ConfigDescribeInput`). */
type ConfigRow = {
  readonly key: string;
  /** The help text beneath the label of the row. */
  readonly description?: string;
  readonly isHidden: boolean;
};

/**
 * The sentence of R9.8 for an option that a settings file of the project sets (agent's choice
 * 189), or `undefined` where neither file sets it. Claude Code owns the value of a row: the row
 * shows the value of the user settings, and a change in the menu goes there. So the sentence
 * names the higher file that sets the option, with its value.
 */
function scopeSentence(field: string, entries: ScopeEntries): string | undefined {
  // The higher file comes first.
  const files = [
    [".claude/settings.local.json", entries.local],
    [".claude/settings.json", entries.project],
  ] as const;
  const setBy = files.find(([, entry]) => Object.hasOwn(entry, field));
  if (setBy === undefined) {
    return undefined;
  }
  const [file, entry] = setBy;
  const value = entry[field];
  const text = typeof value === "string" ? value : JSON.stringify(value);
  return `In this project, ${file} sets this option to ${text}. A change here goes to your user settings.`;
}

/**
 * The answer of the `config.describe` hook for one `/config` row. A plugin row has the key
 * `<plugin>.<field>` (RES-290), and `plugin` is the name of this plugin, so the rows of Claude
 * Code and of other plugins stay as they are. For a row of this plugin:
 * - a detail row of the statusline gets `isHidden: true` while `statuslineAllOptions` is not
 *   `on` (R9.7);
 * - a row whose option an entry of `entries` sets gets the sentence of R9.8 at the end of its help
 *   text. `entries` are the options that the project settings and the local settings set, from
 *   the scope read; with none, no row gets a sentence.
 * Each other row is the row as it is.
 */
export function describeStatuslineRow<T extends ConfigRow>(
  plugin: string,
  row: T,
  options: OptionValues,
  entries?: ScopeEntries,
): T {
  const prefix = `${plugin}.`;
  if (!row.key.startsWith(prefix)) {
    return row;
  }
  const field = row.key.slice(prefix.length);
  let answer = row;
  if (detailKeys.has(field) && pickValue(options, "statuslineAllOptions") !== "on") {
    answer = { ...answer, isHidden: true };
  }
  const sentence = entries === undefined ? undefined : scopeSentence(field, entries);
  if (sentence !== undefined) {
    const { description } = row;
    const helpText =
      description === undefined || description === "" ? sentence : `${description} ${sentence}`;
    answer = { ...answer, description: helpText };
  }
  return answer;
}
