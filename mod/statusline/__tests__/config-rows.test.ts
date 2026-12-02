import { describe, expect, test } from "bun:test";
import path from "node:path";

import { describeStatuslineRow } from "../config-rows";

// SPEC-010 R9.7, with a stand-in for the `/config` menu (Testing Strategy, seam 2). The stand-in
// asks the answer of the `config.describe` hook for each row, as Claude Code 2.1.334 does: each
// built-in row, and each `userConfig` field of the manifest as `<plugin>.<field>` (RES-290). It
// shows each row that the answer does not hide. The expected rows come from the column Visible of
// DEC-165, from DEC-152 and from R9.1 (each cut option is a detail row), not from the option table.

const root = path.resolve(import.meta.dir, "../../..");
const manifest = (await Bun.file(path.join(root, ".claude-plugin/plugin.json")).json()) as {
  name: string;
  userConfig: Record<string, { title: string; description: string }>;
};

/** The 5 rows that DEC-165 marks as visible while `statuslineAllOptions` is `off`. */
const visibleFields = [
  "statusline",
  "statuslineAccountData",
  "statuslinePullRequest",
  "statuslineSessionEndMessage",
  "statuslineAllOptions",
];

type Row = {
  key: string;
  label: string;
  description?: string;
  isHidden: boolean;
  provider: { plugin: string; tier: string };
};

/** The rows of `/config`: two built-in rows, a row of another plugin, then each Brain field. */
function configRows(): Row[] {
  const engine = { plugin: "engine", tier: "core" };
  return [
    { key: "theme", label: "Theme", isHidden: false, provider: engine },
    { key: "fast", label: "Fast mode", isHidden: false, provider: engine },
    {
      key: "other.statuslineDirectory",
      label: "Statusline directory",
      isHidden: false,
      provider: { plugin: "other", tier: "user" },
    },
    ...Object.entries(manifest.userConfig).map(([field, row]) => ({
      key: `${manifest.name}.${field}`,
      label: row.title,
      description: row.description,
      isHidden: false,
      provider: { plugin: manifest.name, tier: "user" },
    })),
  ];
}

/** The keys of the rows that the stand-in menu shows, with the option values of the mod. */
function shownKeys(options: Record<string, unknown>): string[] {
  return configRows()
    .map((row) => describeStatuslineRow(manifest.name, row, options))
    .filter((row) => !row.isHidden)
    .map((row) => row.key);
}

function brainKeys(keys: string[]): string[] {
  return keys.filter((key) => key.startsWith(`${manifest.name}.`));
}

describe("the /config rows of the statusline (R9.7)", () => {
  test("the manifest has the 85 options of R9.1", () => {
    expect(Object.keys(manifest.userConfig)).toHaveLength(85);
  });

  test("shows the 5 visible rows while statuslineAllOptions is off", () => {
    expect(brainKeys(shownKeys({ statuslineAllOptions: "off" }))).toEqual(
      visibleFields.map((field) => `${manifest.name}.${field}`),
    );
  });

  test("shows the 5 visible rows while statuslineAllOptions has no value (default off)", () => {
    expect(brainKeys(shownKeys({}))).toHaveLength(5);
  });

  test("reads a value outside on and off as the default off (RES-290, run d1)", () => {
    expect(brainKeys(shownKeys({ statuslineAllOptions: "yes" }))).toHaveLength(5);
    expect(brainKeys(shownKeys({ statuslineAllOptions: true }))).toHaveLength(5);
  });

  test("shows each of the 85 rows, in the order of the manifest, while the switch is on", () => {
    const shown = brainKeys(shownKeys({ statuslineAllOptions: "on" }));
    expect(shown).toHaveLength(85);
    expect(shown).toEqual(
      Object.keys(manifest.userConfig).map((field) => `${manifest.name}.${field}`),
    );
  });

  test("hides each of the six cut options while the switch is off, and shows it while the switch is on (R9.1)", () => {
    const cuts = [
      "statuslineDirectoryCut",
      "statuslineDirectoryCutLength",
      "statuslineRepoCut",
      "statuslineRepoCutLength",
      "statuslineRepoBranchCut",
      "statuslineRepoBranchCutLength",
    ].map((field) => `${manifest.name}.${field}`);
    const off = shownKeys({ statuslineAllOptions: "off" });
    const on = shownKeys({ statuslineAllOptions: "on" });
    expect(cuts.filter((key) => off.includes(key))).toEqual([]);
    expect(cuts.filter((key) => on.includes(key))).toEqual(cuts);
  });

  test("leaves the built-in rows and the rows of another plugin alone", () => {
    expect(shownKeys({ statuslineAllOptions: "off" }).slice(0, 3)).toEqual([
      "theme",
      "fast",
      "other.statuslineDirectory",
    ]);
  });

  test("changes only isHidden: the key, label, description and provider stay", () => {
    const row = configRows().find((r) => r.key === `${manifest.name}.statuslineRepo`) as Row;
    expect(describeStatuslineRow(manifest.name, row, {})).toEqual({ ...row, isHidden: true });
    expect(describeStatuslineRow(manifest.name, row, { statuslineAllOptions: "on" })).toBe(row);
  });

  test("leaves a row of a plugin whose name only starts with the plugin name", () => {
    const row = { key: `${manifest.name}x.statuslineRepo`, isHidden: false };
    expect(describeStatuslineRow(manifest.name, row, {})).toBe(row);
  });

  test("keeps a row hidden that an earlier hook hid", () => {
    const row = { key: `${manifest.name}.statusline`, isHidden: true };
    expect(describeStatuslineRow(manifest.name, row, {})).toBe(row);
  });
});
