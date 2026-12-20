import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import path from "node:path";

import { planFiles } from "../run";

const folder = path.join(import.meta.dir, "../plans");
const stored = readdirSync(folder).filter((file) => file.endsWith(".json"));

describe("the plans of a run", () => {
  test("no plan runs each stored plan, by name", () => {
    expect(planFiles([], ["site.json", "clear.json", "notes.md"])).toEqual([
      path.join(folder, "clear.json"),
      path.join(folder, "site.json"),
    ]);
  });

  test("a stored plan has its name, another plan has its path", () => {
    expect(planFiles(["clear", "--out", "screens", "/tmp/own.json", "--keep"], stored)).toEqual([
      path.join(folder, "clear.json"),
      "/tmp/own.json",
    ]);
  });

  test("a name with no plan stops the run", () => {
    expect(() => planFiles(["clear", "cleer"], stored)).toThrow("no plan cleer");
  });

  test("the workflow runs each stored plan in one part", async () => {
    const file = path.join(import.meta.dir, "../../../../.github/workflows/statusline-screen.yml");
    const workflow = Bun.YAML.parse(await Bun.file(file).text()) as {
      jobs: { screen: { strategy: { matrix: { plans: string[] } } } };
    };
    const parts = workflow.jobs.screen.strategy.matrix.plans;
    expect(parts.flatMap((part) => part.split(" ")).toSorted()).toEqual(
      stored.map((name) => path.basename(name, ".json")).toSorted(),
    );
  });
});
