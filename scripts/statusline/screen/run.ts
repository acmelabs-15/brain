/**
 * The screen test of the statusline (DEC-155): runs each plan in real Claude Code sessions, one
 * session for each renderer, and reads the screen with `@xterm/headless`.
 *
 *   bun scripts/statusline/screen/run.ts [plan ...] [--out <dir>] [--keep]
 *
 * A plan is the name of a file in `plans/`, such as `focus`, or the path of another `.json` file.
 * With no plan it runs each plan in `plans/`. Each session loads the Brain plugin from this repo
 * and the test mods that the plan names, with a throwaway home and config folder, a dummy API key
 * and a local stand-in for the API (see lib.ts). It needs `claude` on the PATH. The screens go to
 * `--out`, or to a new temporary folder. `--keep` keeps the work folder of each session.
 *
 * A plan:
 *   { cols, rows, renderers: ["fullscreen", "classic"], mods: ["site-mod"], site?: {...},
 *     focusKey?: true, settings?: {...}, env?: {...}, steps: [...],
 *     projectSettings?: {...}, localSettings?: {...}, fontRecord?: false,
 *     cases?: [{ name, settings?, env?, steps?, projectSettings?, localSettings?, fontRecord? }] }
 *
 * `focusKey` binds the focus key of the statusline, Ctrl+X S, in the throwaway config folder of
 * each session, with the write of the statusline setup (`setup/keybinding.ts`).
 *
 * `settings` go over the settings of the session: `pluginConfigs["brain@inline"].options` holds
 * the options of the Brain plugin, which `--plugin-dir` loads as `brain@inline`.
 * `projectSettings` is the file `.claude/settings.json` of the throwaway project, and
 * `localSettings` is its file `.claude/settings.local.json`; with no value the project has no such
 * file (SPEC-010 R9.5). Each session has a record of the font build with no list of codes in its
 * plugin data folder, so that the font check of the mod passes; `fontRecord: false` leaves the
 * record out (R1.7). A plan with
 * `cases` runs each case as its own sessions; a case merges its settings and variables over the
 * plan's. A plan cannot set the variables of the harness or a setting that can give a login, a
 * key or other variables (`planCases` in lib.ts). The steps, as the type `Step` of lib.ts:
 *   {waitFor: "text", timeoutMs?}  wait until a row holds the text
 *   {wait: ms}                     wait
 *   {keys: "text"}                 type into the session
 *   {snap: "name", renderers?: [...], checkSite?: true, pills?: {texts: [...]} | false,
 *    holds?: [...], lacks?: [...], prompt?: "text",
 *    countRows?: {text, expect}}   save the screen and check the site mod or the pills of the Brain
 *                                  mod (or that no glyph of the statusline shows), texts that a
 *                                  row holds and texts that no row holds (a glyph as `{U+16D4}`),
 *                                  the text of the prompt, and the count of the rows of a menu
 *                                  that hold `text`, such as the rows of the Brain plugin in
 *                                  `/config` (`countRows` in lib.ts)
 *   {watch: ms, sees?: [...]}      read the screen each 40 ms: each frame must hold a pill row,
 *                                  each text must show in a frame, and 1 s must follow the last
 *   {settings: {...}}              write over the user settings file, as a hand edit does
 *   {run: ["git", ...]}            run git in the project, for 10 s at most
 *   {mouse: "move" | "down" | "up",
 *    col, row, ticks?}             the mouse at a cell, counted from 1: `move` moves the pointer
 *                                  there, `down` and `up` are a wheel tick, or `ticks` of them;
 *                                  in fullscreen rendering only
 *
 * `site` is needed only by a snap with `checkSite`. A snap with `renderers` is taken only in a
 * renderer of that list (`stepsFor` in lib.ts).
 *
 * It fails when a check fails, when a count of rows or the text of the prompt differs, when the pill cells differ between
 * the renderers, when the Brain mod did not load, or when a request went to the model API.
 */
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { typeFile } from "../../mod/api-types";
import type { Case, Cell, Plan, Renderer, Screen, Step } from "./lib";
import {
  checkFrames,
  checkPills,
  checkSite,
  compareCells,
  copyMod,
  countRows,
  decodeGlyphs,
  isBlank,
  makeWork,
  modelRequests,
  planCases,
  printable,
  promptText,
  startSession,
  startStandIn,
  statuslineGlyph,
  stepsFor,
} from "./lib";
import { installedVersion } from "./session";

const here = import.meta.dir;
const root = path.resolve(here, "../../..");
const defaultTimeoutMs = 30_000;
/** A watch reads a frame each 40 ms, so 25 frames are 1 s after the last text of `sees`. */
const framesAfterSees = 25;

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

/**
 * The text checks of one snap: each text that a row must hold, each text that no row may hold,
 * and the text of the prompt. A plan names a glyph of a text by its code point, as `{U+16D4}`.
 */
function checkTexts(label: string, step: Extract<Step, { snap: string }>, screen: Screen): void {
  for (const text of step.holds ?? []) {
    if (screen.lines.some((line) => line.includes(decodeGlyphs(text)))) {
      pass(`${label}: a row holds "${text}"`);
    } else {
      fail(`${label}: no row holds "${text}"`);
    }
  }
  for (const text of step.lacks ?? []) {
    const row = screen.lines.findIndex((line) => line.includes(decodeGlyphs(text)));
    if (row === -1) {
      pass(`${label}: no row holds "${text}"`);
    } else {
      fail(`${label}: row ${row} holds "${text}"`);
    }
  }
  if (step.prompt !== undefined) {
    const text = promptText(screen.lines);
    if (text === step.prompt) {
      pass(`${label}: the prompt holds "${text}"`);
    } else {
      fail(`${label}: the prompt holds ${JSON.stringify(text)}, not "${step.prompt}"`);
    }
  }
}

/**
 * The checks of one snap. Returns the checked pill cells, or undefined when none were checked. A
 * snap checks the pill of the site mod or the pills of the Brain mod, not both.
 */
function checkSnap(
  label: string,
  step: Extract<Step, { snap: string }>,
  plan: Plan,
  renderer: Renderer,
  screen: Screen,
): Cell[] | undefined {
  if (step.checkSite === true && step.pills !== undefined) {
    throw new Error(`${label}: a snap has checkSite or pills, not both`);
  }
  let cells: Cell[] | undefined;
  if (step.checkSite === true) {
    if (plan.site === undefined) {
      throw new Error(`${label}: checkSite needs the site of the plan`);
    }
    const result = checkSite(screen, plan.site, renderer === "fullscreen");
    for (const failure of result.failures) {
      fail(`${label}: ${failure}`);
    }
    if (result.failures.length === 0) {
      pass(`${label}: the site mod drew at the StatusLine site, row ${result.pillRow}`);
      cells = screen.cells[result.pillRow] ?? [];
    }
  }
  if (step.pills !== undefined) {
    const result = checkPills(screen, step.pills);
    for (const failure of result.failures) {
      fail(`${label}: ${failure}`);
    }
    if (result.failures.length === 0) {
      if (step.pills === false) {
        pass(`${label}: no glyph of the statusline shows`);
      } else {
        pass(`${label}: the Brain mod drew the pills, rows ${result.pillRows.join(", ")}`);
        cells = result.pillRows.flatMap((y) => screen.cells[y] ?? []);
      }
    }
  }
  checkTexts(label, step, screen);
  if (step.countRows !== undefined) {
    const { text, expect } = step.countRows;
    const count = countRows(screen.lines, text);
    if (count === expect) {
      pass(`${label}: ${count} rows hold "${text}"`);
    } else {
      fail(`${label}: ${count} rows hold "${text}", not ${expect}`);
    }
  }
  return cells;
}

/** Runs one case in one renderer. Returns the pill cells of each checked snap, by snap name. */
async function runSession(
  plan: Plan,
  testCase: Case,
  renderer: Renderer,
  out: string,
  keep: boolean,
): Promise<Map<string, Cell[]>> {
  const label = `${testCase.name}-${renderer}`;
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
    settings: testCase.settings,
    env: testCase.env,
    focusKey: testCase.focusKey,
    projectSettings: testCase.projectSettings,
    localSettings: testCase.localSettings,
    fontRecord: testCase.fontRecord,
  });
  try {
    for (const step of stepsFor(testCase.steps, renderer)) {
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
        const cells = checkSnap(`${label}-${step.snap}`, step, plan, renderer, screen);
        if (cells !== undefined) {
          pills.set(step.snap, cells);
        }
      } else if ("watch" in step) {
        const frames = await session.watch(step.watch);
        const frameFailures = checkFrames(frames, step.sees ?? [], framesAfterSees);
        for (const failure of frameFailures) {
          fail(`${label}-watch: ${failure}`);
        }
        if (frameFailures.length === 0) {
          pass(`${label}-watch: each of ${frames.length} frames held a pill row`);
        }
      } else if ("settings" in step) {
        await session.changeSettings(step.settings);
      } else if ("run" in step) {
        session.run(step.run);
      } else if ("mouse" in step) {
        await session.mouse(step);
      } else {
        throw new Error(`${label}: unknown step ${JSON.stringify(step)}`);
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

/** Runs one case in each renderer, and compares the pill cells of each snap between them. */
async function runCase(plan: Plan, testCase: Case, out: string, keep: boolean): Promise<void> {
  const byRenderer = new Map<Renderer, Map<string, Cell[]>>();
  for (const renderer of testCase.renderers) {
    byRenderer.set(renderer, await runSession(plan, testCase, renderer, out, keep));
  }
  const [first, ...others] = testCase.renderers;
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
          `${testCase.name}-${snap}: the pill cells are the same in ${first} and ${other} (${cells.filter((c) => !isBlank(c)).length} cells)`,
        );
      } else {
        fail(
          `${testCase.name}-${snap}: the pill cells differ in ${first} and ${other}: ${differences.slice(0, 4).join(" | ")}`,
        );
      }
    }
  }
}

async function runPlan(file: string, out: string, keep: boolean): Promise<void> {
  const plan = (await Bun.file(file).json()) as Plan;
  const name = path.basename(file, ".json");
  console.log(`\n### ${name}: ${plan.description}`);
  for (const testCase of planCases(name, plan)) {
    await runCase(plan, testCase, out, keep);
  }
}

/** The files of the plans that the arguments name, or each stored plan when they name none. */
export function planFiles(args: readonly string[], stored: readonly string[]): string[] {
  const inPlans = (file: string) => path.join(here, "plans", file);
  const named = args.filter((arg, i) => !arg.startsWith("--") && args[i - 1] !== "--out");
  if (named.length === 0) {
    return stored
      .filter((file) => file.endsWith(".json"))
      .toSorted()
      .map(inPlans);
  }
  return named.map((name) => {
    if (name.endsWith(".json")) {
      return path.resolve(name);
    }
    if (!stored.includes(`${name}.json`)) {
      throw new Error(`no plan ${name} in scripts/statusline/screen/plans`);
    }
    return inPlans(`${name}.json`);
  });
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
  const plans = planFiles(args, await readdir(path.join(here, "plans")));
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
