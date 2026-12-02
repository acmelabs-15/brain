/**
 * The screen test of the statusline (DEC-155): runs each plan in real Claude Code sessions, one
 * session for each renderer, and reads the screen with `@xterm/headless`.
 *
 *   bun scripts/statusline/screen/run.ts [plan.json ...] [--out <dir>] [--keep]
 *
 * With no plan it runs each plan in `plans/`. Each session loads the Brain plugin from this repo
 * and the test mods that the plan names, with a throwaway home and config folder, a dummy API key
 * and a local stand-in for the API (see lib.ts). It needs `claude` on the PATH. The screens go to
 * `--out`, or to a new temporary folder. `--keep` keeps the work folder of each session.
 *
 * A plan:
 *   { cols, rows, renderers: ["fullscreen", "classic"], mods: ["site-mod"], site: {...},
 *     steps: [ {waitFor: "text", timeoutMs} | {wait: ms} | {keys: "text"}
 *            | {snap: "name", checkSite?: true, countRows?: {text, expect}} ] }
 *
 * `site` is needed only by a snap with `checkSite`. `countRows` counts the rows of a menu that hold
 * `text`, such as the rows of the Brain plugin in `/config` (see `countRows` in lib.ts).
 *
 * It fails when a check of the site fails, when a count of rows differs, when the pill cells
 * differ between the renderers, when the Brain mod did not load, or when a request went to the
 * model API.
 */
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { installedVersion, typeFile } from "../../mod/api-types";
import type { Cell, Renderer, Screen, SiteExpectation } from "./lib";
import {
  checkSite,
  compareCells,
  copyMod,
  countRows,
  isBlank,
  makeWork,
  modelRequests,
  printable,
  startSession,
  startStandIn,
} from "./lib";

type Step =
  | { waitFor: string; timeoutMs?: number }
  | { wait: number }
  | { keys: string }
  | { snap: string; checkSite?: boolean; countRows?: { text: string; expect: number } };

type Plan = {
  description: string;
  cols: number;
  rows: number;
  renderers: Renderer[];
  mods: string[];
  site?: SiteExpectation;
  steps: Step[];
};

const here = import.meta.dir;
const root = path.resolve(here, "../../..");
/**
 * A glyph of the statusline: the pill caps U+E0B4 and U+E0B6, the dividers U+E0D6 and U+E0D7, the
 * ring and bar glyphs U+16A0 to U+16DF and the icons U+100000 to U+10001F of the statusline font.
 */
const statuslineGlyph = /[\u{E0B4}\u{E0B6}\u{E0D6}\u{E0D7}\u{16A0}-\u{16DF}\u{100000}-\u{10001F}]/u;
const defaultTimeoutMs = 30_000;

/** The failures of the whole run. */
const failures: string[] = [];

function fail(text: string): void {
  failures.push(text);
  console.log(`FAIL ${text}`);
}

function pass(text: string): void {
  console.log(`PASS ${text}`);
}

/**
 * Whether Claude Code wrote the type file beside the Brain mod. It writes the file when a session
 * loads the mod and the file is missing or out of date, so the run removes it first. Version
 * control ignores the file, and `bun run typecheck` writes it again when it is missing.
 */
async function typeFileWritten(): Promise<boolean> {
  try {
    const info = await stat(path.join(root, typeFile));
    return info.isFile();
  } catch {
    return false;
  }
}

/** Writes the screen and the cells of each row that holds a statusline glyph. */
async function save(out: string, name: string, screen: Screen): Promise<void> {
  const cells: Record<string, Cell[]> = {};
  for (const [y, line] of screen.lines.entries()) {
    if (statuslineGlyph.test(line)) {
      cells[`row${y}`] = screen.cells[y] ?? [];
    }
  }
  await writeFile(path.join(out, `${name}.txt`), `${printable(screen)}\n`);
  await writeFile(path.join(out, `${name}.cells.json`), `${JSON.stringify(cells, null, 1)}\n`);
}

/** Runs one plan in one renderer. Returns the pill cells of each checked snap, by snap name. */
async function runSession(
  name: string,
  plan: Plan,
  renderer: Renderer,
  out: string,
  keep: boolean,
): Promise<Map<string, Cell[]>> {
  const label = `${name}-${renderer}`;
  console.log(`\n=== ${label}`);
  const pills = new Map<string, Cell[]>();
  const work = await makeWork();
  const standIn = startStandIn();
  const mods = await Promise.all(plan.mods.map((mod) => copyMod(path.join(here, mod), work)));
  await rm(path.join(root, typeFile), { force: true });
  const session = await startSession({
    work,
    renderer,
    cols: plan.cols,
    rows: plan.rows,
    plugins: [root, ...mods],
    baseUrl: standIn.url,
  });
  try {
    for (const step of plan.steps) {
      if ("waitFor" in step) {
        if (!(await session.waitFor(step.waitFor, step.timeoutMs ?? defaultTimeoutMs))) {
          const screen = await session.screen();
          await save(out, `${label}-timeout`, screen);
          console.log(printable(screen));
          fail(
            `${label}: no row held "${step.waitFor}" in ${step.timeoutMs ?? defaultTimeoutMs} ms`,
          );
          break;
        }
      } else if ("wait" in step) {
        await Bun.sleep(step.wait);
      } else if ("keys" in step) {
        session.keys(step.keys);
      } else if ("snap" in step) {
        const screen = await session.screen();
        await save(out, `${label}-${step.snap}`, screen);
        console.log(`--- ${label}-${step.snap}\n${printable(screen)}`);
        if (step.countRows !== undefined) {
          const { text, expect } = step.countRows;
          const count = countRows(screen.lines, text);
          if (count === expect) {
            pass(`${label}-${step.snap}: ${count} rows hold "${text}"`);
          } else {
            fail(`${label}-${step.snap}: ${count} rows hold "${text}", not ${expect}`);
          }
        }
        if (step.checkSite === true) {
          if (plan.site === undefined) {
            throw new Error(`${name}: a snap with checkSite needs the site of the plan`);
          }
          const result = checkSite(screen, plan.site, renderer === "fullscreen");
          for (const failure of result.failures) {
            fail(`${label}-${step.snap}: ${failure}`);
          }
          if (result.failures.length === 0) {
            pass(
              `${label}-${step.snap}: the site mod drew at the StatusLine site, row ${result.pillRow}`,
            );
            pills.set(step.snap, screen.cells[result.pillRow] ?? []);
          }
        }
      } else {
        throw new Error(`${name}: unknown step ${JSON.stringify(step)}`);
      }
    }
  } finally {
    await session.stop();
    standIn.stop();
    await writeFile(
      path.join(out, `${label}-requests.json`),
      `${JSON.stringify(standIn.requests, null, 1)}\n`,
    );
    if (!keep) {
      await rm(work, { recursive: true, force: true });
    }
  }
  if (await typeFileWritten()) {
    pass(`${label}: the Brain mod loaded (Claude Code wrote ${typeFile})`);
  } else {
    fail(`${label}: the Brain mod did not load (Claude Code did not write ${typeFile})`);
  }
  const sent = modelRequests(standIn.requests);
  if (sent.length === 0) {
    pass(`${label}: no model request (${standIn.requests.length} other requests to the stand-in)`);
  } else {
    fail(
      `${label}: ${sent.length} model requests: ${sent.map((r) => `${r.method} ${r.path}`).join(", ")}`,
    );
  }
  return pills;
}

async function runPlan(file: string, out: string, keep: boolean): Promise<void> {
  const plan = (await Bun.file(file).json()) as Plan;
  const name = path.basename(file, ".json");
  console.log(`\n### ${name}: ${plan.description}`);
  const byRenderer = new Map<Renderer, Map<string, Cell[]>>();
  for (const renderer of plan.renderers) {
    byRenderer.set(renderer, await runSession(name, plan, renderer, out, keep));
  }
  const [first, ...others] = plan.renderers;
  const base = first === undefined ? undefined : byRenderer.get(first);
  for (const other of others) {
    for (const [snap, cells] of base ?? []) {
      const theirs = byRenderer.get(other)?.get(snap);
      if (theirs === undefined) {
        continue;
      }
      const differences = compareCells(cells, theirs);
      if (differences.length === 0) {
        pass(
          `${name}-${snap}: the pill cells are the same in ${first} and ${other} (${cells.filter((c) => !isBlank(c)).length} cells)`,
        );
      } else {
        fail(
          `${name}-${snap}: the pill cells differ in ${first} and ${other}: ${differences.slice(0, 4).join(" | ")}`,
        );
      }
    }
  }
}

async function main(): Promise<void> {
  const args = Bun.argv.slice(2);
  const keep = args.includes("--keep");
  const outAt = args.indexOf("--out");
  const out =
    outAt === -1
      ? await mkdtemp(path.join(tmpdir(), "brain-screen-out-"))
      : path.resolve(args[outAt + 1] ?? "");
  await mkdir(out, { recursive: true });
  const named = args.filter((a, i) => a.endsWith(".json") && args[i - 1] !== "--out");
  const stored = await readdir(path.join(here, "plans"));
  const plans =
    named.length > 0
      ? named.map((p) => path.resolve(p))
      : stored
          .filter((f) => f.endsWith(".json"))
          .toSorted()
          .map((f) => path.join(here, "plans", f));
  if (Bun.which("claude") === null) {
    console.error("claude is not on PATH, so the screen test cannot run");
    process.exit(1);
  }
  console.log(
    `Claude Code ${(await installedVersion()) ?? "unknown"}, ${process.platform}; screens in ${out}`,
  );
  for (const plan of plans) {
    await runPlan(plan, out, keep);
  }
  console.log(failures.length === 0 ? "\nRESULT: pass" : `\nRESULT: fail (${failures.length})`);
  process.exit(failures.length === 0 ? 0 : 1);
}

if (import.meta.main) {
  await main();
}
