// The stand-in for Claude Code as the host of the mod: the state values, the store, the draws of
// a site and the timers, with the rules of Claude Code that SPEC-010 R16 rests on (R16.13; RES-307,
// "State values, atoms and the store"; RES-308, "State values and the store after DEC-195"). The
// stand-in of the draw and the stand-in of the focus reference each have one, so a test of a hook,
// of a draw and of the replay runs on the same rules.
import { AsyncLocalStorage } from "node:async_hooks";

/** The address of a state value, as `$.state.get` and `$.state.set` take it. */
export type StateAddress = { readonly plugin: string; readonly key: string };

/** A value and the version that it stands at: absent at version 0 while it is not written. */
export type VersionedRead<Value = unknown> = {
  readonly value: Value | undefined;
  readonly version: number;
};

/** The answer of a write: `isSet` is false when `ifVersion` missed, and nothing changed then. */
export type WriteResult = { readonly isSet: boolean; readonly version: number };

/** `$.state` of the stand-in. */
export type StandInState = {
  readonly get: <Value = unknown>(ref: StateAddress) => Promise<VersionedRead<Value>>;
  /** The stand-in has no resume of a conversation, so `lasts` changes nothing here. */
  readonly set: (
    ref: StateAddress,
    value: unknown,
    options?: { readonly ifVersion?: number; readonly lasts?: "transcript" },
  ) => Promise<WriteResult>;
};

/**
 * `$.store` of the stand-in, in its form with versions: `get` is
 * `$.store.get(key, { isVersioned: true })`, and `set` answers as a write with `ifVersion` does.
 */
export type StandInStore = {
  readonly get: <Value = unknown>(key: string) => Promise<VersionedRead<Value>>;
  readonly set: (
    key: string,
    value: unknown,
    options?: { readonly ifVersion: number },
  ) => Promise<WriteResult>;
};

/** One site of the mod, with its render hook. */
export type StandInSite<Tree> = {
  /** Claude Code draws the site: one run of the render hook. */
  readonly draw: () => Promise<Tree>;
  /** The tree of each draw, oldest first. */
  readonly trees: readonly Tree[];
};

/**
 * The stand-in for Claude Code as the host of the mod. `Memory` is what one copy of the mod keeps
 * in its module variables.
 */
export type StandInHost<Memory = undefined> = {
  /** The memory of the copy of the mod that runs now. */
  readonly memory: Memory;
  /** A reload of the mod: each state value stays at its version, and the mod gets a new memory. */
  readonly reload: () => void;
  /** `/clear`: each state value is removed, with `lasts` or with none (RES-307, run s1). */
  readonly clear: () => void;
  /**
   * The store of the plugin: one for all sessions of a config folder (RES-307, run s1). It stays
   * through a reload, `/clear` and a session end. A new host on this store is a new session.
   */
  readonly store: StandInStore;
  /**
   * `$.state`. A `get` that a draw makes notes its value for the site of that draw. A `set` is
   * refused while a draw runs. A `set` that lands asks for a new draw of each site whose last
   * draw read the value, also for an equal value; `settle` runs that draw.
   */
  readonly state: StandInState;
  /** A site of the mod: `render` is its render hook, with the calls of this stand-in. */
  readonly site: <Tree>(render: () => Promise<Tree>) => StandInSite<Tree>;
  /**
   * `$.clock.after(ms, fn)`, with no `cancel`. The stand-in has no clock time: a timer waits until
   * `runTimers` or `settle`, for each `ms`.
   */
  readonly after: (ms: number, fn: () => void) => void;
  /**
   * Runs each timer that waits, one time; a timer that starts in that time waits for the next
   * call. Then each call chain of the mod runs on to its next timer. A draw can still run.
   */
  readonly runTimers: () => Promise<void>;
  /**
   * `$.clock.every(ms, fn)`. The stand-in has no clock time: such a timer runs only tick by tick,
   * at `tick`, for each `ms`, until its `cancel()`. A reload of the mod stops each one.
   */
  readonly every: (ms: number, fn: () => void) => { readonly cancel: () => void };
  /**
   * One tick of each timer of `every` that runs now. Then each call chain of the mod runs on. It
   * gives false when no such timer runs, so a test can run a timer to its `cancel()`.
   */
  readonly tick: () => Promise<boolean>;
  /**
   * Runs the timers and each draw that a write asked for, until no timer waits and no write asks
   * for a draw. It fails after 20 rounds: a loop of draw, write and draw (R16.4).
   */
  readonly settle: () => Promise<void>;
};

/** The error text of Claude Code for a `$.state.set` while a render hook draws (RES-307, run s1). */
const REFUSED =
  "state.set: denied: it was made while ui.render is being dispatched, and drawing is pure (a render hook reads state and returns a tree; write from a handler such as onPress, or from another event) (host check)";

/** The most rounds of `settle`: a draw that always causes a new draw fails a test, with no hang. */
const MOST_ROUNDS = 20;

/** One turn of the event loop: each promise chain that waits for no timer runs to its end. */
const turn = (): Promise<void> => Bun.sleep(0);

/**
 * Values by name, each with a version that goes up by one at each write. A value is kept as JSON
 * text, as Claude Code keeps it: an `undefined` field is dropped, and a read gives a new copy.
 */
function versionedValues() {
  const values = new Map<string, { json: string; version: number }>();
  return {
    read<Value>(name: string): VersionedRead<Value> {
      const held = values.get(name);
      return held === undefined
        ? { value: undefined, version: 0 }
        : { value: JSON.parse(held.json) as Value, version: held.version };
    },
    write(name: string, value: unknown, ifVersion?: number): WriteResult {
      const version = values.get(name)?.version ?? 0;
      if (ifVersion !== undefined && ifVersion !== version) {
        return { isSet: false, version };
      }
      values.set(name, { json: JSON.stringify(value), version: version + 1 });
      return { isSet: true, version: version + 1 };
    },
    clear(): void {
      values.clear();
    },
  };
}

const nameOf = (ref: StateAddress): string => `${ref.plugin}.${ref.key}`;

/** What the host keeps of a site: the values that its last draw read, and a draw that is due. */
type Site = { reads: Set<string>; isDue: boolean };

/** A store with no key. */
export function standInStore(): StandInStore {
  const values = versionedValues();
  return {
    get: (key) => Promise.resolve(values.read(key)),
    set: (key, value, options) => Promise.resolve(values.write(key, value, options?.ifVersion)),
  };
}

/**
 * A stand-in host with no state value: a new session. `memory` makes the memory of one copy of the
 * mod; with none, the memory is `undefined`. `store` is the store of an earlier session; with
 * none, the store is new.
 */
export function standInHost<Memory = undefined>(
  init: { readonly memory?: () => Memory; readonly store?: StandInStore } = {},
): StandInHost<Memory> {
  const newMemory = init.memory ?? (() => undefined as Memory);
  let memory = newMemory();
  const stateValues = versionedValues();
  /** Each site with its draw. */
  const sites = new Map<Site, () => Promise<unknown>>();
  // The values that the draw of this call chain read; no store outside a draw.
  const readsOfDraw = new AsyncLocalStorage<Set<string>>();
  let drawsRunning = 0;
  /** The timers that wait, oldest first. */
  let timers: (() => void)[] = [];
  /** The timers of `every` that run, oldest first. */
  const tickers = new Set<() => void>();

  async function runTimers(): Promise<void> {
    const due = timers;
    timers = [];
    for (const fn of due) {
      fn();
    }
    await turn();
  }

  return {
    get memory() {
      return memory;
    },
    reload() {
      memory = newMemory();
      tickers.clear();
    },
    clear: stateValues.clear,
    store: init.store ?? standInStore(),
    state: {
      get: (ref) => {
        readsOfDraw.getStore()?.add(nameOf(ref));
        return Promise.resolve(stateValues.read(nameOf(ref)));
      },
      set: (ref, value, options) => {
        if (drawsRunning > 0) {
          return Promise.reject(new Error(REFUSED));
        }
        const result = stateValues.write(nameOf(ref), value, options?.ifVersion);
        if (result.isSet) {
          for (const site of sites.keys()) {
            site.isDue ||= site.reads.has(nameOf(ref));
          }
        }
        return Promise.resolve(result);
      },
    },
    site<Tree>(render: () => Promise<Tree>): StandInSite<Tree> {
      const trees: Tree[] = [];
      const site: Site = { reads: new Set(), isDue: false };
      async function draw(): Promise<Tree> {
        site.isDue = false;
        site.reads = new Set();
        drawsRunning += 1;
        try {
          const tree = await readsOfDraw.run(site.reads, render);
          trees.push(tree);
          return tree;
        } finally {
          drawsRunning -= 1;
        }
      }
      sites.set(site, draw);
      return { draw, trees };
    },
    after(_ms, fn) {
      timers.push(fn);
    },
    runTimers,
    every(_ms, fn) {
      // A timer with the same function is still one more timer.
      const ticker = (): void => fn();
      tickers.add(ticker);
      return {
        cancel: () => {
          tickers.delete(ticker);
        },
      };
    },
    async tick() {
      const running = [...tickers];
      for (const ticker of running) {
        ticker();
      }
      await turn();
      return running.length > 0;
    },
    async settle() {
      for (let round = 0; round < MOST_ROUNDS; round += 1) {
        await runTimers();
        const due = [...sites].filter(([site]) => site.isDue);
        if (due.length === 0 && timers.length === 0) {
          return;
        }
        for (const [, draw] of due) {
          await draw();
        }
      }
      throw new Error("the stand-in did not settle: each round caused a new timer or a new draw");
    },
  };
}
