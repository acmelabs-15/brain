/**
 * The screen test of the statusline (DEC-155): starts Claude Code in a pseudo-terminal, feeds its
 * output to `@xterm/headless` and reads each cell of the screen, its character and its colors. This
 * is the harness of RES-270 with the cell compare of RES-289.
 *
 * Each session reads no login and sends no model request (RES-285): a throwaway home and config
 * folder, a dummy API key, a base URL on a local stand-in that answers each request with 401 and
 * records it, `CLAUDE_CODE_DISABLE_TERMINAL_TITLE=1` (no request for a session title), no away
 * summary and no prompt suggestion.
 */

import { cp, mkdir, mkdtemp, realpath, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import type { IBufferCell } from "@xterm/headless";
import { Terminal } from "@xterm/headless";

import { sessionConfig, sessionEnv, stop as stopSession } from "../../mod/api-types";
import { bindFocusKey, keybindingsFile } from "../setup/keybinding";

/** One cell of the screen. `fg` and `bg` are `#rrggbb`, `default` or `palN`. */
export type Cell = { x: number; text: string; fg: string; bg: string; dim: boolean; width: number };

/** Consecutive cells of one style. */
export type Run = { x: number; text: string; fg: string; bg: string; dim: boolean };

/** The screen at one moment: the text of each row and the cells of each row. */
export type Screen = { lines: string[]; cells: Cell[][] };

/** What a plan expects at the `StatusLine` site: the marker text and the runs of the pill. */
export type SiteExpectation = {
  marker: string;
  pill: { text: string; fg: string; bg: string; dim?: boolean }[];
};

export type Renderer = "fullscreen" | "classic";

export type Request = { method: string; path: string };

/** The settings of a session, as `settings.json` holds them. */
export type Settings = Record<string, unknown>;

/** What a snap expects of the statusline of the Brain mod: pill rows with these texts, or none. */
export type PillExpectation = { texts: string[] } | false;

/** A cell of the screen for the mouse: its column and its row, each counted from 1. */
export type ScreenPlace = { col: number; row: number };

/** The button codes of the SGR mouse mode: a move with no button, and a wheel tick. */
const MOUSE_CODES = { move: 35, up: 64, down: 65 } as const;

/**
 * The mouse at a cell: `move` moves the pointer there with no button, and `down` and `up` are a
 * wheel tick there. With `ticks` the step writes that many, each 100 ms after the one before.
 */
export type MouseStep = { mouse: keyof typeof MOUSE_CODES; ticks?: number } & ScreenPlace;

export type Step =
  | { waitFor: string; timeoutMs?: number }
  | { wait: number }
  | { keys: string }
  | {
      snap: string;
      /** The renderers that take this snap. With no list, each renderer of the case takes it. */
      renderers?: Renderer[];
      checkSite?: boolean;
      pills?: PillExpectation;
      holds?: string[];
      lacks?: string[];
      prompt?: string;
      countRows?: { text: string; expect: number };
    }
  | { watch: number; sees?: string[] }
  | { settings: Settings }
  | { run: string[] }
  | MouseStep;

/**
 * The steps of a case in one renderer. A snap with a list `renderers` is taken only in a renderer
 * of that list: the new dialog of the statusline shows other rows in fullscreen rendering than
 * in the classic renderer (SPEC-010 R15.5). Each other step runs in each renderer.
 */
export function stepsFor(steps: readonly Step[], renderer: Renderer): Step[] {
  return steps.filter(
    (step) =>
      !("snap" in step) || step.renderers === undefined || step.renderers.includes(renderer),
  );
}

/**
 * What a terminal writes for the mouse in the SGR mouse mode: a move of the pointer with no
 * button, or one wheel tick up or down, at a cell. Claude Code turns the mouse on in fullscreen
 * rendering only (RES-299), so a plan with a mouse step runs in that renderer only.
 */
export function mouseSequence(event: MouseStep["mouse"], at: ScreenPlace): string {
  return `\u001B[<${MOUSE_CODES[event]};${at.col};${at.row}M`;
}

/** The time after each write of a mouse step, so that Claude Code gets each wheel tick alone. */
const MOUSE_TICK_MS = 100;

/**
 * The files of a session beside its user settings: the two settings files of the project, and
 * the record of the font build (SPEC-010 R9.5, R1.7).
 */
export type SessionFiles = {
  /** The file `.claude/settings.json` of the project. With no value, the project has none. */
  projectSettings?: Settings;
  /** The file `.claude/settings.local.json` of the project. With no value, the project has none. */
  localSettings?: Settings;
  /**
   * False leaves out the record of the font build, so the statusline font is not set up in the
   * session. With no value, the plugin data folder of the session has a record with no list of
   * codes, as after the statusline setup (agent's choice 202).
   */
  fontRecord?: boolean;
};

/** One set of sessions of a plan: one session for each renderer. */
export type Case = SessionFiles & {
  name: string;
  renderers: Renderer[];
  settings: Settings;
  env: Record<string, string>;
  steps: Step[];
  /** The focus key of the statusline is bound in the config folder of each session. */
  focusKey: boolean;
};

export type Plan = SessionFiles & {
  description: string;
  cols: number;
  rows: number;
  renderers: Renderer[];
  mods: string[];
  site?: SiteExpectation;
  /**
   * True binds the focus key of the statusline, Ctrl+X S, in the throwaway config folder of each
   * session, with the write of the statusline setup (SPEC-010 R11.8).
   */
  focusKey?: boolean;
  settings?: Settings;
  env?: Record<string, string>;
  steps?: Step[];
  cases?: (SessionFiles & {
    name: string;
    settings?: Settings;
    env?: Record<string, string>;
    steps?: Step[];
  })[];
};

/**
 * A glyph of the statusline: the pill caps U+E0B4 and U+E0B6, the dividers U+E0D6 and U+E0D7, the
 * glyphs of the progress icon and the progress bar U+16A0 to U+16DF and the icons U+100000 to U+10001F of the statusline font.
 */
export const statuslineGlyph =
  /[\u{E0B4}\u{E0B6}\u{E0D6}\u{E0D7}\u{16A0}-\u{16DF}\u{100000}-\u{10001F}]/u;

const leftCap = "\u{E0B6}";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `patch` over `base`: objects merge key by key, each other value replaces. `base` stays. */
export function mergeSettings(base: Settings, patch: Settings): Settings {
  const merged: Settings = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const old = merged[key];
    merged[key] = isPlainObject(old) && isPlainObject(value) ? mergeSettings(old, value) : value;
  }
  return merged;
}

/**
 * Checks the statusline of the Brain mod on a screen. With texts: some rows hold a pill, a left cap
 * in a 24-bit color, and these pill rows hold each text. With `false`: no row holds a glyph of the
 * statusline, in a color or not, so a flat text of the pills fails too.
 */
export function checkPills(
  screen: Screen,
  expected: PillExpectation,
): { pillRows: number[]; failures: string[] } {
  if (expected === false) {
    const failures = screen.lines.flatMap((line, y) =>
      statuslineGlyph.test(line) ? [`row ${y} holds a glyph of the statusline`] : [],
    );
    return { pillRows: [], failures };
  }
  const pillRows = screen.cells.flatMap((row, y) =>
    row.some((c) => c.text === leftCap && c.fg.startsWith("#")) ? [y] : [],
  );
  if (pillRows.length === 0) {
    return { pillRows, failures: ["no row holds a pill of the statusline"] };
  }
  const pillText = pillRows.map((y) => screen.lines[y] ?? "").join("\n");
  const failures = expected.texts.flatMap((t) =>
    pillText.includes(t) ? [] : [`the pill rows do not hold "${t}"`],
  );
  return { pillRows, failures };
}

/**
 * Checks the frames of a watch: each frame holds a pill row, each text of `sees` shows in at least
 * one frame, and at least `framesAfter` frames follow the frame where the last of them first showed,
 * so a late change is checked too. A frame is the text of each row, with no colors, so here a pill
 * row is a row with a left cap.
 */
export function checkFrames(frames: string[][], sees: string[], framesAfter = 0): string[] {
  if (frames.length === 0) {
    return ["the watch read no frame"];
  }
  const failures: string[] = [];
  const framesWithoutPill = frames.flatMap((rows, i) =>
    rows.some((line) => line.includes(leftCap)) ? [] : [i + 1],
  );
  if (framesWithoutPill.length > 0) {
    failures.push(
      `${framesWithoutPill.length} of ${frames.length} frames held no pill row, the first is frame ${framesWithoutPill[0]}`,
    );
  }
  const firstShown = sees.map((text) =>
    frames.findIndex((rows) => rows.some((line) => line.includes(text))),
  );
  for (const [i, text] of sees.entries()) {
    if (firstShown[i] === -1) {
      failures.push(`no frame held "${text}"`);
    }
  }
  if (sees.length > 0 && !firstShown.includes(-1)) {
    const following = frames.length - 1 - Math.max(...firstShown);
    if (following < framesAfter) {
      failures.push(
        `only ${following} frames followed the frame where each text had shown, not ${framesAfter}`,
      );
    }
  }
  return failures;
}

/** A blank cell on the default background: a space and no write look the same there. */
export function isBlank(cell: Cell): boolean {
  return (cell.text === "" || cell.text === " ") && cell.bg === "default";
}

/**
 * The runs of a row. A blank cell on the default background is left out: a program that wrote a
 * space and a program that wrote nothing look the same there (RES-289).
 */
export function runsOf(cells: Cell[]): Run[] {
  const runs: Run[] = [];
  let last: Cell | undefined;
  for (const cell of cells) {
    if (isBlank(cell)) {
      last = undefined;
      continue;
    }
    const run = runs.at(-1);
    const same =
      run !== undefined &&
      last !== undefined &&
      last.x === cell.x - last.width &&
      run.fg === cell.fg &&
      run.bg === cell.bg &&
      run.dim === cell.dim;
    if (same) {
      run.text += cell.text;
    } else {
      runs.push({ x: cell.x, text: cell.text, fg: cell.fg, bg: cell.bg, dim: cell.dim });
    }
    last = cell;
  }
  return runs;
}

/** A plan names each glyph by its code point, as `{U+E0B6}`, so a reader sees it. */
export function decodeGlyphs(text: string): string {
  return text.replaceAll(/\{U\+(?<hex>[0-9A-F]{4,6})\}/gu, (_match, code: string) =>
    String.fromCodePoint(Number.parseInt(code, 16)),
  );
}

function describeRun(run: { text: string; fg: string; bg: string; dim?: boolean }): string {
  return `"${run.text}" ${run.fg} on ${run.bg}${run.dim === true ? " dim" : ""}`;
}

/**
 * Checks that the site mod drew at the `StatusLine` site of this screen: a row holds the marker
 * with the renderer that the site reported, and the row above it holds the pill with the expected
 * glyphs and colors.
 */
export function checkSite(
  screen: Screen,
  site: SiteExpectation,
  fullscreen: boolean,
): { pillRow: number; failures: string[] } {
  const markerRow = screen.lines.findIndex((line) => line.includes(site.marker));
  if (markerRow === -1) {
    return { pillRow: -1, failures: [`the site was not reached: no row holds ${site.marker}`] };
  }
  const want = `isFullscreen=${fullscreen}`;
  const got = screen.lines[markerRow]?.match(/isFullscreen=\S+/u)?.[0] ?? "no renderer";
  if (got !== want) {
    return { pillRow: markerRow - 1, failures: [`the site reported ${got}, not ${want}`] };
  }
  const pillRow = markerRow - 1;
  const runs = runsOf(screen.cells[pillRow] ?? []);
  const failures: string[] = [];
  if (runs.length !== site.pill.length) {
    failures.push(`the pill differs: ${runs.length} runs, not ${site.pill.length}`);
  }
  for (const [index, written] of site.pill.entries()) {
    const expected = { ...written, text: decodeGlyphs(written.text) };
    const run = runs[index];
    if (run === undefined) {
      continue;
    }
    const same =
      run.text === expected.text &&
      run.fg === expected.fg &&
      run.bg === expected.bg &&
      run.dim === (expected.dim ?? false);
    if (!same) {
      failures.push(
        `the pill differs: run ${index + 1} is ${describeRun(run)}, not ${describeRun(expected)}`,
      );
    }
  }
  return { pillRow, failures };
}

function codePoints(text: string): string {
  return [...text].map((c) => `U+${c.codePointAt(0)?.toString(16).toUpperCase()}`).join(" ");
}

function signature(cell: Cell): string {
  const dim = cell.dim ? " dim" : "";
  const wide = cell.width === 1 ? "" : ` width ${cell.width}`;
  return `x${cell.x} ${codePoints(cell.text)} ${cell.fg} on ${cell.bg}${dim}${wide}`;
}

/**
 * The cell compare of RES-289: the column, code point, colors, dim flag and width of each cell of
 * two rows, blank cells on the default background left out. Returns each difference.
 */
export function compareCells(a: Cell[], b: Cell[]): string[] {
  const left = a.filter((c) => !isBlank(c)).map(signature);
  const right = b.filter((c) => !isBlank(c)).map(signature);
  const differences: string[] = [];
  for (let i = 0; i < Math.max(left.length, right.length); i += 1) {
    if (left[i] !== right[i]) {
      differences.push(`${left[i] ?? "no cell"} != ${right[i] ?? "no cell"}`);
    }
  }
  return differences;
}

/**
 * The rows of a menu on the screen: each row that holds `text`, plus the count of each `↓ N more`
 * or `↑ N more` row. A menu that is taller than its place names its other rows that way: the
 * classic renderer shows 21 rows of `/config` and `↓ 58 more` under them. The count is right only
 * when the menu lists only the rows to count, as `/config` does after a search.
 */
export function countRows(lines: string[], text: string): number {
  let count = 0;
  for (const line of lines) {
    const more = line.match(/^\s*[↑↓] (?<n>\d+) more\s*$/u)?.groups?.n;
    if (more !== undefined) {
      count += Number(more);
    } else if (line.includes(text)) {
      count += 1;
    }
  }
  return count;
}

/** The prompt character of Claude Code: the first cell of the row of the prompt. */
const promptCharacter = "\u{276F}";

/**
 * The text of the prompt on a screen: the text after the prompt character in the last row that
 * starts with it, with no blank at each end. A no-break space follows the prompt character.
 * Undefined when no row starts with the prompt character.
 */
export function promptText(lines: string[]): string | undefined {
  const row = lines.findLast((line) => line.startsWith(promptCharacter));
  return row?.slice(promptCharacter.length).replaceAll("\u{A0}", " ").trim();
}

/** The requests that went to the model API. A screen test sends none. */
export function modelRequests(requests: Request[]): Request[] {
  return requests.filter((r) => r.path.startsWith("/v1/messages"));
}

/** A local stand-in for the API: it answers each request with 401 and records it. */
export function startStandIn(): { url: string; requests: Request[]; stop: () => void } {
  const requests: Request[] = [];
  const server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    fetch(request) {
      const url = new URL(request.url);
      requests.push({ method: request.method, path: `${url.pathname}${url.search}` });
      return Response.json(
        { type: "error", error: { type: "authentication_error", message: "screen test" } },
        { status: 401 },
      );
    },
  });
  return { url: `http://127.0.0.1:${server.port}`, requests, stop: () => server.stop(true) };
}

function hex(n: number): string {
  return `#${n.toString(16).padStart(6, "0")}`;
}

function colorOf(cell: IBufferCell, which: "fg" | "bg"): string {
  if (which === "fg") {
    if (cell.isFgRGB()) {
      return hex(cell.getFgColor());
    }
    return cell.isFgDefault() ? "default" : `pal${cell.getFgColor()}`;
  }
  if (cell.isBgRGB()) {
    return hex(cell.getBgColor());
  }
  return cell.isBgDefault() ? "default" : `pal${cell.getBgColor()}`;
}

export type SessionOptions = SessionFiles & {
  /** The throwaway folder of the session: home, config folder, project and mod copies. */
  work: string;
  renderer: Renderer;
  cols: number;
  rows: number;
  /** Plugin folders for `--plugin-dir`, in order. */
  plugins: string[];
  baseUrl: string;
  /** Settings over `sessionSettings`, such as the options of the Brain plugin. */
  settings?: Settings;
  /** Variables over `screenEnv`, such as `CLAUDE_AX_SCREEN_READER`. */
  env?: Record<string, string>;
  /** True binds the focus key of the statusline in the config folder of the session. */
  focusKey?: boolean;
};

/** The settings of a test session. The renderer comes from `tui` and its variable (RES-289). */
export function sessionSettings(renderer: Renderer): Record<string, unknown> {
  return {
    promptSuggestionEnabled: false,
    awaySummaryEnabled: false,
    respondToBashCommands: false,
    tui: renderer === "fullscreen" ? "fullscreen" : "default",
  };
}

/** The environment of a test session: `sessionEnv` of api-types.ts, with the variables of RES-285. */
export function screenEnv(
  work: string,
  renderer: Renderer,
  baseUrl: string,
): Record<string, string> {
  return {
    ...sessionEnv(work),
    ANTHROPIC_BASE_URL: baseUrl,
    COLORTERM: "truecolor",
    CLAUDE_CODE_ENABLE_AWAY_SUMMARY: "0",
    CLAUDE_CODE_NO_FLICKER: renderer === "fullscreen" ? "1" : "0",
  };
}

/**
 * Settings that can give a session a login, a key, another API or other variables. A plan never
 * sets them, so no plan can end the isolation of a session (SPEC-010 "Boundaries").
 */
const isolationSettings = [
  "env",
  "apiKeyHelper",
  "awsCredentialExport",
  "awsAuthRefresh",
  "gcpAuthRefresh",
  "forceLoginMethod",
  "forceLoginOrgUUID",
  "otelHeadersHelper",
];

/** The variables that the harness sets for each session; a plan does not replace them. */
function harnessVariables(): string[] {
  return Object.keys(screenEnv("", "fullscreen", ""));
}

/** The errors of a case that could end the isolation of its sessions. */
function isolationErrors(testCase: Case): string[] {
  const errors = harnessVariables()
    .filter((key) => key in testCase.env)
    .map((key) => `the plan sets ${key}, which the harness sets to keep the session isolated`);
  const settings = [
    testCase.settings,
    testCase.projectSettings ?? {},
    testCase.localSettings ?? {},
    ...testCase.steps.flatMap((s) => ("settings" in s ? [s.settings] : [])),
  ];
  for (const key of isolationSettings) {
    if (settings.some((s) => key in s)) {
      errors.push(`the plan sets the setting ${key}, which can end the isolation of the session`);
    }
  }
  for (const step of testCase.steps) {
    if ("run" in step && step.run[0] !== "git") {
      errors.push(`the step run takes git only, not ${step.run[0] ?? "nothing"}`);
    }
  }
  return errors;
}

/** A settings file of the project: `patch` over `base`, or none when the two are absent. */
function mergeOptional(base?: Settings, patch?: Settings): Settings | undefined {
  return base === undefined && patch === undefined
    ? undefined
    : mergeSettings(base ?? {}, patch ?? {});
}

/**
 * The cases of a plan. A plan with no `cases` is one case. A case merges its settings and its
 * variables over the plan's, and its steps replace the plan's. The two settings files of the
 * project merge in the same way, and `fontRecord` of a case replaces the plan's. It throws when
 * the plan has an empty list of cases, or when a case could end the isolation of its sessions.
 */
export function planCases(name: string, plan: Plan): Case[] {
  const base: Case = {
    name,
    renderers: plan.renderers,
    settings: plan.settings ?? {},
    env: plan.env ?? {},
    steps: plan.steps ?? [],
    focusKey: plan.focusKey ?? false,
    projectSettings: plan.projectSettings,
    localSettings: plan.localSettings,
    fontRecord: plan.fontRecord,
  };
  if (plan.cases?.length === 0) {
    throw new Error(`${name}: no case in the list of cases`);
  }
  const cases = plan.cases?.map((c) => ({
    name: `${name}-${c.name}`,
    renderers: base.renderers,
    settings: mergeSettings(base.settings, c.settings ?? {}),
    env: { ...base.env, ...c.env },
    steps: c.steps ?? base.steps,
    focusKey: base.focusKey,
    projectSettings: mergeOptional(base.projectSettings, c.projectSettings),
    localSettings: mergeOptional(base.localSettings, c.localSettings),
    fontRecord: c.fontRecord ?? base.fontRecord,
  })) ?? [base];
  for (const testCase of cases) {
    const errors = isolationErrors(testCase);
    if (errors.length > 0) {
      throw new Error(`${name}: ${errors.join("; ")}`);
    }
  }
  return cases;
}

/** The user settings file of a session, in its throwaway config folder. */
export function settingsFile(work: string): string {
  return path.join(work, "config", "settings.json");
}

/**
 * The record of the font build in the throwaway config folder of a session: the file that the
 * font check of the mod reads (SPEC-010 R1.7). `--plugin-dir` loads the Brain plugin as
 * `brain@inline`, and its plugin data folder is `plugins/data/brain-inline` of the config folder.
 */
export function fontRecordFile(work: string): string {
  return path.join(work, "config", "plugins", "data", "brain-inline", "statusline-font.json");
}

/**
 * Makes the throwaway home, config folder and project of a session. Returns the project. With
 * `focusKey` it binds the focus key of the statusline in that config folder, as the statusline
 * setup does for a person (SPEC-010 R11.8). It writes a record of the font build with no list of
 * codes, as the setup does when it installs the font, unless `files.fontRecord` is false. It
 * writes each settings file of the project that `files` has.
 */
export async function prepareWork(
  work: string,
  renderer: Renderer,
  settings: Settings = {},
  focusKey = false,
  files: SessionFiles = {},
): Promise<string> {
  const project = path.join(work, "project");
  const config = path.join(work, "config");
  await mkdir(project, { recursive: true });
  await mkdir(config, { recursive: true });
  const real = await realpath(project);
  await writeFile(
    settingsFile(work),
    `${JSON.stringify(mergeSettings(sessionSettings(renderer), settings))}\n`,
  );
  // A plan that sets a permission mode other than auto would get the dialog "Make auto mode your
  // default permission mode?" at the start, which takes the keys of the plan (2.1.334). The
  // config marks it as seen.
  const globalConfig = { ...JSON.parse(sessionConfig(real)), hasSeenAutoDefaultNudge: true };
  await writeFile(path.join(config, ".claude.json"), JSON.stringify(globalConfig));
  if (focusKey) {
    await bindFocusKey(keybindingsFile({ CLAUDE_CONFIG_DIR: config }));
  }
  if (files.fontRecord !== false) {
    const record = fontRecordFile(work);
    await mkdir(path.dirname(record), { recursive: true });
    await writeFile(record, "{}\n");
  }
  const projectFiles = [
    ["settings.json", files.projectSettings],
    ["settings.local.json", files.localSettings],
  ] as const;
  for (const [name, content] of projectFiles) {
    if (content !== undefined) {
      await mkdir(path.join(project, ".claude"), { recursive: true });
      await writeFile(path.join(project, ".claude", name), `${JSON.stringify(content)}\n`);
    }
  }
  return real;
}

/** Copies a test mod into the work folder, so the type files that Claude Code writes stay there. */
export async function copyMod(source: string, work: string): Promise<string> {
  const target = path.join(work, path.basename(source));
  await cp(source, target, { recursive: true });
  return target;
}

export async function makeWork(): Promise<string> {
  return await mkdtemp(path.join(tmpdir(), "brain-screen-"));
}

/** Starts a Claude Code session in a pseudo-terminal and gives the ways to read its screen. */
export async function startSession(options: SessionOptions) {
  const project = await prepareWork(
    options.work,
    options.renderer,
    options.settings,
    options.focusKey,
    options,
  );
  const env = { ...screenEnv(options.work, options.renderer, options.baseUrl), ...options.env };
  const term = new Terminal({
    cols: options.cols,
    rows: options.rows,
    allowProposedApi: true,
    scrollback: 2000,
  });
  const pending: Promise<boolean>[] = [];
  const argv = ["claude", ...options.plugins.flatMap((p) => ["--plugin-dir", p])];
  const proc = Bun.spawn(argv, {
    cwd: project,
    env,
    terminal: {
      cols: options.cols,
      rows: options.rows,
      data(_terminal, data) {
        const written = Promise.withResolvers<boolean>();
        term.write(data, () => written.resolve(true));
        pending.push(written.promise);
      },
    },
  });

  /** The text of each row, with no cells: cheap enough for a poll. */
  async function rowText(): Promise<string[]> {
    await Promise.all(pending.splice(0));
    const buffer = term.buffer.active;
    const text: string[] = [];
    for (let y = 0; y < options.rows; y += 1) {
      text.push(buffer.getLine(buffer.viewportY + y)?.translateToString(true) ?? "");
    }
    return text;
  }

  async function screen(): Promise<Screen> {
    await Promise.all(pending.splice(0));
    const buffer = term.buffer.active;
    const lines: string[] = [];
    const cells: Cell[][] = [];
    for (let y = 0; y < options.rows; y += 1) {
      const line = buffer.getLine(buffer.viewportY + y);
      lines.push(line?.translateToString(true) ?? "");
      const row: Cell[] = [];
      for (let x = 0; x < options.cols; x += 1) {
        const c = line?.getCell(x);
        if (c !== undefined && c.getWidth() > 0) {
          row.push({
            x,
            text: c.getChars(),
            fg: colorOf(c, "fg"),
            bg: colorOf(c, "bg"),
            dim: c.isDim() !== 0,
            width: c.getWidth(),
          });
        }
      }
      cells.push(row);
    }
    return { lines, cells };
  }

  /** Waits until a row holds `text`. Returns false at the timeout or when the session ends. */
  async function waitFor(text: string, timeoutMs: number): Promise<boolean> {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end && proc.exitCode === null && proc.signalCode === null) {
      const rows = await rowText();
      if (rows.some((line) => line.includes(text))) {
        return true;
      }
      if (rows.some((line) => line.includes("Select login method"))) {
        return false;
      }
      await Bun.sleep(250);
    }
    return false;
  }

  function keys(text: string): void {
    proc.terminal?.write(text);
  }

  /** Writes the mouse of a step into the session: one move or one wheel tick, or `ticks` of it. */
  async function mouse(step: MouseStep): Promise<void> {
    for (let tick = 0; tick < (step.ticks ?? 1); tick += 1) {
      keys(mouseSequence(step.mouse, step));
      await Bun.sleep(MOUSE_TICK_MS);
    }
  }

  /**
   * Reads the text of the screen each `everyMs` for `ms`, so a check sees each state between two
   * snaps, such as the reload of the mod after a change of an option.
   */
  async function watch(ms: number, everyMs = 40): Promise<string[][]> {
    const frames: string[][] = [];
    const end = Date.now() + ms;
    while (Date.now() < end && proc.exitCode === null && proc.signalCode === null) {
      frames.push(await rowText());
      await Bun.sleep(everyMs);
    }
    return frames;
  }

  /** Writes `patch` over the user settings file while the session runs, as a hand edit does. */
  async function changeSettings(patch: Settings): Promise<void> {
    const file = settingsFile(options.work);
    const old = (await Bun.file(file).json()) as Settings;
    await writeFile(file, `${JSON.stringify(mergeSettings(old, patch))}\n`);
  }

  /**
   * Runs a command in the project, with the variables of the session, for 10 s at most. Fails
   * when it fails. `planCases` permits git only.
   */
  function run(command: string[]): void {
    const done = Bun.spawnSync(command, {
      cwd: project,
      env,
      stdout: "pipe",
      stderr: "pipe",
      timeout: 10_000,
    });
    if (done.exitCode !== 0) {
      throw new Error(
        `${command.join(" ")} ended with ${done.exitCode}: ${done.stderr.toString()}`,
      );
    }
  }

  async function stop(): Promise<void> {
    await stopSession(proc);
    proc.terminal?.close();
  }

  return { screen, waitFor, keys, mouse, watch, changeSettings, run, stop };
}

/** The text of a screen with row numbers, the blank rows left out. */
export function printable(screen: Screen): string {
  return screen.lines
    .map((line, y) => `${String(y).padStart(2)}| ${line}`)
    .filter((line) => line.slice(4).trim() !== "")
    .join("\n");
}
