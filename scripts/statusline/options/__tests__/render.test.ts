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
  test("declares the 85 keys of the option table, in its order", () => {
    expect(fields).toHaveLength(85);
    expect(fields.map(([key]) => key)).toEqual(statuslineOptions.map((each) => each.key));
  });

  test("gives each default the type of its field", () => {
    for (const [key, field] of fields) {
      expect([key, typeof field.default]).toEqual([key, field.type]);
    }
  });

  test("gives each pick a default from its list", () => {
    const picks = fields.filter(([, field]) => field.options !== undefined);
    expect(picks).toHaveLength(34);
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

  test("holds the cut options of R9.1 with their title, kind and default", () => {
    const config = manifest.userConfig ?? {};
    const switches = [
      ["statuslineDirectoryCut", "Statusline directory cut"],
      ["statuslineRepoCut", "Statusline repo cut"],
      ["statuslineRepoBranchCut", "Statusline repo branch cut"],
    ] as const;
    const lengths = [
      ["statuslineDirectoryCutLength", "Statusline directory cut length"],
      ["statuslineRepoCutLength", "Statusline repo cut length"],
      ["statuslineRepoBranchCutLength", "Statusline repo branch cut length"],
    ] as const;
    for (const [key, title] of switches) {
      expect([key, config[key]]).toEqual([
        key,
        expect.objectContaining({ type: "string", title, options: ["on", "off"], default: "on" }),
      ]);
    }
    for (const [key, title] of lengths) {
      expect([key, config[key]]).toEqual([
        key,
        expect.objectContaining({ type: "number", title, default: 20 }),
      ]);
      expect([key, config[key]?.options]).toEqual([key, undefined]);
    }
  });
});

/** Each `code span` of a text. */
function spans(text: string): string[] {
  return [...text.matchAll(/`(?<span>[^`]+)`/gu)].map((match) => match.groups?.span ?? "");
}

/** Each `code span` of the definition of the option `key`. */
function definitionSpans(key: string): string[] {
  return spans(statuslineOptions.find((each) => each.key === key)?.definition ?? "");
}

describe("the definition of each option (R12.2, R12.3)", () => {
  test("is present, and each userConfig description is the definition of its option", () => {
    const config = manifest.userConfig ?? {};
    for (const each of statuslineOptions) {
      expect([each.key, each.definition.length > 80]).toEqual([each.key, true]);
      expect([each.key, config[each.key]?.description]).toEqual([each.key, each.definition]);
    }
  });

  test("names each value of a pick", () => {
    for (const each of statuslineOptions) {
      if (each.kind === "pick") {
        expect([each.key, spans(each.definition)]).toEqual([
          each.key,
          expect.arrayContaining([...each.values]),
        ]);
      }
    }
  });

  test("names the default, and says that an option not in settings.json has it", () => {
    for (const each of statuslineOptions) {
      expect([each.key, each.definition]).toEqual([
        each.key,
        expect.stringContaining(`The default is \`${each.default}\`.`),
      ]);
      expect(each.definition).toContain("does not have this option, the mod uses the default");
    }
  });

  test("gives an icon option the name form, the code form and none, and progress or host where it takes them", () => {
    for (const each of statuslineOptions) {
      if (each.kind === "text" && each.values.includes("name")) {
        const named = spans(each.definition);
        expect([each.key, named]).toEqual([
          each.key,
          expect.arrayContaining(["nf-", "e725", "U+", "0x", "none"]),
        ]);
        for (const form of ["progress", "host"] as const) {
          expect([each.key, form, each.definition.includes(`With \`${form}\``)]).toEqual([
            each.key,
            form,
            each.values.includes(form),
          ]);
        }
      }
    }
  });

  test("gives a number its unit, and says what a wrong value does", () => {
    for (const each of statuslineOptions) {
      if (each.kind === "number") {
        const unit = `The unit is ${each.unit}`;
        expect([each.key, each.definition]).toEqual([each.key, expect.stringContaining(unit)]);
        expect(each.definition).toContain("A number below 0 gives the default.");
      }
    }
  });

  test("gives each cut length the unit cells, the mark, the least length 9 and the width cut (R12.2)", () => {
    const lengths = statuslineOptions.filter(
      (each) => each.kind === "number" && each.unit === "cells",
    );
    expect(lengths.map((each) => each.key)).toEqual([
      "statuslineDirectoryCutLength",
      "statuslineRepoCutLength",
      "statuslineRepoBranchCutLength",
    ]);
    for (const each of lengths) {
      const missing = [
        "The unit is cells",
        "the mark `…`",
        "With the default, a name of 21 cells shows its first 19 cells and `…`.",
        "so the name and the mark can take one cell less than this length.",
        "The least length is 9 cells.",
        "the width cut",
        "A number from 0 to below 9 counts as 9.",
        "A number that is not a whole number counts as the whole number below it.",
      ].filter((words) => !each.definition.includes(words));
      expect([each.key, missing]).toEqual([each.key, []]);
    }
  });

  test("says which names the width cut can cut further: the directory name and the branch name, not the repo name (R4.4)", () => {
    const definition = Object.fromEntries(
      statuslineOptions.map((each) => [each.key, each.definition]),
    );
    // The width cut counts cells, as the fixed cut does (the agent's choice 45).
    for (const key of ["statuslineDirectoryCutLength", "statuslineRepoBranchCutLength"]) {
      expect([key, definition[key]]).toEqual([
        key,
        expect.stringContaining(
          "the width cut can cut the name further: it keeps at least 8 cells and `…`, or one cell less before a character that takes two cells.",
        ),
      ]);
    }
    for (const key of ["statuslineDirectoryCut", "statuslineRepoBranchCut"]) {
      expect([key, definition[key]]).toEqual([
        key,
        expect.stringContaining("With `on` and with `off`, the width cut can still cut the name"),
      ]);
    }
    expect(definition.statuslineRepoCutLength).toContain(
      "the width cut can cut the name of the directory and the name of the branch further, but not the name of the project.",
    );
    expect(definition.statuslineRepoCut).toContain(
      "The width cut does not cut the name of the project",
    );
  });

  test("names the cut length in the definition of each cut switch, and the cut switch in the cut length", () => {
    const pairs = [
      ["statuslineDirectoryCut", "statuslineDirectoryCutLength"],
      ["statuslineRepoCut", "statuslineRepoCutLength"],
      ["statuslineRepoBranchCut", "statuslineRepoBranchCutLength"],
    ] as const;
    for (const [cut, length] of pairs) {
      expect([cut, definitionSpans(cut)]).toEqual([cut, expect.arrayContaining([length, "…"])]);
      expect([length, definitionSpans(length)]).toEqual([length, expect.arrayContaining([cut])]);
    }
  });

  test("gives each context limit its window size, its other limit and the rule that the first limit decides", () => {
    const limits = statuslineOptions.filter(
      (each) => each.kind === "number" && each.group === "Context pill, limits",
    );
    expect(limits.map((each) => each.key)).toEqual([
      "statuslineContextLargeWindowWarningTokens",
      "statuslineContextLargeWindowCriticalTokens",
      "statuslineContextSmallWindowWarningPercent",
      "statuslineContextSmallWindowCriticalPercent",
    ]);
    const other: Record<string, string> = {
      statuslineContextLargeWindowWarningTokens: "statuslineContextSmallWindowWarningPercent",
      statuslineContextLargeWindowCriticalTokens: "statuslineContextSmallWindowCriticalPercent",
      statuslineContextSmallWindowWarningPercent: "statuslineContextLargeWindowWarningTokens",
      statuslineContextSmallWindowCriticalPercent: "statuslineContextLargeWindowCriticalTokens",
    };
    for (const each of limits) {
      const size = each.key.includes("Large") ? "a large context window" : "a small context window";
      const border = each.key.includes("Warning") ? "400K tokens" : "500K tokens";
      expect(each.definition).toContain(`This limit is for ${size}.`);
      expect(each.definition).toContain(`\`${other[each.key]}\``);
      expect(each.definition).toContain(
        "For each level, the limit that the context gets to first decides.",
      );
      expect(each.definition).toContain(border);
    }
  });

  test("says what a wrong value of each kind does (RES-278)", () => {
    const said = {
      pick: "A value that is not in the list gives the default. The session then shows one line that names the option.",
      text: "A number or a list in the place of a text stops the full Brain mod at the next session start.",
      number: "A text in the place of a number stops the full Brain mod at the next session start.",
    };
    for (const each of statuslineOptions) {
      expect([each.key, each.definition.includes(said[each.kind])]).toEqual([each.key, true]);
    }
  });

  test("pairs each warning limit with its critical limit, and names the pair in both definitions (R3.5)", () => {
    const pairs = statuslineOptions.flatMap((each) =>
      each.kind === "number" && each.criticalLimit !== undefined
        ? [[each.key, each.criticalLimit]]
        : [],
    );
    expect(pairs).toEqual([
      ["statuslineContextLargeWindowWarningTokens", "statuslineContextLargeWindowCriticalTokens"],
      ["statuslineContextSmallWindowWarningPercent", "statuslineContextSmallWindowCriticalPercent"],
      ["statuslineUsageCreditsWarningPercent", "statuslineUsageCreditsCriticalPercent"],
    ]);
    for (const [warning = "", critical = ""] of pairs) {
      const back = statuslineOptions.find((each) => each.key === critical);
      expect(back?.kind === "number" ? back.warningLimit : undefined).toBe(warning);
      expect(statuslineOptions.find((each) => each.key === warning)?.definition).toContain(
        `When this limit is above \`${critical}\``,
      );
      expect(back?.definition).toContain(`When \`${warning}\` is above this limit`);
    }
  });

  test("says that the logic of the pill still decides, for each option that permits a part", () => {
    for (const each of statuslineOptions) {
      const permits = each.group !== "No pill" && each.kind !== "number";
      expect([each.key, each.definition.includes("The logic of the pill still decides")]).toEqual([
        each.key,
        permits,
      ]);
    }
  });

  test("says that a cut switch changes how the name shows, not that it permits a part (DEC-135)", () => {
    const cuts = ["statuslineDirectoryCut", "statuslineRepoCut", "statuslineRepoBranchCut"];
    const permits = "This option only permits what it names.";
    const saidPermits = statuslineOptions
      .filter((each) => each.definition.includes(permits))
      .map((each) => each.key);
    // The options that permit a part: the 34 picks less the 5 main options and the 3 cut
    // switches, and the 39 free texts.
    expect(saidPermits).toHaveLength(65);
    expect(saidPermits.filter((key) => cuts.includes(key))).toEqual([]);
    for (const key of cuts) {
      const definition = statuslineOptions.find((each) => each.key === key)?.definition;
      expect([key, definition]).toEqual([
        key,
        expect.stringContaining(
          "This option changes how the name shows. The logic of the pill still decides if the name shows.",
        ),
      ]);
    }
  });

  test("uses no word that GLOSSARY.md marks Avoid for the statusline", () => {
    const avoid = [
      /status bar/iu,
      /\bstatus line\b/iu,
      /\bfooter\b/iu,
      /\bbadge\b/iu,
      /\bwidget\b/iu,
      /folder pill/iu,
      /(?<!usage )credits pill/iu,
      /rate limit pill/iu,
      /(?<!progress )\bbar\b/iu,
      /\bring\b/iu,
      /session-end note/iu,
      /\bseverity\b/iu,
    ];
    for (const each of statuslineOptions) {
      const found = avoid.filter((word) => word.test(each.definition)).map(String);
      expect([each.key, found]).toEqual([each.key, []]);
    }
  });
});

const optionsDoc = await Bun.file(
  path.join(repo, "skills/setup-brain/statusline/OPTIONS.md"),
).text();
const userDoc = await Bun.file(path.join(repo, "docs/statusline.md")).text();

describe("the two docs of the options (R12.1)", () => {
  const start = "<!-- brain:statusline-options:start -->";
  const end = "<!-- brain:statusline-options:end -->";

  test("OPTIONS.md names its source and holds each key, title and definition", () => {
    expect(optionsDoc).toContain("mod/statusline/options.ts");
    for (const each of statuslineOptions) {
      expect([each.key, optionsDoc.includes(`### \`${each.key}\``)]).toEqual([each.key, true]);
      expect([each.key, optionsDoc.includes(each.title)]).toEqual([each.key, true]);
      expect([each.key, optionsDoc.includes(each.definition)]).toEqual([each.key, true]);
    }
  });

  test("the option part of docs/statusline.md sits between its markers and holds each definition", () => {
    const from = userDoc.indexOf(start);
    const to = userDoc.indexOf(end);
    expect([from > 0, to > from]).toEqual([true, true]);
    const inside = userDoc.slice(from, to);
    for (const each of statuslineOptions) {
      expect([each.key, inside.indexOf(`#### \`${each.key}\``) > 0]).toEqual([each.key, true]);
      expect([each.key, inside.indexOf(each.definition) > 0]).toEqual([each.key, true]);
    }
  });

  test("groups the options under the groups of DEC-165, in their order", () => {
    const headings = [...optionsDoc.matchAll(/^## (?<name>.+)$/gmu)].map((m) => m.groups?.name);
    expect(headings).toEqual([
      "Main options",
      "Directory pill",
      "Repo pill",
      "Repo pill, branch segment",
      "Model pill",
      "Model pill, effort segment",
      "Model pill, fast segment",
      "Context pill",
      "Context pill, limits",
      "Usage pill 5h",
      "Usage pill 5h, reset segment",
      "Usage pill 5h, limit",
      "Usage pill 7d",
      "Usage pill 7d, reset segment",
      "Usage pill 7d, limit",
      "Spend pill",
      "Spend pill, reset segment",
      "Spend pill, limit",
      "Usage credits pill",
      "Usage credits pill, total segment",
      "Usage credits pill, reloads segment",
      "Usage credits pill, limits",
    ]);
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
    expect(Object.keys(doc.userConfig as object)).toHaveLength(85);
    const again = run(root, "--check");
    expect(again.code).toBe(0);
    expect(again.out).toContain("matches the option table");
  });

  test("writes OPTIONS.md and the option part of docs/statusline.md", async () => {
    const root = await fixture("docs", bare);
    const { out } = run(root);
    expect(out).toContain("written skills/setup-brain/statusline/OPTIONS.md");
    expect(out).toContain("written docs/statusline.md");
    const options = await Bun.file(`${root}/skills/setup-brain/statusline/OPTIONS.md`).text();
    expect(options).toStartWith("<!-- Generated by `bun run statusline:options`");
    const user = await Bun.file(`${root}/docs/statusline.md`).text();
    expect(user).toStartWith("<!-- brain:statusline-options:start -->\n## Options\n");
    expect(run(root, "--check").code).toBe(0);
  });

  test("with --check, fails when OPTIONS.md differs from the table", async () => {
    const root = await fixture("options-changed", bare);
    run(root);
    const file = `${root}/skills/setup-brain/statusline/OPTIONS.md`;
    const written = await Bun.file(file).text();
    await Bun.write(file, written.replace("The default is", "Default:"));
    const result = run(root, "--check");
    expect(result.code).toBe(1);
    expect(result.out).toContain("drift   skills/setup-brain/statusline/OPTIONS.md");
  });

  test("keeps the hand-written text around the option part of docs/statusline.md", async () => {
    const root = await fixture("user-doc", bare);
    const head = "# The Brain statusline\n\nHand-written text before.\n\n";
    const tail = "\n## Known limits\n\nHand-written text after.\n";
    const stale =
      "<!-- brain:statusline-options:start -->\nold text\n<!-- brain:statusline-options:end -->\n";
    await mkdir(`${root}/docs`, { recursive: true });
    await Bun.write(`${root}/docs/statusline.md`, `${head}${stale}${tail}`);
    expect(run(root, "--check").out).toContain("drift   docs/statusline.md");
    run(root);
    const user = await Bun.file(`${root}/docs/statusline.md`).text();
    expect(user).toStartWith(`${head}<!-- brain:statusline-options:start -->\n## Options\n`);
    expect(user).toEndWith(`<!-- brain:statusline-options:end -->\n${tail}`);
    expect(user).not.toContain("old text");
  });
});
