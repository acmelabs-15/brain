// The stand-in for the mods API calls of the draw at the `StatusLine` site, and of the session
// read, the gate read, the git read and the account read that give the draw its state values
// (SPEC-010 Testing Strategy, seam 2).
// `draw.test.ts` and `account-pills.test.ts` use this one stand-in, so a new call of `DrawCalls`
// needs one edit. This file is a helper, not a test file.
import path from "node:path";

import { standInHost } from "../../../scripts/statusline/golden/state-stand-in";
import type { StandInHost } from "../../../scripts/statusline/golden/state-stand-in";
import { readAccount } from "../account-facts";
import type { AccountReadCalls } from "../account-facts";
import type { AccountFileData } from "../account-file";
import {
  accountAtom,
  directoryCutAtom,
  focusAtom,
  hostAtom,
  repoAtom,
  sessionAtom,
} from "../atoms";
import type { StateAtom, StateKey, StateRead, StateValues } from "../atoms";
import { drawAtSite, newDrawState } from "../draw";
import type { DrawCalls, DrawState, SiteProps } from "../draw";
import type { MoveTimerCalls } from "../focus-hooks";
import { readGit } from "../git";
import type { GitReadCalls, GitWorkingCopy, RepoGetCalls } from "../git";
import { parseNameList } from "../icons";
import type { RateLimit } from "../pills-right";
import { readScope } from "../scope";
import type { ScopeStartCalls } from "../scope";
import { readGates, readSession } from "../session-read";
import type { GateReadCalls, SessionReadCalls } from "../session-read";
import { readAccountData } from "../store";
import type { StoredCalls } from "../store";
import type { TreeElements } from "../tree";

export const namesText = await Bun.file(
  path.join(import.meta.dir, "../data/nerd-font-names.txt"),
).text();
export const names = parseNameList(namesText);

/** An element of the tree, as the stand-in for `Box` and `Text` builds it. */
export type Node = { readonly type: string; readonly props: Record<string, unknown> };

export const elements: TreeElements<Node> = {
  Box: (props) => ({ type: "Box", props }),
  Text: (props) => ({ type: "Text", props }),
};

/** What `next(e)` gives in the tests: the engine's own draw of the site. */
export const ENGINE: Node = { type: "engine", props: {} };

// 2026-12-01 12:00 UTC.
export const NOW = Date.UTC(2026, 11, 1, 12, 0, 0);
export const RESET_5H = new Date(NOW + 150 * 60_000).toISOString();
export const RESET_7D = new Date(NOW + 3 * 86_400_000).toISOString();
export const ROOT = "/Users/peter/Dev/brain";
export const ON = { statusline: "on" } as const;
export const PROPS: SiteProps = { text: null, isManaged: false, maxRows: 5, columns: 196 };
export const CONTEXT = { tokens: 286_000, window: 1_000_000, percent: 29 };

/** The working tree of the typical session, as `$.vcs.detect` gives it. */
export const working: GitWorkingCopy = {
  vcs: "git",
  root: ROOT,
  mainRoot: ROOT,
  revision: "0123456789abcdef0123456789abcdef01234567",
  branch: "feat/statusline-mod",
  defaultBranch: "main",
  remote: "git@github.com:example/brain.git",
};

/** The facts of a session that a test changes. */
export type SessionFacts = {
  /** `$.session.authorize()` gives a handle of the kind `bearer`. */
  readonly hasLogin: boolean;
  /** `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set. */
  readonly tokenVariableSet: boolean;
  /** Fast mode is on: the `fast` row of `$.config.list()`. */
  readonly fast: boolean;
  /** `rateLimits` of `$.session.usage()`; empty in fast mode. */
  readonly rateLimits: readonly RateLimit[];
  /** The text of `.claude.json`. */
  readonly config: string;
  /**
   * The shared account data, as the account read gets it. With no fact, the account read gets the
   * store value `statuslineAccount` of the host (R16.6).
   */
  readonly data?: AccountFileData;
  /**
   * The `$.state` value that the key `t` of the directory pill sets (R15.6); absent before the
   * first `t`: the option decides the fixed cut of the directory name. With no fact, a draw reads
   * the state value of the host.
   */
  readonly sessionDirectoryCut?: "on" | "off";
  /**
   * The variable `BRAIN_STATUSLINE_TEST_DIALOG` of the session; absent with no variable: the test
   * dialog of the multi select is off (agent's choice 44).
   */
  readonly testDialogVariable?: string;
  /** The variable `CLAUDE_CODE_EFFORT_LEVEL` of the session; absent with no variable (R2.3). */
  readonly effortVariable?: string;
  /**
   * The setting `prefersReducedMotion` of Claude Code; absent while the person did not set it
   * (SPEC-010 R15.5, agent's choice 126).
   */
  readonly reducedMotion?: boolean;
  /**
   * The value of the key `pluginConfigs` in the user settings, in the project settings and in the
   * local settings; absent with no such key (SPEC-010 R9.5). The `options` of `register` hold the
   * values of the user settings too: a test gives them to the draw.
   */
  readonly pluginConfigs?: {
    readonly user?: unknown;
    readonly project?: unknown;
    readonly local?: unknown;
  };
  /**
   * The text of the record of the font build, `statusline-font.json`; `null` with no record: the
   * statusline font is not set up (SPEC-010 R1.7). With no fact, the session has a record with no
   * list of codes, as each session of the screen test (agent's choice 202).
   */
  readonly fontRecord?: string | null;
};

/** The typical session: a person with no login and no account data, not in fast mode. */
export const typicalFacts: SessionFacts = {
  hasLogin: false,
  tokenVariableSet: false,
  fast: false,
  rateLimits: [
    { kind: "five_hour", percentUsed: 42, resetsAt: RESET_5H },
    { kind: "seven_day", percentUsed: 63, resetsAt: RESET_7D },
  ],
  config: "{}",
};

/**
 * The names that the stand-in logs for the four calls of the account read. A draw makes none of
 * them: it reads the account value (SPEC-010 R16.1).
 */
export const ACCOUNT_CALLS: readonly string[] = [
  "env.get token variables",
  "session.authorize",
  "fs.read .claude.json",
  "store.get statuslineAccount",
];

/**
 * The names that the stand-in logs for the calls of the session read and of the gate read. A draw
 * makes none of them: it reads the two state values (SPEC-010 R16.1).
 */
export const VALUE_CALLS: readonly string[] = [
  "session.cwd",
  "session.model",
  "session.usage",
  "session.usage summary",
  "config.list",
  "settings.read modelSettings",
  "env.get CLAUDE_CODE_EFFORT_LEVEL",
  "settings.read statusLine",
  "session.info",
  "session.info platform",
  "session.version",
  "env.get BRAIN_STATUSLINE_TEST_DIALOG",
];

/**
 * The names that the stand-in logs for the calls of the scope read (SPEC-010 R9.5, R1.7): the
 * three reads of `pluginConfigs`, and the record of the font build while the switch is on. One
 * copy of the mod makes them one time.
 */
export const SCOPE_CALLS: readonly string[] = [
  "settings.read pluginConfigs",
  "settings.read pluginConfigs project",
  "settings.read pluginConfigs local",
  "fs.read font record",
];

/**
 * The names that the stand-in logs for the calls that a draw can make (SPEC-010 R16.1, R16.13):
 * one read for each of its state values, and `$.clock.now()`. Three more are part of a draw:
 * - the scope read, when the draw comes before `session.start` (R9.5);
 * - the name list, read one time for each copy of the mod (R16.3);
 * - `$.ui.resolve`, which gives the elements. `api.ts` makes that call, and the stand-in has
 *   none for it.
 */
export const DRAW_CALLS: readonly string[] = [
  "state.get statuslineSession",
  "state.get statuslineHost",
  "state.get statuslineRepo",
  "state.get statuslineAccount",
  "state.get statuslineFocus",
  "state.get statuslineSessionDirectoryCut",
  "clock.now",
  ...SCOPE_CALLS,
  "fs.read names",
  "ui.resolve",
];

/**
 * Each mods API call of the stand-in: of a draw, of the session read, of the gate read, of the
 * git read with the pull request read, and of the account read.
 */
export type StandInCalls = DrawCalls &
  ScopeStartCalls &
  SessionReadCalls &
  GateReadCalls &
  GitReadCalls &
  RepoGetCalls &
  AccountReadCalls &
  MoveTimerCalls;

/**
 * The stand-in: each call of `StandInCalls`, which has the calls of the writer, the name of each
 * call that ran in `asked`, the clock time in `time`, and the facts of the session in `facts`.
 * Each call of the stand-in but `after` logs its name, so a test can tell each call that a draw
 * made. A test can change `time` and `facts` between two draws. `host` has the state values and
 * the store, with the rules of Claude Code (SPEC-010 R16.13): a draw reads its state values
 * there, and the calls of the writer write there.
 */
export type StandIn = StandInCalls & {
  readonly asked: string[];
  time: number;
  facts: SessionFacts;
  readonly host: StandInHost<unknown>;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * The merge of Claude Code for one key of two settings files (RES-317, P1): two objects merge key
 * by key, and each other value of the higher file takes the place of the lower one.
 */
function mergeOver(lower: unknown, higher: unknown): unknown {
  if (higher === undefined) {
    return lower;
  }
  if (!isPlainObject(lower) || !isPlainObject(higher)) {
    return higher;
  }
  const merged: Record<string, unknown> = { ...lower };
  for (const [key, value] of Object.entries(higher)) {
    merged[key] = mergeOver(merged[key], value);
  }
  return merged;
}

/**
 * A stand-in for each mods API call of the draw and of the three reads, with the answers of a
 * typical session in a git repo. `change` replaces a call; a call that `change` gives logs only
 * what it logs itself. `host` is the session of Claude Code; with none, the stand-in has a new
 * one.
 */
export function standIn(
  change: Partial<StandInCalls> = {},
  facts: SessionFacts = typicalFacts,
  host: StandInHost<unknown> = standInHost(),
): StandIn {
  const asked: string[] = [];
  function answer<T>(name: string, value: () => T): () => Promise<T> {
    return () => {
      asked.push(name);
      return Promise.resolve(value());
    };
  }
  /** `$.state.get` of one state value, in the state values of the host. */
  function getState<Key extends StateKey>(atom: StateAtom<Key>): () => Promise<StateRead<Key>> {
    return () => {
      asked.push(`state.get ${atom.ref.key}`);
      return host.state.get<StateValues[Key]>(atom.ref);
    };
  }
  /** `$.store.get` and `$.store.set` of one store value, in the store of the host. */
  function storeValue(key: string): StoredCalls<unknown> {
    return {
      get: () => {
        asked.push(`store.get ${key}`);
        return host.store.get(key);
      },
      set: (value, options) => {
        asked.push(`store.set ${key}`);
        return host.store.set(key, value, options);
      },
    };
  }
  /** `$.state.set` of one state value, in the state values of the host. */
  function setState<Key extends StateKey>(
    atom: StateAtom<Key>,
  ): (
    value: StateValues[Key],
    options?: { readonly ifVersion: number },
  ) => Promise<{ readonly isSet: boolean }> {
    return (value, options) => {
      asked.push(`state.set ${atom.ref.key}`);
      return host.state.set(atom.ref, value, options);
    };
  }
  const calls: StandIn = {
    asked,
    time: NOW,
    facts,
    host,
    setState: {
      statuslineSession: setState(sessionAtom),
      statuslineRepo: setState(repoAtom),
      statuslineAccount: setState(accountAtom),
      statuslineHost: setState(hostAtom),
      statuslineFocus: setState(focusAtom),
      statuslineSessionDirectoryCut: setState(directoryCutAtom),
    },
    // Not in `asked`: a draw starts its write after the draw with it (R16.4), and the tests of
    // the writer count the writes.
    after: (fn) => host.after(0, fn),
    // The timer of a move, `$.clock.every(30, fn)` (SPEC-010 R16.11): it runs tick by tick, at
    // `host.tick()`.
    everyMoveTick: (fn) => {
      asked.push("clock.every 30");
      return host.every(30, fn);
    },
    getState: {
      statuslineSession: getState(sessionAtom),
      statuslineHost: getState(hostAtom),
      statuslineRepo: getState(repoAtom),
      statuslineAccount: getState(accountAtom),
    },
    readFocus: getState(focusAtom),
    store: {
      statuslinePullRequests: storeValue("statuslinePullRequests"),
      statuslineAccount: storeValue("statuslineAccount"),
    },
    // The setting `statusLine` of the managed settings: no value with no managed command.
    statusLineSetting: answer("settings.read statusLine", () => null),
    reducedMotionSetting: answer(
      "settings.read prefersReducedMotion",
      () => calls.facts.reducedMotion,
    ),
    isScreenReader: answer("session.info", () => false),
    // The focus reference ran on macOS. A test of the Linux items gives its own answer.
    platform: answer("session.info platform", () => "macos"),
    testDialogVariable: answer(
      "env.get BRAIN_STATUSLINE_TEST_DIALOG",
      () => calls.facts.testDialogVariable,
    ),
    version: answer("session.version", () => "2.1.335"),
    cwd: answer("session.cwd", () => ROOT),
    model: answer("session.model", () => "claude-fable-5-2"),
    usage: answer("session.usage", () => ({
      context: CONTEXT,
      rateLimits: calls.facts.rateLimits,
    })),
    modelLabel: answer("session.usage summary", () => "Fable 5.2"),
    fastMode: answer("config.list", () => calls.facts.fast),
    // The fact of a test, else the state value of the host, which the writer writes.
    sessionDirectoryCut: async () => {
      const { value } = await getState(directoryCutAtom)();
      return calls.facts.sessionDirectoryCut ?? value;
    },
    // Not `medium`, so that a test can tell the saved effort level from the last step (DEC-187).
    savedSettings: answer("settings.read modelSettings", () => ({
      "claude-fable-5-2": { effortLevel: "max" },
    })),
    effortVariable: answer("env.get CLAUDE_CODE_EFFORT_LEVEL", () => calls.facts.effortVariable),
    nameListText: answer("fs.read names", () => namesText),
    // `$.settings.read({ key: "pluginConfigs" })`: the merge of Claude Code, and one source.
    pluginConfigs: {
      merged: answer("settings.read pluginConfigs", () => {
        const { user, project, local } = calls.facts.pluginConfigs ?? {};
        return mergeOver(mergeOver(user, project), local);
      }),
      project: answer(
        "settings.read pluginConfigs project",
        () => calls.facts.pluginConfigs?.project,
      ),
      local: answer("settings.read pluginConfigs local", () => calls.facts.pluginConfigs?.local),
    },
    // A record with no list of codes: each code counts as present (R5.4).
    fontRecordText: answer("fs.read font record", () =>
      calls.facts.fontRecord === null ? undefined : (calls.facts.fontRecord ?? "{}"),
    ),
    detect: (directory) => {
      asked.push(`vcs.detect ${directory}`);
      return Promise.resolve(working);
    },
    kind: (file) => {
      asked.push(`fs.stat ${file}`);
      return Promise.resolve(file === `${ROOT}/.git` ? "dir" : undefined);
    },
    exists: (file) => {
      asked.push(`fs.exists ${file}`);
      return Promise.resolve(false);
    },
    read: (file) => {
      asked.push(`fs.read ${file}`);
      return Promise.reject(new Error(`no file ${file}`));
    },
    // No git process in the stand-in: the pull request read fails and shows no number (R7.4).
    run: () => {
      asked.push("process.run");
      return Promise.reject(new Error("no git in the stand-in"));
    },
    tokenVariableSet: answer("env.get token variables", () => calls.facts.tokenVariableSet),
    hasLogin: answer("session.authorize", () => calls.facts.hasLogin),
    configText: answer("fs.read .claude.json", () => calls.facts.config),
    // The fact of a test, else the store value of the host, which a round of the account data
    // writes. The store read logs its own name.
    accountData: () => {
      if (calls.facts.data === undefined) {
        return readAccountData(calls);
      }
      asked.push("store.get statuslineAccount");
      return Promise.resolve(calls.facts.data);
    },
    // No round of the account data in the stand-in: a test of the round gives its own.
    round: () => {
      asked.push("account round");
      return Promise.resolve();
    },
    now: answer("clock.now", () => calls.time),
    log: (text) => {
      asked.push(`log ${text}`);
    },
    // `$.ui.log(text)`: a line for the person, in the transcript.
    notice: (text) => {
      asked.push(`notice ${text}`);
    },
    ...change,
  };
  return calls;
}

/**
 * The session read, the gate read, the git read and the account read, as `session.start` and the
 * timer start them beside the draws: each one writes its state value at a change (SPEC-010
 * R16.3).
 */
export async function readValues(
  calls: StandInCalls,
  state: DrawState,
  options: Record<string, unknown> = ON,
): Promise<void> {
  await Promise.all([
    readSession(state, calls, options),
    readGates(state, calls, options),
    readGit(state, calls, options),
  ]);
  // The account value has the weekly limit of the model that the session value names.
  await readAccount(state, calls, options);
}

/** One draw at the site with the stand-in for the elements; `next(e)` gives `ENGINE`. */
export function draw(
  calls: DrawCalls,
  options: Record<string, unknown> = ON,
  props: SiteProps = PROPS,
  state: DrawState = newDrawState(),
): Promise<Node> {
  return drawAtSite({
    state,
    calls,
    options,
    props,
    elements,
    pass: () => Promise.resolve(ENGINE),
  });
}

/**
 * The scope read and the three reads, then one draw at the site: what a session does at its start
 * and at a tick of its timer. `options` are the `options` of `register`; the reads get the
 * options at the scope, as `api.ts` gives them (SPEC-010 R9.5). The draw then has the values of
 * the session as the stand-in answers now.
 */
export async function readAndDraw(
  calls: StandInCalls,
  options: Record<string, unknown> = ON,
  props: SiteProps = PROPS,
  state: DrawState = newDrawState(),
): Promise<Node> {
  const scope = await readScope(state, calls, options);
  await readValues(calls, state, scope.options);
  return draw(calls, options, props, state);
}

/** The text of a tree: each `Text` in the order of the screen. */
export function textOf(node: Node): string {
  const { children } = node.props;
  if (typeof children === "string") {
    return children;
  }
  return Array.isArray(children) ? children.map((child: Node) => textOf(child)).join("") : "";
}
