// The only file of the statusline feature that calls the mods API (SPEC-010 "Code Style"). It
// turns the answers of the API into plain inputs for the plain functions. Each call here catches
// its own error, because one error stops the full mod (DEC-164).
// Mod code: no `node:`, no `Bun`, no `setTimeout`, static imports with no extension (RES-295).
import type {
  ClassicResultOf,
  ConfigDescribeInput,
  ConfigSetInput,
  ConfigSetResult,
  EngineInterface,
  PaneCloseInput,
  RenderElement,
  RenderInput,
  SessionCompactInput,
  SessionCompactResult,
  SessionLoadInput,
  SessionLoadResult,
  SessionMeasureInput,
  SessionState,
  UiKeyInput,
  UiScrollInput,
} from "claude-code";

import { askAccountData, configFilePath, isLogin, isVariableSet } from "./account";
import type { AccountCalls, AccountEnvironment } from "./account";
import { readAccount } from "./account-facts";
import type { AccountGetCalls, AccountReadCalls } from "./account-facts";
import type { ActionCalls } from "./actions";
import { writeState } from "./atoms";
import type {
  WriterCalls,
  accountAtom,
  directoryCutAtom,
  focusAtom,
  hostAtom,
  repoAtom,
  sessionAtom,
} from "./atoms";
import { describeStatuslineRow } from "./config-rows";
import { DIALOG_PANE, PANE_MAX_ROWS } from "./dialogs";
import { drawAtSite, newDrawState } from "./draw";
import type { DrawCalls } from "./draw";
import type { focusCommand } from "./focus";
import {
  drawBand,
  drawPane,
  paneClosed,
  runFocusCommand,
  scrollBand,
  startFocus,
  takeKey,
} from "./focus-hooks";
import type { FocusCalls, KeyCalls } from "./focus-hooks";
import { atFileChanged, readGit, sessionWatchPaths } from "./git";
import type { GitReadCalls, RepoGetCalls } from "./git";
import { readRepoPullRequest } from "./pull-request";
import { optionsNow, scopeNow, startScope } from "./scope";
import type { ScopeCalls } from "./scope";
import { checkSessionEnd, isSessionEndMessageOn, noteCompaction } from "./session-end";
import type { ContextReading, SessionEndCalls } from "./session-end";
import {
  afterConfigSet,
  afterSessionCompact,
  afterSessionLoad,
  atSessionMeasure,
  atSessionState,
  atTurnStep,
  atWelcomeDraw,
} from "./session-events";
import type { TurnStep, WelcomeProps } from "./session-events";
import { readGates, readSession, startValues } from "./session-read";
import type { CutReadCalls, GateCalls, StateGetCalls, ValueCalls } from "./session-read";
import { checkClock, statuslineStarter } from "./start";
import type { ClockCalls } from "./start";
import { readAccountData } from "./store";
import type { StoreCalls } from "./store";
import type { TreeElements } from "./tree";
import { isStatuslineOn } from "./values";
import type { OptionValues } from "./values";

/** The Claude Code version, as `$.session.version()` gives it (RES-295), or unknown. */
async function claudeCodeVersion($: EngineInterface): Promise<string | undefined> {
  try {
    const answer = await $.session.version();
    return answer.base ?? answer.version;
  } catch {
    return undefined;
  }
}

/**
 * Whether `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set: such a session takes no part
 * in the account data (R6.2, DEC-188). A token variable is read only to know that it is set: its
 * value goes into `isVariableSet` and nowhere else (R6, "Boundaries"). The round of the account
 * data and the account read both ask here.
 */
async function isTokenVariableSet($: EngineInterface): Promise<boolean> {
  return (
    isVariableSet(await $.env.get("ANTHROPIC_AUTH_TOKEN")) ||
    isVariableSet(await $.env.get("CLAUDE_CODE_OAUTH_TOKEN"))
  );
}

/**
 * The two variables that give the config folder of Claude Code: `CLAUDE_CONFIG_DIR`, else `HOME`
 * (R6.2). `configFilePath` picks the folder. The round of the account data and the read of the
 * config file both ask here.
 */
async function configFolders(
  $: EngineInterface,
): Promise<Pick<AccountEnvironment, "configDir" | "home">> {
  return {
    configDir: await $.env.get("CLAUDE_CONFIG_DIR"),
    home: await $.env.get("HOME"),
  };
}

/**
 * The facts of the environment for the gates of R6.1 and R6.2. `$.env.get` takes literal names,
 * so `claude plugin validate` lists them.
 */
async function accountEnvironment($: EngineInterface): Promise<AccountEnvironment> {
  const nonessentialTrafficOff = isVariableSet(
    await $.env.get("CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC"),
  );
  return {
    nonessentialTrafficOff,
    tokenVariableSet: await isTokenVariableSet($),
    ...(await configFolders($)),
  };
}

/** The version of the plugin from its `plugin.json`, for the client name, or unknown. */
async function pluginVersion($: EngineInterface): Promise<string | undefined> {
  try {
    const text = await $.fs.read(`${$.plugin.root}/.claude-plugin/plugin.json`);
    const manifest: unknown = JSON.parse(text);
    const version =
      typeof manifest === "object" && manifest !== null && "version" in manifest
        ? manifest.version
        : undefined;
    return typeof version === "string" ? version : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The mods API calls of the two store values (R16.6): the pull request entries and the shared
 * account data. Each call is spelled at its call site, with its key as a literal. A read gives
 * the version that a write names as `ifVersion`.
 */
function storeCalls($: EngineInterface): StoreCalls {
  return {
    store: {
      statuslinePullRequests: {
        get: () => $.store.get("statuslinePullRequests", { isVersioned: true }),
        set: (value, options) => $.store.set("statuslinePullRequests", value, options),
      },
      statuslineAccount: {
        get: () => $.store.get("statuslineAccount", { isVersioned: true }),
        set: (value, options) => $.store.set("statuslineAccount", value, options),
      },
    },
  };
}

/**
 * The mods API calls of one round of the account data, with those of the store value
 * `statuslineAccount`, which holds the shared account data (R6.5).
 */
function accountCalls($: EngineInterface): AccountCalls & StoreCalls {
  return {
    ...storeCalls($),
    environment: () => accountEnvironment($),
    authorize: () => $.session.authorize(),
    readText: (path) => $.fs.read(path),
    fetch: (url, init) => $.http.fetch(url, { ...init, headers: { ...init.headers } }),
    pluginVersion: () => pluginVersion($),
  };
}

/**
 * What this copy of the mod keeps in its memory: the reads, the writer of the state values, and
 * what the keyboard focus keeps beside its state value.
 */
const drawState = newDrawState();

/** The start function of this copy of the mod: it keeps the one timer (R1.4, R9.6). */
const starter = statuslineStarter();

/**
 * The command of the keyboard focus (R15.1): `immediate`, so it also runs while a turn runs
 * (agent's choice 29). The mod registers it in each session, also with the switch `statusline`
 * off at the scope (task 84): the setup binds Ctrl+X S in the one `keybindings.json` of the
 * config folder, so the key runs the command in each project, and with no command Claude Code
 * answers "Unknown command: /statusline-focus". While the switch is off, the command is hidden:
 * the typeahead and `/help` do not list it, and a run of it does nothing
 * (`toggleStatuslineFocus`). A start that runs again registers the name again, which replaces it.
 * It never rejects: an error goes to the debug log.
 */
async function registerFocusCommand($: EngineInterface, options: OptionValues): Promise<void> {
  try {
    await $.command.register({
      // `claude plugin validate` reads the name only as a literal; `satisfies` holds it to `focus.ts`.
      name: "statusline-focus" satisfies typeof focusCommand,
      description: "Start or end the keyboard focus of the statusline",
      immediate: true,
      ...(isStatuslineOn(options) ? {} : { isHidden: true }),
    });
  } catch (error) {
    $.ui.log(`statusline focus command: ${String(error)}`, { to: "debug" });
  }
}

/**
 * The text of the config file of Claude Code, `.claude.json` in `CLAUDE_CONFIG_DIR`, else in
 * `HOME` (R6.2), for the key `cachedExtraUsageDisabledReason` (R2.6). It rejects with no config
 * folder, with no file and for a file above 4 MiB. The account read then keeps the key of the
 * read before, and takes a first read that fails as an absent key (`readAccountFacts`).
 */
async function configText($: EngineInterface): Promise<string> {
  const path = configFilePath(await configFolders($));
  if (path === undefined) {
    throw new Error("no config folder of Claude Code");
  }
  return $.fs.read(path);
}

/** The text of a file, or `undefined` when the file does not exist. */
async function readIfThere($: EngineInterface, path: string): Promise<string | undefined> {
  return (await $.fs.exists(path)) ? $.fs.read(path) : undefined;
}

/** The record of the font build, `statusline-font.json` in `CLAUDE_PLUGIN_DATA` (R10.6). */
async function fontRecordText($: EngineInterface): Promise<string | undefined> {
  const env = await $.process.hookEnv();
  const folder = env.CLAUDE_PLUGIN_DATA;
  return folder === undefined || folder === ""
    ? undefined
    : readIfThere($, `${folder}/statusline-font.json`);
}

// The state values of R16.2. `claude plugin validate` takes a reference only as a literal at the
// call or in a const of the file of the call, so each reference is written here, and `satisfies`
// holds it to `atoms.ts` (agent's choice 86).
/**
 * The value of the session that the key `t` of the directory pill sets (R15.6, agent's choice
 * 42). The draw reads it, so a write draws the site again. `claude plugin validate` lists it.
 */
const SESSION_DIRECTORY_CUT = {
  plugin: "brain",
  key: "statuslineSessionDirectoryCut",
} as const satisfies typeof directoryCutAtom.ref;
const SESSION = {
  plugin: "brain",
  key: "statuslineSession",
} as const satisfies typeof sessionAtom.ref;
const REPO = { plugin: "brain", key: "statuslineRepo" } as const satisfies typeof repoAtom.ref;
const ACCOUNT = {
  plugin: "brain",
  key: "statuslineAccount",
} as const satisfies typeof accountAtom.ref;
const HOST = { plugin: "brain", key: "statuslineHost" } as const satisfies typeof hostAtom.ref;
const FOCUS = { plugin: "brain", key: "statuslineFocus" } as const satisfies typeof focusAtom.ref;

/**
 * The mods API calls of the writer of the state values (R16.4). Each call is spelled at its call
 * site. A write has no `lasts`: the value stays through a reload of the mod.
 */
function writerCalls($: EngineInterface): WriterCalls {
  return {
    setState: {
      statuslineSession: (value, options) => $.state.set(SESSION, value, options),
      statuslineRepo: (value, options) => $.state.set(REPO, value, options),
      statuslineAccount: (value, options) => $.state.set(ACCOUNT, value, options),
      statuslineHost: (value, options) => $.state.set(HOST, value, options),
      statuslineFocus: (value, options) => $.state.set(FOCUS, value, options),
      statuslineSessionDirectoryCut: (value, options) =>
        $.state.set(SESSION_DIRECTORY_CUT, value, options),
    },
    after: (fn) => $.clock.after(0, fn),
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

/**
 * The mods API calls of the focus value (R16.8): its read, and the calls of the writer, which has
 * its write. The read is a `$.state.get`: it gives the version that each write of the focus value
 * names as `ifVersion` (R16.4). In a draw it subscribes the site, so a write of the value draws
 * the site again, with no `$.ui.invalidate` (R16.1).
 */
function focusCalls($: EngineInterface): FocusCalls {
  return { ...writerCalls($), readFocus: () => $.state.get(FOCUS) };
}

/**
 * The reads of the session value, of the host value, of the repo value, of the account value
 * (R16.2) and of the cut of the key `t` (R15.6). In a draw each read subscribes the site, so a
 * write of the value draws the site again, with no `$.ui.invalidate` (R16.1). The start of a
 * copy of the mod takes each value into the writer's copy with them (R16.5).
 */
function stateGetCalls(
  $: EngineInterface,
): StateGetCalls & RepoGetCalls & AccountGetCalls & CutReadCalls {
  return {
    getState: {
      statuslineSession: () => $.state.get(SESSION),
      statuslineHost: () => $.state.get(HOST),
      statuslineRepo: () => $.state.get(REPO),
      statuslineAccount: () => $.state.get(ACCOUNT),
    },
    sessionDirectoryCut: async () => {
      const { value } = await $.state.get(SESSION_DIRECTORY_CUT);
      return value;
    },
  };
}

/**
 * The mods API calls of the git read and of the pull request read (R2, R2.1, R7, R16.10), with
 * the read of their state value, the calls of the writer and the calls of the store value
 * `statuslinePullRequests` (R16.6). Each call is spelled at its call site. `session.start`, the
 * hooks of the git watch, a new directory and the timer start the two reads.
 */
function repoCalls($: EngineInterface): GitReadCalls & RepoGetCalls {
  return {
    ...writerCalls($),
    ...stateGetCalls($),
    cwd: () => $.session.cwd(),
    detect: (path) => $.vcs.detect({ path }),
    // A path that does not exist rejects; `git.ts` takes that as no path.
    kind: async (path) => {
      const stat = await $.fs.stat(path);
      return stat.kind;
    },
    exists: (path) => $.fs.exists(path),
    // A git file of one line: a path or a branch. The working tree is not trusted (task 15 review).
    read: (path) => $.fs.read(path, { length: 1024 }),
    // The pull request read of R7: `git rev-parse` and `git ls-remote`, no shell (DEC-127).
    run: (argv, init) => $.process.run(argv, init),
    now: () => $.clock.now(),
    // The store value of R16.6: the answer of the last pull request read of each working tree.
    ...storeCalls($),
  };
}

/**
 * The mods API calls of the account read, with the read of its state value and the calls of the
 * writer (R16.3, R16.7). The calls of the focus value are for the rule for fast mode, which the
 * read writes while the focus is on (R16.8). Each call is spelled at its call site.
 * `session.start`, the gate read that finds the gates of R1.2 open, and the timer start the read;
 * no draw makes one of these calls. The read runs the round of the account data first (R6): the
 * round has the gate rule of the read (R16.11), and `askAccountData` has each gate of R6.1 and
 * R6.2. The options are fixed for one copy of the mod: a change reloads the mod (R9.6).
 */
function accountReadCalls(
  $: EngineInterface,
  options: OptionValues,
): AccountReadCalls & AccountGetCalls {
  return {
    ...focusCalls($),
    ...stateGetCalls($),
    now: () => $.clock.now(),
    tokenVariableSet: () => isTokenVariableSet($),
    // The read gets only the answer of the login rule (DEC-157): the handle is dropped here.
    hasLogin: async () => isLogin(await $.session.authorize()),
    configText: () => configText($),
    // The shared account data of R6.5: one read of the store value.
    accountData: () => readAccountData(storeCalls($)),
    round: async () => {
      await askAccountData({ calls: accountCalls($), options, now: await $.clock.now() });
    },
  };
}

/**
 * The mods API calls of the session read and of the gate read, with the read of each of their
 * state values and the calls of the writer (R16.1, R16.3). The calls of the focus value are for
 * the facts that the two reads write while the focus is on (R16.8). Each call is spelled at its
 * call site. `session.start` and the timer start the reads; no draw makes one of these calls.
 */
function valueCalls($: EngineInterface): ValueCalls {
  return {
    // The session read starts the git read at a new directory (R16.3).
    ...repoCalls($),
    ...focusCalls($),
    ...stateGetCalls($),
    model: () => $.session.model(),
    usage: () => $.session.usage(),
    fastMode: async () => {
      const rows = await $.config.list();
      const row = rows.find((entry) => entry.key === "fast");
      return row === undefined ? undefined : row.value === true;
    },
    savedSettings: () => $.settings.read({ key: "modelSettings" }),
    // `$.env.get` takes a literal name, so `claude plugin validate` lists it (R2.3).
    effortVariable: () => $.env.get("CLAUDE_CODE_EFFORT_LEVEL"),
    modelLabel: async () => {
      const usage = await $.session.usage({ breakdown: "summary" });
      return usage.context.breakdown?.modelLabel;
    },
    // The command of the managed settings alone stops the draw (R1.2, agent's choice 187).
    statusLineSetting: () => $.settings.read({ source: "policy", key: "statusLine" }),
    // The setting "Reduce motion" of `/config`, by the settings reference of Claude Code (R15.5).
    reducedMotionSetting: () => $.settings.read({ key: "prefersReducedMotion" }),
    isScreenReader: async () => {
      const info = await $.session.info();
      return info.isScreenReader === true;
    },
    version: () => claudeCodeVersion($),
    platform: async () => {
      const info = await $.session.info();
      return info.platform;
    },
    // `$.env.get` takes a literal name, so `claude plugin validate` lists it.
    testDialogVariable: () => $.env.get("BRAIN_STATUSLINE_TEST_DIALOG"),
  };
}

/**
 * The mods API calls of the gate read, with those of each read that waits for it (R16.11): the
 * session read, the git read with the pull request read, and the account read. While a gate of
 * R1.2 is closed, only the gate read runs; when it finds the gates open, it starts the others.
 * `session.start` and the timer start the gate read.
 */
function gateCalls($: EngineInterface, options: OptionValues): ValueCalls & GateCalls {
  return { ...valueCalls($), ...accountReadCalls($, options), ...stateGetCalls($) };
}

/**
 * The mods API calls of the scope read (R9.5, DEC-215): the key `pluginConfigs` in the
 * project settings, the local settings, `--settings` and the managed settings, and the record of
 * the font build for the font check (R1.7). Each call is spelled at its call site. `session.start` starts
 * the read, or a draw of the `StatusLine` site that comes first.
 */
function scopeCalls($: EngineInterface): ScopeCalls {
  return {
    pluginConfigs: {
      project: () => $.settings.read({ source: "project", key: "pluginConfigs" }),
      local: () => $.settings.read({ source: "local", key: "pluginConfigs" }),
      flag: () => $.settings.read({ source: "flag", key: "pluginConfigs" }),
      policy: () => $.settings.read({ source: "policy", key: "pluginConfigs" }),
    },
    fontRecordText: () => fontRecordText($),
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

/**
 * The mods API calls of a draw (R2, R5.5, R16.1). Each call is spelled at its call site. For
 * the session, for the account, for the gates of R1.2 and for git a draw has only the reads of
 * their state values. A draw that comes before `session.start` starts the scope read (R9.5).
 */
function drawCalls($: EngineInterface): DrawCalls {
  return {
    ...focusCalls($),
    ...stateGetCalls($),
    ...scopeCalls($),
    nameListText: () => $.fs.read(`${$.plugin.root}/mod/statusline/data/nerd-font-names.txt`),
    now: () => $.clock.now(),
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

/**
 * The `StatusLine` hook (R1): the tree of the pills while each gate of R1.2 holds, else
 * `next(e)`. An error of the mod goes to the debug log, and the hook gives `next(e)` (DEC-164).
 * `options` are the `options` of `register`: the draw waits for the scope read (`drawAtSite`).
 */
export function drawStatusline(
  $: EngineInterface,
  e: RenderInput<"StatusLine">,
  next: () => Promise<RenderElement>,
  options: OptionValues,
): Promise<RenderElement> {
  let elements: TreeElements<RenderElement>;
  let calls: DrawCalls;
  try {
    const { Box, Text } = $.ui.resolve(e);
    elements = { Box, Text };
    calls = drawCalls($);
  } catch (error) {
    $.ui.log(`statusline draw: ${String(error)}`, { to: "debug" });
    return next();
  }
  // `drawAtSite` catches the errors of the draw itself and then gives `next(e)`.
  return drawAtSite({ state: drawState, calls, options, props: e.props, elements, pass: next });
}

/**
 * The mods API calls of the check of the clock, which the timer starts at each tick (R16.11): the
 * clock, and the calls of the focus value for the rule for fast mode (R16.8). `repaint` is the
 * one `$.ui.invalidate` of the mod, for a text that follows the clock. No key, no action and no
 * change of the keyboard focus asks for a draw: a write of a state value draws each site that
 * read it (R16.1). The check catches an error of the call and writes it to the debug log
 * (DEC-164).
 */
function clockCalls($: EngineInterface): ClockCalls {
  return {
    ...focusCalls($),
    now: () => $.clock.now(),
    repaint: () => {
      $.ui.invalidate("ui.render");
    },
  };
}

/** The mods API calls of the actions (R15.5 to R15.7). Each call is spelled at its call site. */
function actionCalls($: EngineInterface): ActionCalls {
  return {
    copy: (args) => $.ui.copy(args),
    // The write goes through the writer of the state values: its copy has the cut, so the mod
    // writes it again after `/clear` (R16.5, agent's choice 83). No `lasts`: the value is for
    // this session only, and it stays through a reload of the mod.
    setSessionDirectoryCut: (value) =>
      writeState(drawState.writer, writerCalls($), "statuslineSessionDirectoryCut", value),
    setConfig: (change) => $.config.set(change),
    // No shell and no terminal: the program gets its arguments as they are (R15.6).
    run: (argv) => $.process.run([...argv]),
    // The command name is a literal: the mod runs `/effort <level>` and no other command (R15.7).
    runEffortCommand: (level) => $.command.run({ command: "effort", args: level }),
    // The pane of a dialog while the band cannot show it (R15.5). `dialogPane` gives the options.
    openPane: (pane) => $.ui.open(pane),
    closePane: (pane) => $.ui.close(pane),
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

// The hooks of the keyboard focus (R15.1, R15.3, R15.5). Each one gives the memory of this copy
// of the mod and its mods API calls to a plain function of `focus-hooks.ts`, which holds what
// the hook does. The statusline has one focus state with one dialog state, in the state value
// `statuslineFocus` (R16.8).

/**
 * The calls of a hook that changes the focus and runs the actions of the change. The clock gives
 * the moment at which the key `t` turned the fixed cut off (R15.6, DEC-206).
 */
function focusHookCalls($: EngineInterface): KeyCalls {
  return {
    ...actionCalls($),
    ...focusCalls($),
    now: () => $.clock.now(),
    // The timer of a move of the body of a dialog: 1 row each 30 ms (R15.5, R16.11). It runs
    // only while a move runs.
    everyMoveTick: (fn) => $.clock.every(30, fn),
  };
}

/**
 * The `AbovePrompt` hook (R15.5, DEC-183): the tree that `drawBand` gives for the band above the
 * prompt, else `next(e)`. An error goes to the debug log, and the hook then gives `next(e)`
 * (DEC-164).
 */
export async function drawStatuslineBand(
  $: EngineInterface,
  e: RenderInput<"AbovePrompt">,
  next: () => Promise<RenderElement>,
): Promise<RenderElement> {
  let tree: RenderElement | undefined;
  try {
    const { isCollapsed, hasSurvey, bodyColumns, maxRows } = e.props;
    const band = {
      surface: e.surface,
      isCollapsed,
      hasSurvey,
      columns: bodyColumns,
      maxRows,
      // The draw carries its viewport, so this is no call (R16.1, agent's choice 117).
      isFullscreen: e.viewport?.isFullscreen === true,
    };
    tree = await drawBand(drawState, focusCalls($), band, () => {
      // `drawBand` asks only on the terminal. The check gives `Image` its type.
      if (e.surface !== "terminal") {
        throw new Error(`no Image on the surface ${e.surface}`);
      }
      const { Box, Text, Image } = $.ui.resolve(e);
      return { Box, Text, Image };
    });
  } catch (error) {
    $.ui.log(`statusline band: ${String(error)}`, { to: "debug" });
  }
  return tree ?? next();
}

/**
 * The `Pane` hook of the pane of the dialogs (R15.5, DEC-183): the tree of a dialog that opened
 * while the band could not show it, `bodyColumns` wide. A pane has no `maxRows`, so the dialog
 * takes its roomiest form. For another pane the hook gives `next(e)`. An error goes to the debug
 * log, and the hook then gives `next(e)` (DEC-164).
 * While the pane has no dialog to draw, the hook also gives `next(e)`, and the mod closes the
 * pane (`drawPane`).
 */
export async function drawStatuslinePane(
  $: EngineInterface,
  e: RenderInput<"Pane">,
  next: () => Promise<RenderElement>,
): Promise<RenderElement> {
  if (e.requestId !== DIALOG_PANE || e.surface !== "terminal") {
    return next();
  }
  let tree: RenderElement | undefined;
  try {
    const { Box, Text, Image } = $.ui.resolve(e);
    const site = {
      place: "pane",
      columns: e.props.bodyColumns,
      maxRows: PANE_MAX_ROWS,
    } as const;
    tree = await drawPane(drawState, focusHookCalls($), site, { Box, Text, Image });
  } catch (error) {
    $.ui.log(`statusline dialog pane: ${String(error)}`, { to: "debug" });
  }
  return tree ?? next();
}

/**
 * A run of the command of the keyboard focus (R15.1, `runFocusCommand`). While the switch
 * `statusline` is off at the scope, or the statusline font is not set up, the run does nothing
 * and calls no API (task 84).
 */
export function toggleStatuslineFocus($: EngineInterface, registered: OptionValues): void {
  if (!isStatuslineOn(optionsNow(drawState, registered))) {
    return;
  }
  // The run never rejects.
  void runFocusCommand(drawState, focusHookCalls($));
}

/** A pane closes (`ui.close`): a close by the person closes the dialog in it (`paneClosed`). */
export function noteStatuslinePaneClosed($: EngineInterface, e: PaneCloseInput): void {
  // The note never rejects.
  void paneClosed(drawState, focusCalls($), e);
}

/**
 * A move of the window of a site (`ui.scroll`, R15.5, R16.14): true when the mod takes the event,
 * so that Claude Code does not scroll the band (`scrollBand`). The wheel over a dialog in the
 * band moves the body of the dialog. The hook makes one read and one write of the focus value
 * before it answers (R16.8).
 */
export function scrollStatuslineBand($: EngineInterface, e: UiScrollInput): Promise<boolean> {
  return scrollBand(drawState, focusCalls($), e);
}

/**
 * A key at the prompt (`ui.key`, R15.3): true when the mod takes the key, so that it does not go
 * on to the prompt (`takeKey`). The hook makes one read and one write of the focus value before
 * it answers (R16.8). The actions of the key run beside the hook. After a `$.config.set` of an
 * action the session read starts: the mod's own call raises no `config.set` hook of the mod
 * (R16.1). The event has the modifier keys that the person held with the key: a key with Ctrl
 * or Meta is no key of the focus (DEC-205).
 */
export async function takeStatuslineKey(
  $: EngineInterface,
  e: UiKeyInput,
  registered: OptionValues,
): Promise<boolean> {
  const options = optionsNow(drawState, registered);
  const after = {
    // The read never rejects, and the actions do not wait for it.
    readSession: () => {
      void readSession(drawState, valueCalls($), options);
    },
  };
  const { taken } = await takeKey(drawState, focusHookCalls($), after, e.key, e);
  return taken;
}

/**
 * The start of the statusline feature, from the one `session.start` hook: the command of the
 * keyboard focus (R15.1), the start of the focus value (R16.8), the session read, the gate read,
 * the git read and the account read with the write of their state values (R16.5), the pull
 * request read (R7.3), and one timer of 5 seconds. Each tick of the timer checks the texts that
 * follow the clock and starts the session read, the gate read and the git read; each minute it
 * starts the account read, which runs the round of the account data first; each 5 minutes it
 * starts the pull request read (R1.4, R6, R9.6, R16.11). It waits for no read, and no read
 * rejects: an error goes to the debug log.
 * The scope read comes first, and the start waits for it (R9.5): `registered` are the `options`
 * of `register`, and each part of the start gets the options at the scope, after the font check
 * (R1.7). `isInteractive` of the event says that a person is at the prompt. It answers whether
 * the switch `statusline` is on at the scope: the `session.start` hook then registers the hooks
 * of the keyboard focus (R16.14).
 */
export async function startStatusline(
  $: EngineInterface,
  registered: OptionValues,
  isInteractive: boolean,
): Promise<boolean> {
  // The scope read never rejects. Where the switch is on and the statusline font is not set up,
  // the options have the switch off, and one line tells the person (R1.7).
  const calls = { ...scopeCalls($), notice: (text: string) => $.ui.log(text) };
  const { options } = await startScope(drawState, calls, registered, isInteractive);
  const isOn = isStatuslineOn(options);
  // The register call never rejects, and the timer does not wait for it.
  void registerFocusCommand($, options);
  if (isOn) {
    // After a reload the focus value stays: a dialog in the pane closes (R16.8). It never rejects.
    void startFocus(drawState, focusHookCalls($));
    // The gate read runs first. With the gates of R1.2 open, each other read then runs one time
    // and writes its state value, and the first round of the account data runs (R16.5, R16.11).
    // It never rejects.
    void startValues(drawState, gateCalls($, options), options);
  }
  try {
    starter.start(
      {
        everyFiveSeconds: (fn) => $.clock.every(5000, fn),
        // The check and each read never reject, and the timer does not wait for one.
        checkClock: () => {
          void checkClock(drawState, clockCalls($), options);
        },
        readSession: () => {
          void readSession(drawState, valueCalls($), options);
        },
        readGates: () => {
          void readGates(drawState, gateCalls($, options), options);
        },
        readGit: () => {
          void readGit(drawState, repoCalls($), options);
        },
        readPullRequest: () => {
          void readRepoPullRequest(drawState, repoCalls($), options);
        },
        readAccount: () => {
          void readAccount(drawState, accountReadCalls($, options), options);
        },
      },
      options,
    );
  } catch (error) {
    $.ui.log(`statusline start: ${String(error)}`, { to: "debug" });
  }
  return isOn;
}

/**
 * The answer of the `config.describe` hook for one `/config` row (R9.7, R9.8): the hide rule with
 * the options at the scope, and the sentence for an option that the project settings or the local
 * settings set (`describeStatuslineRow`). Before the scope read ended, the answer has the
 * `options` of `register` and no sentence.
 */
export function describeStatuslineConfigRow<Row extends ConfigDescribeInput>(
  $: EngineInterface,
  row: Row,
  registered: OptionValues,
): Row {
  const scope = scopeNow(drawState, registered);
  return describeStatuslineRow($.plugin.name, row, scope?.options ?? registered, scope?.entries);
}

/**
 * A change of what the session does (`session.state`, R16.3): at `idle` the session read starts.
 * The hook does not wait for the read.
 */
export function noteStatuslineSessionState(
  $: EngineInterface,
  e: SessionState,
  registered: OptionValues,
): void {
  const options = optionsNow(drawState, registered);
  atSessionState(drawState, valueCalls($), options, e);
}

/**
 * The answer to `config.set` (R16.3): what `next(e)` gives, unchanged. After a change of the
 * `fast` row or of the `model` row resolved, the session read starts.
 */
export function noteStatuslineConfigSet(
  $: EngineInterface,
  e: ConfigSetInput,
  pass: () => Promise<ConfigSetResult>,
  registered: OptionValues,
): Promise<ConfigSetResult> {
  const options = optionsNow(drawState, registered);
  return afterConfigSet(drawState, valueCalls($), options, e, pass);
}

/**
 * The answer to `session.load` (R16.5): what `next(e)` gives, unchanged. After a swap of the
 * conversation, such as `/clear`, the mod writes each state value again from the writer's copy,
 * and the session read starts (`afterSessionLoad`).
 */
export function noteStatuslineSessionLoad(
  $: EngineInterface,
  e: SessionLoadInput,
  pass: () => Promise<SessionLoadResult>,
  registered: OptionValues,
): Promise<SessionLoadResult> {
  const options = optionsNow(drawState, registered);
  return afterSessionLoad(drawState, valueCalls($), options, e, pass);
}

/**
 * A `turn.step` of the model: a step of the main conversation writes its effort level into the
 * session value as the newer note (R16.9), and starts the session read (R16.3). The hook waits
 * for neither: the step comes before each model request. With the option `statusline` off it
 * calls no API.
 */
export function noteStatuslineStep(
  $: EngineInterface,
  step: TurnStep,
  registered: OptionValues,
): void {
  const options = optionsNow(drawState, registered);
  if (isStatuslineOn(options)) {
    atTurnStep(drawState, valueCalls($), options, step);
  }
}

/**
 * A measurement of the session (`session.measure`, R16.3): the context and the usage limits that
 * the event carries go into the session value, with no read. The hook does not wait for the
 * write. With the option `statusline` off it calls no API.
 */
export function noteStatuslineMeasure(
  $: EngineInterface,
  e: SessionMeasureInput,
  registered: OptionValues,
): void {
  const options = optionsNow(drawState, registered);
  if (isStatuslineOn(options)) {
    atSessionMeasure(drawState, writerCalls($), e);
  }
}

/**
 * A draw of the `Welcome` site: a new text of the live site is the newer note of the effort level
 * (R16.9). The hook writes nothing in the draw: the write goes after it, and for a new text the
 * session read starts (`atWelcomeDraw`). With the option `statusline` off it calls no API.
 */
export function noteStatuslineWelcome(
  $: EngineInterface,
  props: WelcomeProps,
  registered: OptionValues,
): void {
  const options = optionsNow(drawState, registered);
  if (isStatuslineOn(options)) {
    atWelcomeDraw(drawState, valueCalls($), options, props);
  }
}

/** The flag of the session-end message (R8.4). `claude plugin validate` lists it. */
const SESSION_END_FLAG = { plugin: "brain", key: "statuslineSessionEnd" } as const;

/** The mods API calls of the session-end message (R8). Each call is spelled at its call site. */
function sessionEndCalls($: EngineInterface): SessionEndCalls {
  return {
    version: () => claudeCodeVersion($),
    readFlag: async () => {
      const { value, version } = await $.state.get(SESSION_END_FLAG);
      return value === undefined ? { version } : { value, version };
    },
    writeFlag: (value, ifVersion) =>
      $.state.set(SESSION_END_FLAG, value, { lasts: "transcript", ifVersion }),
    // No `name` on the row, so nothing shows on the screen (RES-283).
    append: async (text) => {
      await $.session.append({ message: { type: "user", content: [{ type: "text", text }] } });
    },
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

/**
 * The check of the session-end message (R8.2), from `turn.step` with the figures of
 * `$.session.usage()` or from `session.measure` with its own. With a switch off it calls no API.
 * It never rejects: an error goes to the debug log.
 */
export async function checkStatuslineSessionEnd(
  $: EngineInterface,
  registered: OptionValues,
  context?: ContextReading,
): Promise<void> {
  const options = optionsNow(drawState, registered);
  if (!isSessionEndMessageOn(options)) {
    return;
  }
  try {
    let reading = context;
    if (reading === undefined) {
      const usage = await $.session.usage();
      reading = usage.context;
    }
    await checkSessionEnd(sessionEndCalls($), options, reading);
  } catch (error) {
    $.ui.log(`statusline session-end message: ${String(error)}`, { to: "debug" });
  }
}

/** The token count of the context, or `undefined` when it cannot be read. */
async function contextTokens($: EngineInterface): Promise<number | undefined> {
  try {
    const usage = await $.session.usage();
    return usage.context.tokens;
  } catch {
    return undefined;
  }
}

/**
 * The answer to `session.compact` (R8.4, R16.5): what `next(e)` gives, unchanged. After a
 * compaction of the main conversation the token count of the session value is absent
 * (`afterSessionCompact`), and the session-end message is ready again when critical comes again.
 * `precompute` installs nothing, and a skip leaves the conversation as it is. For the flag the
 * token count is read before the compaction: until the next answer the figures can stay those.
 * An error of the flag goes to the debug log. With the option `statusline` off the mod calls no
 * API, and with the session-end message off it makes no call for the flag.
 */
export async function noteStatuslineCompaction(
  $: EngineInterface,
  e: SessionCompactInput,
  pass: () => Promise<SessionCompactResult>,
  registered: OptionValues,
): Promise<SessionCompactResult> {
  const options = optionsNow(drawState, registered);
  // The write of the absent token count comes first after `next(e)`, before the calls of the flag.
  const compact = isStatuslineOn(options)
    ? () => afterSessionCompact(drawState, writerCalls($), e, pass)
    : pass;
  if (!isSessionEndMessageOn(options) || e.agentId !== undefined || e.trigger === "precompute") {
    return compact();
  }
  const tokens = await contextTokens($);
  const result = await compact();
  if (result.skip !== undefined) {
    return result;
  }
  try {
    await noteCompaction(sessionEndCalls($), options, tokens);
  } catch (error) {
    $.ui.log(`statusline compaction: ${String(error)}`, { to: "debug" });
  }
  return result;
}

/**
 * The answer to `classic.SessionStart` (R2.1, R16.10): what `next(e)` gives, with `HEAD` and the
 * markers of the directory of the session added to `watchPaths`, each time the hook runs. Nothing
 * is added while the option `statusline` is off (`sessionWatchPaths`). An error goes to the debug
 * log, and the answer of `next(e)` stays.
 */
export async function watchStatuslineGit(
  $: EngineInterface,
  registered: OptionValues,
  pass: () => Promise<ClassicResultOf["classic.SessionStart"]>,
): Promise<ClassicResultOf["classic.SessionStart"]> {
  const options = optionsNow(drawState, registered);
  const result = await pass();
  try {
    const paths = await sessionWatchPaths(repoCalls($), options);
    return paths.length === 0
      ? result
      : { ...result, watchPaths: [...(result.watchPaths ?? []), ...paths] };
  } catch (error) {
    $.ui.log(`statusline watch: ${String(error)}`, { to: "debug" });
    return result;
  }
}

/**
 * A watched file changed (`classic.FileChanged`, R2.1, R16.10): while the option `statusline` is
 * on, one git read starts beside the draws, and its write draws the site when the facts changed
 * (`atFileChanged`). The hook keeps no flag, so it acts in each copy of the mod, also after a
 * reload.
 */
export function noteStatuslineFileChanged($: EngineInterface, registered: OptionValues): void {
  const options = optionsNow(drawState, registered);
  atFileChanged(drawState, repoCalls($), options);
}
