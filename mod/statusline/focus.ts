// The keyboard focus of the statusline (SPEC-010 R15.1 to R15.3, DEC-186, DEC-187): the focus
// state, the command that starts and ends the focus, the keys and the dim pills. The frozen
// prototype is the reference for each rule here (DEC-185; RES-303, "Pill focus" and "Keys, actions
// and hint words").
// `api.ts` holds the state of this copy of the mod and makes the mods API calls; a test gives its
// own state.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Cell } from "./layout";
import type { Color } from "./pill";

/**
 * The command that starts and ends the focus (R15.1, agent's choice 29). A mod cannot declare a
 * key binding, so the setup binds Ctrl+X S to `command:statusline-focus` (R11.8, RES-301).
 */
export const focusCommand = "statusline-focus";

/** The focus stops in their order (R15.2): the directory pill, then the model pill. */
export const focusStops = ["directory", "model"] as const;

/** A pill that can have the focus. */
export type FocusStop = (typeof focusStops)[number];

/** The focus of one copy of the mod. A reload of the mod ends the focus. */
export type FocusState = {
  /** The last draw of the site drew the rows of the mod: each gate of R1.2 held. */
  draws: boolean;
  /** The focus stops that the last draw showed, in their order. */
  shown: readonly FocusStop[];
  /** The focus stop that has the focus. Absent while the focus is off. */
  stop?: FocusStop;
};

export function newFocusState(): FocusState {
  return { draws: false, shown: [] };
}

/**
 * The command `statusline-focus` (R15.1): it starts the focus on the directory pill, and a second
 * run ends the focus. While the mod does not draw it does nothing (agent's choice 41). It gives
 * true when the focus changed, so that the site draws again.
 */
export function toggleFocus(state: FocusState): boolean {
  if (state.stop !== undefined) {
    state.stop = undefined;
    return true;
  }
  if (!state.draws) {
    return false;
  }
  state.stop = "directory";
  return true;
}

/** What the mod does with a key at the prompt (R15.3). */
export type KeyResult = {
  /** The mod takes the key: it does not go on to the prompt. */
  readonly taken: boolean;
  /** The focus changed, so the site draws again. */
  readonly changed: boolean;
};

/**
 * The focus stop beside `stop` in the stops that the last draw showed: Right gives the next one
 * and Left the one before, and each goes round. While a draw showed no focus stop, both count.
 */
function stopBeside(state: FocusState, stop: FocusStop, step: 1 | -1): FocusStop {
  const stops = state.shown.length > 0 ? state.shown : focusStops;
  const at = stops.indexOf(stop) + step;
  return stops[(at + stops.length) % stops.length] ?? stop;
}

/**
 * The keys that the mod takes and that leave the focus where it is: Enter, and the hint keys of
 * the focused pill (RES-303, "Keys, actions and hint words"). The mod takes a hint key also while
 * its hint does not show, as the prototype does.
 */
const keptKeys: Readonly<Record<FocusStop, readonly string[]>> = {
  directory: ["return", "c", "t"],
  model: ["return", "f"],
};

/**
 * A key at the prompt, as `ui.key` names it (R15.3). While the focus is on, Left and Right move
 * the focus between the focus stops (R15.2), and Esc ends the focus. The mod also takes Enter and
 * the hint keys of the focused pill, so the prompt does not get them. Each other key ends the
 * focus and goes on to the prompt. The prototype reads a key in lower case and does not read the
 * modifier keys, so this function gets none.
 */
export function focusKey(state: FocusState, key: string): KeyResult {
  const { stop } = state;
  if (stop === undefined) {
    return { taken: false, changed: false };
  }
  const name = key.toLowerCase();
  if (name === "left" || name === "right") {
    state.stop = stopBeside(state, stop, name === "right" ? 1 : -1);
    return { taken: true, changed: true };
  }
  if (keptKeys[stop].includes(name)) {
    return { taken: true, changed: false };
  }
  state.stop = undefined;
  return { taken: name === "escape", changed: true };
}

// A dim pill: each of its colors moves 60 % of the way to the background of the terminal
// (RES-303, "Pill focus"; the prototype's `DIM_TOWARD_BG` and `TERMINAL_BG`).
const BACKGROUND: Color = "#23252a";
const DIM_SHARE = 0.6;

/** A color moved toward the background, each of its three channels rounded as the prototype does. */
function dimColor(color: Color): Color {
  const channels = [1, 3, 5].map((at) => {
    const from = Number.parseInt(color.slice(at, at + 2), 16);
    const to = Number.parseInt(BACKGROUND.slice(at, at + 2), 16);
    return Math.round(from + (to - from) * DIM_SHARE)
      .toString(16)
      .padStart(2, "0");
  });
  return `#${channels.join("")}`;
}

/** A cell with dim colors. A cell with no color, such as a cell of a gap, does not change. */
function dimCell(cell: Cell): Cell {
  return {
    ...cell,
    ...(cell.fg === undefined ? {} : { fg: dimColor(cell.fg) }),
    ...(cell.bg === undefined ? {} : { bg: dimColor(cell.bg) }),
  };
}

/**
 * A draw of the site that does not draw the rows of the mod: a gate of R1.2 fails. The focus
 * ends, so the mod takes no key while no pill shows the focus.
 */
export function noteNoDraw(state: FocusState): void {
  state.draws = false;
  state.shown = [];
  state.stop = undefined;
}

/** A draw of the site with the rows of the mod: the focus stops that the rows show. */
export function noteDraw(state: FocusState, rows: readonly (readonly Cell[])[]): void {
  state.draws = true;
  state.shown = focusStops.filter((stop) =>
    rows.some((row) => row.some((cell) => cell.pill === stop)),
  );
}

/**
 * The rows of a draw with the focus (R15.2), after `noteDraw`: the focused pill keeps its colors,
 * and each other cell with a color is dim. No outline marks the focus. While the focus is off, the
 * rows stay as they are. When the rows do not show the focused pill, the first focus stop that
 * shows is drawn as the focused one; when they show no focus stop, no pill is dim (the
 * prototype's `drawFocus` and `focusRows`).
 */
export function focusRows(state: Readonly<FocusState>, rows: Cell[][]): Cell[][] {
  const focus =
    state.stop !== undefined && state.shown.includes(state.stop) ? state.stop : state.shown[0];
  if (state.stop === undefined || focus === undefined) {
    return rows;
  }
  return rows.map((row) => row.map((cell) => (cell.pill === focus ? cell : dimCell(cell))));
}
