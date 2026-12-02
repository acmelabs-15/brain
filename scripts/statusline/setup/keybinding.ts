/**
 * The focus key of the statusline setup (SPEC-010 R11.8, DEC-186). A mod cannot declare a key
 * binding (RES-301 point 7), so the setup writes one binding into keybindings.json of the config
 * folder of Claude Code: "ctrl+x s": "command:statusline-focus" in the Chat context. The setup in
 * skills/setup-brain starts a write only after the person says yes.
 *
 *   bun scripts/statusline/setup/keybinding.ts bind [--replace] [--dry-run]
 *   bun scripts/statusline/setup/keybinding.ts unbind [--dry-run]
 *
 * The config folder is CLAUDE_CONFIG_DIR, else ~/.claude, as in settings.ts. Claude Code reads
 * keybindings.json from that folder (RES-301, run k1).
 *
 * The form of the file, from https://code.claude.com/docs/en/keybindings.md (read 2026-12-02): an
 * object with a `bindings` list. Each block of the list has a `context` and a `bindings` map from
 * keys to an action, or to null for no action. "command:<name>" in a Chat block runs /<name>.
 *
 * Each command prints one JSON answer:
 *   bind    { result: "written" | "unchanged" | "would-write" | "bound-to-other", file, backup,
 *             binding, other, notChanged, reformatted }
 *   unbind  { result: "written" | "unchanged" | "would-write", file, backup, removed, fileRemoved,
 *             reformatted }
 * With --dry-run a command writes nothing and answers what the write would do; the setup asks the
 * person with that answer. bind answers "bound-to-other" and writes nothing when the Chat context
 * binds the keys to another action; `other` names each such binding, and only --replace changes
 * it. unbind is the branch "turn it off": it removes only the binding of the setup.
 *
 * Before a write the script copies the old file to <file>.before-brain-<time>. Exit 0 for
 * "written", "unchanged" and "would-write"; exit 1 for "bound-to-other" and for result "error" (a
 * file that the script cannot read), with nothing written; exit 2 for a usage error.
 */
import { constants, copyFile, lstat, readFile, rm } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

import { stamp, writeWithBackup } from "./write";

/** One binding of a keybindings file. `keys` is the text of the file. */
export type Binding = { context: string; keys: string; action: unknown };

export type BindResult = {
  /**
   * "bound-to-other": the Chat context binds the keys to another action, and the write did not get
   * `replace`. Nothing is written.
   */
  result: "written" | "unchanged" | "would-write" | "bound-to-other";
  file: string;
  /** The copy of the old file, or null when nothing was written or there was no old file. */
  backup: string | null;
  /** The binding of the setup. */
  binding: Binding;
  /**
   * Each binding of the keys to another action in the Chat context. A write with `replace` puts
   * the binding of the setup in the place of the first one and removes the rest.
   */
  other: Binding[];
  /**
   * Each binding that a write leaves as it is, and that the person must know of: the keys in
   * another context, and ctrl+x alone. Claude Code keeps the first key of a chord for the chord,
   * so a binding of ctrl+x alone stops where the chord is active.
   */
  notChanged: Binding[];
  /**
   * True when the write changes more of the file than the binding. The write keeps the indent and
   * the end of the file. It changes each other form to the form of JSON.stringify, and JSON puts a
   * key that is a whole number, such as "1", before the other keys of its block.
   */
  reformatted: boolean;
};
export type UnbindResult = {
  result: "written" | "unchanged" | "would-write";
  file: string;
  /** The copy of the old file, or null when nothing was written. */
  backup: string | null;
  /** Each binding that the write takes out: the keys to the focus command in the Chat context. */
  removed: Binding[];
  /** True when the write removes the file, because it held nothing but the binding of the setup. */
  fileRemoved: boolean;
  /** True when the write changes more of the file than the binding, as in BindResult. */
  reformatted: boolean;
};
export type WriteOptions = { dryRun?: boolean; now?: Date };

/** The context of the prompt, where the focus key works. */
const CONTEXT = "Chat";
export const FOCUS_KEYS = "ctrl+x s";
/** The first key of the chord. */
const FIRST_KEY = "ctrl+x";
/** The command that the mod registers (R15.1). */
export const FOCUS_ACTION = "command:statusline-focus";
const FOCUS_BINDING: Binding = { context: CONTEXT, keys: FOCUS_KEYS, action: FOCUS_ACTION };

type JsonObject = Record<string, unknown>;
/** An action of a binding; null takes the keys from each action. */
type Action = string | null;
/** A block of the `bindings` list, in the form of the docs. It can have more keys. */
type Block = JsonObject & { context: string; bindings: Record<string, Action> };
type Keybindings = { text: string | null; root: JsonObject; blocks: Block[] };

/** A keybindings file that the script cannot read as the docs give it. The script writes nothing. */
export class KeybindingsError extends Error {
  override name = "KeybindingsError";

  constructor(file: string, problem: string) {
    super(`${file}: ${problem}`);
  }
}

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAction(value: unknown): value is Action {
  return typeof value === "string" || value === null;
}

function isBlock(value: unknown): value is Block {
  return (
    isObject(value) &&
    typeof value.context === "string" &&
    isObject(value.bindings) &&
    Object.values(value.bindings).every(isAction)
  );
}

/**
 * The bytes of the keybindings file, or null when there is none. Only a path that does not exist
 * counts as absent (ENOENT). Each other refusal of the read stops the script, so that a write
 * does not replace a file that the script did not read (agent's choice 50): no permission on the
 * file or on its folder, a sandbox that refuses the read, or a folder at the path.
 */
async function readBytes(file: string): Promise<Uint8Array | null> {
  try {
    return await readFile(file);
  } catch (error) {
    const { code, message } = error as NodeJS.ErrnoException;
    if (code === "ENOENT") {
      return null;
    }
    throw new KeybindingsError(file, `cannot be read (${code ?? message})`);
  }
}

/**
 * The text of the keybindings file, or null when there is none. The script compares and writes
 * text, so it reads only a file whose text gives back each byte: a byte that is not valid UTF-8,
 * or a byte order mark at the start, stops the script.
 */
async function readText(file: string): Promise<string | null> {
  const bytes = await readBytes(file);
  if (bytes === null) {
    return null;
  }
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new KeybindingsError(file, "is not UTF-8 text: it has a byte that is not valid UTF-8");
  }
  if (text.startsWith("\uFEFF")) {
    throw new KeybindingsError(
      file,
      "starts with a byte order mark. The setup reads plain JSON with no such mark",
    );
  }
  return text;
}

/**
 * The content of the keybindings file; no block when the file is absent. A file that is not plain
 * UTF-8 text, is empty, is not plain JSON, or has another form than the docs give stops the
 * script, so that no byte of the person is lost.
 */
async function readKeybindings(file: string): Promise<Keybindings> {
  const text = await readText(file);
  if (text === null) {
    return { text, root: {}, blocks: [] };
  }
  if (text.trim() === "") {
    throw new KeybindingsError(file, "is empty, so it is not a JSON object");
  }
  let root: unknown;
  try {
    root = JSON.parse(text);
  } catch (error) {
    const reason = (error as Error).message;
    throw new KeybindingsError(
      file,
      `not valid JSON (${reason}). The setup reads plain JSON only: no comment, and no comma after the last entry`,
    );
  }
  if (!isObject(root)) {
    throw new KeybindingsError(file, "is not a JSON object");
  }
  // JSON has no undefined, so only an absent `bindings` key gives it. A null is another form.
  const blocks = root.bindings === undefined ? [] : root.bindings;
  if (!Array.isArray(blocks) || !blocks.every(isBlock)) {
    throw new KeybindingsError(
      file,
      "`bindings` is not a list of blocks that each have a `context` text and a `bindings` object from keys to an action text or null",
    );
  }
  return { text, root, blocks };
}

/** The path of the copy of the old file, for a write at `now`. */
function copyPath(now: Date = new Date()): (target: string) => string {
  return (target) => `${target}.before-brain-${stamp(now)}`;
}

/** The text of `value` in the indent and the end of line of `like`. */
function jsonText(value: JsonObject, like: string | null): string {
  const indent = like?.match(/\n(?<indent>[ \t]+)"/u)?.groups?.indent ?? "  ";
  const end = like === null || like.endsWith("\n") ? "\n" : "";
  return JSON.stringify(value, null, indent) + end;
}

/**
 * The keys of a binding in one spelling: lower case, one space between two keystrokes, and
 * "control" as "ctrl". Claude Code reads key names with no regard to case, and "ctrl" or "control"
 * for the Control key (keybindings.md, "Keystroke syntax").
 */
function spelling(keys: string): string {
  return keys
    .trim()
    .toLowerCase()
    .split(/\s+/u)
    .map((keystroke) => keystroke.replace(/^control\+/u, "ctrl+"))
    .join(" ");
}

function isFocusKeys(keys: string): boolean {
  return spelling(keys) === FOCUS_KEYS;
}

type Found = { own: Binding[]; other: Binding[]; notChanged: Binding[] };

/** The bindings of the file that have to do with the focus key, in the order of the file. */
function findBindings(blocks: Block[]): Found {
  const found: Found = { own: [], other: [], notChanged: [] };
  for (const block of blocks) {
    const { context } = block;
    for (const [keys, action] of Object.entries(block.bindings)) {
      const binding = { context, keys, action };
      if (isFocusKeys(keys) && context === CONTEXT) {
        (action === FOCUS_ACTION ? found.own : found.other).push(binding);
      } else if (isFocusKeys(keys) || spelling(keys) === FIRST_KEY) {
        found.notChanged.push(binding);
      }
    }
  }
  return found;
}

/**
 * The blocks with the binding of the setup and with no binding of the keys to another action in
 * the Chat context. The binding goes to the place of the first such binding. With none, it goes
 * to the end of the first Chat block, or into a new Chat block at the end of the list.
 */
function withFocusKey(blocks: Block[]): Block[] {
  let placed = false;
  const next = blocks.map((block) => {
    if (block.context !== CONTEXT) {
      return block;
    }
    const kept: [string, Action][] = [];
    for (const [keys, action] of Object.entries(block.bindings)) {
      if (!isFocusKeys(keys)) {
        kept.push([keys, action]);
      } else if (!placed) {
        kept.push([FOCUS_KEYS, FOCUS_ACTION]);
        placed = true;
      }
    }
    return { ...block, bindings: Object.fromEntries(kept) };
  });
  if (placed) {
    return next;
  }
  const index = next.findIndex((block) => block.context === CONTEXT);
  const chat = next[index];
  if (!chat) {
    return [...next, { context: CONTEXT, bindings: { [FOCUS_KEYS]: FOCUS_ACTION } }];
  }
  return next.with(index, { ...chat, bindings: { ...chat.bindings, [FOCUS_KEYS]: FOCUS_ACTION } });
}

/**
 * Writes the binding of the focus key into `file`, or with dryRun only answers what it would do.
 * A binding of the keys to another action stops the write; with `replace` the write changes it.
 * Each other key and value and the key order stay.
 */
export async function bindFocusKey(
  file: string,
  options: WriteOptions & { replace?: boolean } = {},
): Promise<BindResult> {
  const { text, root, blocks } = await readKeybindings(file);
  const { own, other, notChanged } = findBindings(blocks);
  const answer = {
    file,
    backup: null,
    binding: FOCUS_BINDING,
    other,
    notChanged,
    reformatted: false,
  };
  if (other.length > 0 && !options.replace) {
    return { ...answer, result: "bound-to-other" };
  }
  if (own.length > 0 && other.length === 0) {
    return { ...answer, result: "unchanged" };
  }
  const reformatted = text !== null && jsonText(root, text) !== text;
  if (options.dryRun) {
    return { ...answer, reformatted, result: "would-write" };
  }
  const next = jsonText({ ...root, bindings: withFocusKey(blocks) }, text);
  const backup = await writeWithBackup(file, next, { backupOf: copyPath(options.now) });
  return { ...answer, reformatted, result: "written", backup };
}

function isOwnBinding(keys: string, action: unknown): boolean {
  return isFocusKeys(keys) && action === FOCUS_ACTION;
}

/**
 * The blocks with no binding of the setup. A Chat block that held only that binding goes with it,
 * because the setup made it. A block with one more key than `context` and `bindings` stays.
 */
function withoutFocusKey(blocks: Block[]): Block[] {
  return blocks.flatMap((block) => {
    const all = Object.entries(block.bindings);
    const kept = all.filter(([keys, action]) => !isOwnBinding(keys, action));
    if (block.context !== CONTEXT || kept.length === all.length) {
      return [block];
    }
    const onlyTheBinding = kept.length === 0 && Object.keys(block).length === 2;
    return onlyTheBinding ? [] : [{ ...block, bindings: Object.fromEntries(kept) }];
  });
}

/**
 * The branch "turn it off": removes the binding of the setup from `file`, or with dryRun only
 * answers what it would do. It removes no binding of the keys to another action, and no binding
 * in another context. A file that then holds nothing but an empty `bindings` list is the file that
 * the setup made, so it goes too. A symlink stays, and its target gets the empty list.
 */
export async function unbindFocusKey(
  file: string,
  options: WriteOptions = {},
): Promise<UnbindResult> {
  const { text, root, blocks } = await readKeybindings(file);
  const { own } = findBindings(blocks);
  const answer = { file, backup: null, removed: own, fileRemoved: false, reformatted: false };
  if (own.length === 0) {
    return { ...answer, result: "unchanged" };
  }
  const next = withoutFocusKey(blocks);
  const found = await lstat(file);
  const fileRemoved =
    next.length === 0 && Object.keys(root).length === 1 && !found.isSymbolicLink();
  const reformatted = !fileRemoved && jsonText(root, text) !== text;
  if (options.dryRun) {
    return { ...answer, fileRemoved, reformatted, result: "would-write" };
  }
  const backupOf = copyPath(options.now);
  if (fileRemoved) {
    const backup = backupOf(file);
    await copyFile(file, backup, constants.COPYFILE_EXCL);
    await rm(file);
    return { ...answer, fileRemoved, result: "written", backup };
  }
  const backup = await writeWithBackup(file, jsonText({ ...root, bindings: next }, text), {
    backupOf,
  });
  return { ...answer, reformatted, result: "written", backup };
}

/** The keybindings file of this machine and process: in CLAUDE_CONFIG_DIR, else in ~/.claude. */
export function keybindingsFile(env: Record<string, string | undefined> = process.env): string {
  return path.join(env.CLAUDE_CONFIG_DIR || path.join(homedir(), ".claude"), "keybindings.json");
}

const USAGE =
  "bun scripts/statusline/setup/keybinding.ts bind [--replace] [--dry-run] | unbind [--dry-run]";

/** The flags that each command takes. */
const FLAGS: Record<string, string[]> = {
  bind: ["--replace", "--dry-run"],
  unbind: ["--dry-run"],
};

/** Runs one command, prints its JSON answer and gives the exit code. */
export async function main(argv: string[], file: string = keybindingsFile()): Promise<number> {
  const [command = "", ...flags] = argv;
  const known = Object.hasOwn(FLAGS, command) ? FLAGS[command] : undefined;
  const unknownFlag = flags.find((flag) => !known?.includes(flag));
  if (!known || unknownFlag !== undefined) {
    const message = known ? `unknown flag: ${unknownFlag}` : `unknown command: ${command}`;
    console.log(JSON.stringify({ result: "usage", message, usage: USAGE }));
    return 2;
  }
  const dryRun = flags.includes("--dry-run");
  try {
    const answer =
      command === "bind"
        ? await bindFocusKey(file, { replace: flags.includes("--replace"), dryRun })
        : await unbindFocusKey(file, { dryRun });
    console.log(JSON.stringify(answer, null, 2));
    return answer.result === "bound-to-other" ? 1 : 0;
  } catch (error) {
    const { message } = error as Error;
    console.log(JSON.stringify({ result: "error", file, message }, null, 2));
    return 1;
  }
}

if (import.meta.main) {
  process.exit(await main(process.argv.slice(2)));
}
