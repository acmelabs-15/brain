// The manifest test of DEC-142 and DEC-155 (SPEC-010 seam 3), and the `--check` mode of the
// generator that writes the `userConfig` block of `.claude-plugin/plugin.json`.
import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { statuslineOptions } from "../../../../mod/statusline/options";

type Field = {
  type: string;
  title: string;
  description: string;
  default?: unknown;
  options?: unknown;
  min?: unknown;
  max?: unknown;
};

const repo = path.resolve(import.meta.dir, "../../../..");
const script = path.join(repo, "scripts/statusline/options/render.ts");
const manifest = (await Bun.file(path.join(repo, ".claude-plugin/plugin.json")).json()) as {
  userConfig?: Record<string, Field>;
};
const fields = Object.entries(manifest.userConfig ?? {});

describe("the userConfig block of the plugin manifest", () => {
  test("declares the 79 keys of the option table, in its order", () => {
    expect(fields.map(([key]) => key)).toEqual(statuslineOptions.map((each) => each.key));
  });

  test("gives each default the type of its field", () => {
    for (const [key, field] of fields) {
      expect([key, typeof field.default]).toEqual([key, field.type]);
    }
  });

  test("gives each pick a default from its list", () => {
    const picks = fields.filter(([, field]) => field.options !== undefined);
    expect(picks).toHaveLength(31);
    for (const [key, field] of picks) {
      expect([key, field.options]).toEqual([key, expect.arrayContaining([field.default])]);
    }
  });

  test("declares no min and no max on any field (DEC-134)", () => {
    const bounded = fields.filter(([, field]) => "min" in field || "max" in field);
    expect(bounded).toEqual([]);
  });

  test("gives each field a title and a description", () => {
    for (const [key, field] of fields) {
      expect([key, field.title.length > 0, field.description.length > 0]).toEqual([
        key,
        true,
        true,
      ]);
    }
  });

  test("holds the rows of DEC-165 with their title, kind and default", () => {
    const config = manifest.userConfig ?? {};
    expect(config.statusline).toMatchObject({
      type: "string",
      title: "Statusline",
      options: ["on", "off"],
      default: "off",
    });
    expect(config.statuslineRepoIconMain).toMatchObject({
      type: "string",
      title: "Statusline repo icon main",
      default: "host",
    });
    expect(config.statuslineRepoIconMain?.options).toBeUndefined();
    expect(config.statuslineContextLargeWindowCriticalTokens).toMatchObject({
      type: "number",
      title: "Statusline context large window critical tokens",
      default: 400_000,
    });
  });
});

describe("bun run statusline:options", () => {
  let work: string;

  beforeAll(async () => {
    work = await mkdtemp(`${tmpdir()}/brain-statusline-options-`);
  });

  afterAll(async () => {
    await rm(work, { recursive: true, force: true });
  });

  /** A repo root that holds only a plugin manifest with the given text. */
  async function fixture(name: string, text: string): Promise<string> {
    const root = `${work}/${name}`;
    await mkdir(`${root}/.claude-plugin`, { recursive: true });
    await Bun.write(`${root}/.claude-plugin/plugin.json`, text);
    return root;
  }

  function run(root: string, ...args: string[]) {
    const result = Bun.spawnSync(["bun", script, ...args], { cwd: root });
    return { code: result.exitCode, out: result.stdout.toString() };
  }

  const bare = `${JSON.stringify({ name: "brain", version: "0.0.0", hooks: "./h.json" }, null, 2)}\n`;

  test("with --check, fails and writes nothing when the manifest has no userConfig block", async () => {
    const root = await fixture("bare", bare);
    const result = run(root, "--check");
    expect(result.code).toBe(1);
    expect(result.out).toContain("drift   .claude-plugin/plugin.json");
    expect(await Bun.file(`${root}/.claude-plugin/plugin.json`).text()).toBe(bare);
  });

  test("with --check, fails when one default in the manifest differs from the table", async () => {
    const root = await fixture("bare-changed", bare);
    expect(run(root).code).toBe(0);
    const file = `${root}/.claude-plugin/plugin.json`;
    const written = await Bun.file(file).text();
    const changed = written.replace(/"default": (?<number>\d+)/u, '"default": 1$<number>');
    expect(changed).not.toBe(written);
    await Bun.write(file, changed);
    expect(run(root, "--check").code).toBe(1);
  });

  test("writes the block after the other fields, which it keeps, and then --check passes", async () => {
    const root = await fixture("written", bare);
    expect(run(root).out).toContain("written .claude-plugin/plugin.json");
    const doc = (await Bun.file(`${root}/.claude-plugin/plugin.json`).json()) as Record<
      string,
      unknown
    >;
    expect(Object.keys(doc)).toEqual(["name", "version", "hooks", "userConfig"]);
    expect(Object.keys(doc.userConfig as object)).toHaveLength(79);
    const again = run(root, "--check");
    expect(again.code).toBe(0);
    expect(again.out).toContain("matches the option table");
  });
});
