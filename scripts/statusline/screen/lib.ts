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

export type SessionOptions = {
  /** The throwaway folder of the session: home, config folder, project and mod copies. */
  work: string;
  renderer: Renderer;
  cols: number;
  rows: number;
  /** Plugin folders for `--plugin-dir`, in order. */
  plugins: string[];
  baseUrl: string;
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

/** Makes the throwaway home, config folder and project of a session. Returns the project. */
export async function prepareWork(work: string, renderer: Renderer): Promise<string> {
  const project = path.join(work, "project");
  const config = path.join(work, "config");
  await mkdir(project, { recursive: true });
  await mkdir(config, { recursive: true });
  const real = await realpath(project);
  await writeFile(
    path.join(config, "settings.json"),
    `${JSON.stringify(sessionSettings(renderer))}\n`,
  );
  await writeFile(path.join(config, ".claude.json"), sessionConfig(real));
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
  const project = await prepareWork(options.work, options.renderer);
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
    env: screenEnv(options.work, options.renderer, options.baseUrl),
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

  async function stop(): Promise<void> {
    await stopSession(proc);
    proc.terminal?.close();
  }

  return { screen, waitFor, keys, stop };
}

/** The text of a screen with row numbers, the blank rows left out. */
export function printable(screen: Screen): string {
  return screen.lines
    .map((line, y) => `${String(y).padStart(2)}| ${line}`)
    .filter((line) => line.slice(4).trim() !== "")
    .join("\n");
}
