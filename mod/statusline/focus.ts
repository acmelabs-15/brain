// The keyboard focus of the statusline (SPEC-010 R15.1 to R15.3, DEC-186, DEC-187): the focus
// state, the command that starts and ends the focus, and the keys. The frozen prototype is the
// reference for each rule here (DEC-185; RES-303, "Pill focus" and "Keys, actions and hint words").
// `api.ts` holds the state of this copy of the mod and makes the mods API calls; a test gives its
// own state.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).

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
