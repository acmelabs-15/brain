// The only file of the statusline feature that calls the mods API (SPEC-010 "Code Style"). It
// turns the answers of the API into plain inputs for the plain functions. Each call here catches
// its own error, because one error stops the full mod (DEC-164).
// Mod code: no `node:`, no `Bun`, no `setTimeout`, static imports with no extension (RES-295).
import type {
  ClassicResultOf,
  EngineInterface,
  PaneCloseInput,
  RenderElement,
  RenderInput,
  SessionCompactInput,
  SessionCompactResult,
  UiKeyInput,
} from "claude-code";

import { askAccountData, configFilePath, isAccountDataOn, isLogin, isVariableSet } from "./account";
import type { AccountCalls, AccountEnvironment } from "./account";
import type { AccountFile, AccountFileData } from "./account-file";
import { accountFileAt, accountFilePath, readAccountData } from "./account-file";
import { runAction } from "./actions";
import type { Action, ActionCalls } from "./actions";
import { DIALOG_PANE, PANE_MAX_ROWS, dialogTree } from "./dialogs";
import {
  drawAtSite,
  forgetSlowFacts,
  newDrawState,
  noteAccountRound,
  noteTurnStep,
  noteWelcome,
} from "./draw";
import type { DrawCalls, TurnStep, WelcomeProps } from "./draw";
import {
  focusKey,
  noteActionDone,
  noteBand,
  notePaneClosed,
  paneAction,
  toggleFocus,
} from "./focus";
import type { focusCommand } from "./focus";
import { gitWatchPaths } from "./git";
import { checkSessionEnd, isSessionEndMessageOn, noteCompaction } from "./session-end";
import type { ContextReading, SessionEndCalls } from "./session-end";
import { statuslineStarter } from "./start";
import type { AccountRound } from "./start";
import type { TreeElements } from "./tree";
import { isStatuslineOn } from "./values";
import type { OptionValues } from "./values";
import { meetsVersionGate } from "./version-gate";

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
 * The shared account file of R6.5, `statusline-account.json` in `CLAUDE_PLUGIN_DATA`, which only
 * `$.process.hookEnv()` gives (RES-295). `undefined` below 2.1.334 (R1.2, agent's choice 23) and
 * when the data folder is not known: the mod then writes no file and asks no address. It makes two
 * API calls, so the start function opens the file once and keeps it. The file keeps no contents
 * in memory, so each read goes to the disk, and a start that runs again reads it again (R9.6).
 */
export async function openAccountFile($: EngineInterface): Promise<AccountFile | undefined> {
  if (!meetsVersionGate(await claudeCodeVersion($))) {
    return undefined;
  }
  let env: Record<string, string>;
  try {
    env = await $.process.hookEnv();
  } catch {
    return undefined;
  }
  const path = accountFilePath(env.CLAUDE_PLUGIN_DATA);
  if (path === undefined) {
    return undefined;
  }
  // `claude plugin validate` refuses `$.fs` as a value: each call is spelled at its call site.
  return accountFileAt(
    {
      stat: (file) => $.fs.stat(file),
      read: (file) => $.fs.read(file),
      write: (file, data, options) => $.fs.write(file, data, options),
    },
    path,
  );
}

/**
 * Whether `ANTHROPIC_AUTH_TOKEN` or `CLAUDE_CODE_OAUTH_TOKEN` is set: such a session takes no part
 * in the account data (R6.2, DEC-188). A token variable is read only to know that it is set: its
 * value goes into `isVariableSet` and nowhere else (R6, "Boundaries"). The round of the account
 * data and the read of the account facts both ask here.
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

/** The mods API calls of one round of the account data. */
function accountCalls($: EngineInterface): AccountCalls {
  return {
    environment: () => accountEnvironment($),
    authorize: () => $.session.authorize(),
    readText: (path) => $.fs.read(path),
    fetch: (url, init) => $.http.fetch(url, { ...init, headers: { ...init.headers } }),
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

/** What the draw keeps between two draws in this copy of the mod: the effort sources, the reads. */
const drawState = newDrawState();

/**
 * The round of the account data (R6), or `undefined` while a switch is off, below the version gate
 * and with no data folder. A round asks an address only when the shared file says that it is due.
 * The options are fixed for one copy of the mod: a change reloads the mod and runs the start
 * again, which opens the file again (R9.6). So a switch read here holds for each round.
 * After each round the draw reads the shared file again, so a new answer shows at once.
 */
async function accountRound($: EngineInterface, options: OptionValues): Promise<AccountRound> {
  if (!isAccountDataOn(options)) {
    return undefined;
  }
  const file = await openAccountFile($);
  if (file === undefined) {
    return undefined;
  }
  const calls = accountCalls($);
  const version = await pluginVersion($);
  return async () => {
    await askAccountData({ calls, file, options, version, now: await $.clock.now() });
    noteAccountRound(drawState);
  };
}

/** The start function of this copy of the mod: it keeps the one timer (R1.4, R9.6). */
const starter = statuslineStarter();

/**
 * The site draws again now: the timer, and a change of the keyboard focus, which then shows at
 * once (RES-301 point 3). The timer runs outside each hook, and a key that the mod takes must
 * stay taken, so an error here goes to the debug log (DEC-164).
 */
function repaint($: EngineInterface): void {
  try {
    $.ui.invalidate("ui.render");
  } catch (error) {
    $.ui.log(`statusline repaint: ${String(error)}`, { to: "debug" });
  }
}

/**
 * The command of the keyboard focus (R15.1): `immediate`, so it also runs while a turn runs
 * (agent's choice 29). With the option `statusline` off the mod registers no command, as it calls
 * no API then. A start that runs again registers the name again, which replaces it. It never
 * rejects: an error goes to the debug log.
 */
async function registerFocusCommand($: EngineInterface, options: OptionValues): Promise<void> {
  if (!isStatuslineOn(options)) {
    return;
  }
  try {
    await $.command.register({
      // `claude plugin validate` reads the name only as a literal; `satisfies` holds it to `focus.ts`.
      name: "statusline-focus" satisfies typeof focusCommand,
      description: "Start or end the keyboard focus of the statusline",
      immediate: true,
    });
  } catch (error) {
    $.ui.log(`statusline focus command: ${String(error)}`, { to: "debug" });
  }
}

/**
 * The start of the statusline feature, from the one `session.start` hook: the command of the
 * keyboard focus (R15.1), and one 1-second timer that repaints the site and runs the account round
 * each minute (R1.4, R6, R9.6). It never rejects: an error goes to the debug log.
 */
export async function startStatusline($: EngineInterface, options: OptionValues): Promise<void> {
  // The register call never rejects, and the timer does not wait for it.
  void registerFocusCommand($, options);
  try {
    await starter.start(
      {
        everySecond: (fn) => $.clock.every(1000, fn),
        repaint: () => {
          repaint($);
        },
        log: (text) => {
          $.ui.log(text, { to: "debug" });
        },
      },
      options,
      () => accountRound($, options),
    );
  } catch (error) {
    $.ui.log(`statusline start: ${String(error)}`, { to: "debug" });
  }
}

/**
 * The text of the config file of Claude Code, `.claude.json` in `CLAUDE_CONFIG_DIR`, else in
 * `HOME` (R6.2), for the key `cachedExtraUsageDisabledReason` (R2.6). It rejects with no config
 * folder, with no file and for a file above 4 MiB. The draw then keeps the key of the read
 * before, and takes a first read that fails as an absent key (`readAccountFacts`).
 */
async function configText($: EngineInterface): Promise<string> {
  const path = configFilePath(await configFolders($));
  if (path === undefined) {
    throw new Error("no config folder of Claude Code");
  }
  return $.fs.read(path);
}

/**
 * The data of the shared account file for the pills (R6.5), or `undefined` with no file: below
 * the version gate and with no data folder. The draw reads it once a minute, so each read opens
 * the file again (4 API calls) and this file keeps no second state. The draw applies the age
 * limits of R6.6.
 */
async function sharedAccountData($: EngineInterface): Promise<AccountFileData | undefined> {
  const file = await openAccountFile($);
  return file === undefined ? undefined : readAccountData(file);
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

/**
 * The value of the session that the key `t` of the directory pill sets (R15.6, agent's choice
 * 42). The draw reads it, so a write draws the site again. `claude plugin validate` lists it.
 */
const SESSION_DIRECTORY_CUT = { plugin: "brain", key: "statuslineSessionDirectoryCut" } as const;

/** The mods API calls of a draw (R1.2, R2, R2.1, R5.5). Each call is spelled at its call site. */
function drawCalls($: EngineInterface): DrawCalls {
  return {
    statusLineSetting: () => $.settings.read({ key: "statusLine" }),
    isScreenReader: async () => {
      const info = await $.session.info();
      return info.isScreenReader === true;
    },
    platform: async () => {
      const info = await $.session.info();
      return info.platform;
    },
    // `$.env.get` takes a literal name, so `claude plugin validate` lists it.
    testDialogVariable: () => $.env.get("BRAIN_STATUSLINE_TEST_DIALOG"),
    version: () => claudeCodeVersion($),
    cwd: () => $.session.cwd(),
    model: () => $.session.model(),
    usage: () => $.session.usage(),
    modelLabel: async () => {
      const usage = await $.session.usage({ breakdown: "summary" });
      return usage.context.breakdown?.modelLabel;
    },
    fastMode: async () => {
      const rows = await $.config.list();
      const row = rows.find((entry) => entry.key === "fast");
      return row === undefined ? undefined : row.value === true;
    },
    sessionDirectoryCut: async () => {
      const { value } = await $.state.get(SESSION_DIRECTORY_CUT);
      return value;
    },
    savedSettings: () => $.settings.read({ key: "modelSettings" }),
    nameListText: () => $.fs.read(`${$.plugin.root}/mod/statusline/data/nerd-font-names.txt`),
    fontRecordText: () => fontRecordText($),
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
    // The read of the account facts makes these calls, one time each minute at most.
    tokenVariableSet: () => isTokenVariableSet($),
    // The draw gets only the answer of the login rule (DEC-157): the handle is dropped here.
    hasLogin: async () => isLogin(await $.session.authorize()),
    configText: () => configText($),
    accountData: () => sharedAccountData($),
    now: () => $.clock.now(),
    log: (text) => {
      $.ui.log(text, { to: "debug" });
    },
  };
}

/**
 * The `StatusLine` hook (R1): the tree of the pills while each gate of R1.2 holds, else
 * `next(e)`. An error of the mod goes to the debug log, and the hook gives `next(e)` (DEC-164).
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
 * The `AbovePrompt` hook (R15.5, DEC-183): the tree of the open dialog in the band above the
 * prompt, `bodyColumns` wide and in the first form that fits `maxRows`. While no dialog is open,
 * and while the dialog is in the pane, the hook gives `next(e)`. An error goes to the debug log,
 * and the hook then gives `next(e)` (DEC-164). The statusline has one dialog state, in the focus
 * state of this copy of the mod.
 * Only the terminal has `Image`, which draws the corners of the panel (R15.13), and only there a
 * key opens a dialog: on each other surface the hook gives `next(e)`.
 * Each draw of the band tells the focus of a collapse and of a survey (`isCollapsed` and
 * `hasSurvey` of the site). The dialog closes then, and the hook gives `next(e)`.
 */
export function drawStatuslineBand(
  $: EngineInterface,
  e: RenderInput<"AbovePrompt">,
  next: () => Promise<RenderElement>,
): RenderElement | Promise<RenderElement> {
  try {
    if (noteBand(drawState.focus, e.props)) {
      // The statusline draws again: the pill has the focus, and its hint row shows.
      repaint($);
    }
  } catch (error) {
    $.ui.log(`statusline band: ${String(error)}`, { to: "debug" });
  }
  if (drawState.focus.dialog === undefined || e.surface !== "terminal") {
    return next();
  }
  try {
    const { Box, Text, Image } = $.ui.resolve(e);
    const site = {
      place: "band",
      columns: e.props.bodyColumns,
      maxRows: e.props.maxRows,
    } as const;
    return dialogTree(drawState.focus, site, { Box, Text, Image }) ?? next();
  } catch (error) {
    $.ui.log(`statusline dialog: ${String(error)}`, { to: "debug" });
    return next();
  }
}

/** The mods API calls of the actions (R15.5 to R15.7). Each call is spelled at its call site. */
function actionCalls($: EngineInterface): ActionCalls {
  return {
    copy: (args) => $.ui.copy(args),
    // No `lasts`: the value is for this session only, and it stays through a reload of the mod.
    setSessionDirectoryCut: (value) => $.state.set(SESSION_DIRECTORY_CUT, value),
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

/**
 * Runs the actions of a key or of a dialog in their order (R15.6, R15.7): each call ends before
 * the next one starts (DEC-189). Then it draws the site again, so that a new value shows at
 * once. A failed action draws nothing and writes one line to the debug log (agent's choice 33),
 * and the next action runs. The focus hears each action whose call worked. It never rejects.
 */
async function runStatuslineActions($: EngineInterface, actions: readonly Action[]): Promise<void> {
  try {
    const calls = actionCalls($);
    for (const action of actions) {
      if (await runAction(calls, action)) {
        noteActionDone(drawState.focus, action);
      }
    }
  } catch (error) {
    $.ui.log(`statusline action: ${String(error)}`, { to: "debug" });
  }
  repaint($);
}

/**
 * The pane of the dialogs follows the focus state after a change that is no key (R15.5): the mod
 * closes the pane when its dialog closed. A key gives the pane call with its own actions. It
 * never throws: an error goes to the debug log.
 */
function followPane($: EngineInterface): void {
  try {
    const action = paneAction(drawState.focus);
    if (action !== undefined) {
      void runStatuslineActions($, [action]);
    }
  } catch (error) {
    $.ui.log(`statusline dialog pane: ${String(error)}`, { to: "debug" });
  }
}

/**
 * The `Pane` hook of the pane of the dialogs (R15.5, DEC-183): the tree of a dialog that opened
 * while the band could not show it, `bodyColumns` wide. A pane has no `maxRows`, so the dialog
 * takes its roomiest form. For another pane the hook gives `next(e)`. An error goes to the debug
 * log, and the hook then gives `next(e)` (DEC-164).
 * While the pane has no dialog to draw, the hook also gives `next(e)`, and the mod closes the
 * pane: a draw of the statusline that gives `next(e)` ends the focus and closes the dialog.
 */
export function drawStatuslinePane(
  $: EngineInterface,
  e: RenderInput<"Pane">,
  next: () => Promise<RenderElement>,
): RenderElement | Promise<RenderElement> {
  if (e.requestId !== DIALOG_PANE || e.surface !== "terminal") {
    return next();
  }
  try {
    const { Box, Text, Image } = $.ui.resolve(e);
    const site = {
      place: "pane",
      columns: e.props.bodyColumns,
      maxRows: PANE_MAX_ROWS,
    } as const;
    const tree = dialogTree(drawState.focus, site, { Box, Text, Image });
    if (tree !== undefined) {
      return tree;
    }
  } catch (error) {
    $.ui.log(`statusline dialog pane: ${String(error)}`, { to: "debug" });
  }
  followPane($);
  return next();
}

/**
 * A run of the command of the keyboard focus (R15.1): the focus starts on the directory pill, or
 * ends. While the mod does not draw, nothing changes (agent's choice 41).
 */
export function toggleStatuslineFocus($: EngineInterface): void {
  if (toggleFocus(drawState.focus)) {
    // The end of the focus closes an open dialog, and so the pane of a dialog.
    followPane($);
    repaint($);
  }
}

/**
 * The person closed a pane (`ui.close`): its ✕ mark, or Esc in a pane that has the keys. When
 * it is the pane of the dialogs, the dialog closes as Esc does (R15.5). A close that the mod
 * asked for has the origin `plugin`: the focus state has it already.
 */
export function noteStatuslinePaneClosed($: EngineInterface, e: PaneCloseInput): void {
  if (e.id !== DIALOG_PANE || e.origin.kind !== "person") {
    return;
  }
  if (notePaneClosed(drawState.focus)) {
    repaint($);
  }
}

/**
 * A key at the prompt (`ui.key`, R15.3): true when the mod takes the key, so that it does not go
 * on to the prompt. While the focus is off the mod takes no key. While a dialog is open, it gets
 * each key (R15.5). The actions of a hint key or of an applied dialog run beside the hook, so the
 * key is taken at once.
 */
export function takeStatuslineKey($: EngineInterface, e: UiKeyInput): boolean {
  const { taken, changed, actions } = focusKey(drawState.focus, e.key);
  if (actions !== undefined) {
    void runStatuslineActions($, actions);
  }
  if (changed) {
    repaint($);
  }
  return taken;
}

/** A `turn.step` of the model: its effort is the first source of the effort level (R2.3). */
export function noteStatuslineStep(step: TurnStep): void {
  noteTurnStep(drawState, step);
}

/** A draw of the `Welcome` site: its text names the effort before the first turn (R2.3). */
export function noteStatuslineWelcome(props: WelcomeProps): void {
  noteWelcome(drawState, props);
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
  options: OptionValues,
  context?: ContextReading,
): Promise<void> {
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
 * The answer to `session.compact` (R8.4): what `next(e)` gives, unchanged. After a compaction of
 * the main conversation the session-end message is ready again when critical comes again.
 * `precompute` installs nothing, and a skip leaves the conversation as it is. The token count is
 * read before the compaction: until the next answer the figures can stay those. An error of the
 * flag goes to the debug log. With a switch off it calls no API.
 */
export async function noteStatuslineCompaction(
  $: EngineInterface,
  e: SessionCompactInput,
  pass: () => Promise<SessionCompactResult>,
  options: OptionValues,
): Promise<SessionCompactResult> {
  if (!isSessionEndMessageOn(options) || e.agentId !== undefined || e.trigger === "precompute") {
    return pass();
  }
  const tokens = await contextTokens($);
  const result = await pass();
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

/** Whether this copy of the mod watches git files: it named some in `watchPaths`. */
let watchesGit = false;

/**
 * The answer to `classic.SessionStart` (R2.1): what `next(e)` gives, with `HEAD` and the markers
 * of the directory of the session added to `watchPaths`. Nothing is added while the option
 * `statusline` is off. An error goes to the debug log, and the answer of `next(e)` stays.
 */
export async function watchStatuslineGit(
  $: EngineInterface,
  options: OptionValues,
  pass: () => Promise<ClassicResultOf["classic.SessionStart"]>,
): Promise<ClassicResultOf["classic.SessionStart"]> {
  const result = await pass();
  if (!isStatuslineOn(options)) {
    return result;
  }
  try {
    const paths = await gitWatchPaths(drawCalls($), await $.session.cwd());
    if (paths.length === 0) {
      return result;
    }
    watchesGit = true;
    return { ...result, watchPaths: [...(result.watchPaths ?? []), ...paths] };
  } catch (error) {
    $.ui.log(`statusline watch: ${String(error)}`, { to: "debug" });
    return result;
  }
}

/**
 * A watched file changed (`classic.FileChanged`): the next draw reads git again, and the site
 * repaints now (R2.1). The path is not compared, because Claude Code can write it in another form;
 * a change of a file that another plugin watches costs one more read.
 */
export function noteStatuslineFileChanged($: EngineInterface): void {
  if (!watchesGit) {
    return;
  }
  forgetSlowFacts(drawState);
  $.ui.invalidate("ui.render");
}
