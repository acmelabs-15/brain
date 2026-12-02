/**
 * The focus key of the statusline setup (SPEC-010 R11.8, DEC-186). A mod cannot declare a key
 * binding (RES-301 point 7), so the setup writes one binding into keybindings.json of the config
 * folder of Claude Code: "ctrl+x s": "command:statusline-focus" in the Chat context. The setup in
 * skills/setup-brain starts this script only after the person says yes.
 *
 * The form of the file, from https://code.claude.com/docs/en/keybindings.md (read 2026-12-02): an
 * object with a `bindings` list. Each block of the list has a `context` and a `bindings` map from
 * keys to an action, or to null for no action. "command:<name>" in a Chat block runs /<name>.
 */
import { readIfPresent } from "../../lib/files";
import { stamp, writeWithBackup } from "./write";

/** One binding of a keybindings file. `keys` is the text of the file. */
export type Binding = { context: string; keys: string; action: unknown };

export type BindResult = {
  result: "written" | "unchanged" | "would-write";
  file: string;
  /** The copy of the old file, or null when nothing was written or there was no old file. */
  backup: string | null;
  /** The binding of the setup. */
  binding: Binding;
  other: Binding[];
  notChanged: Binding[];
  /** True when the write changes more of the file than the binding: its indent or its line ends. */
  reformatted: boolean;
};
export type WriteOptions = { dryRun?: boolean; now?: Date };

/** The context of the prompt, where the focus key works. */
const CONTEXT = "Chat";
export const FOCUS_KEYS = "ctrl+x s";
/** The command that the mod registers (R15.1). */
export const FOCUS_ACTION = "command:statusline-focus";
const FOCUS_BINDING: Binding = { context: CONTEXT, keys: FOCUS_KEYS, action: FOCUS_ACTION };

type JsonObject = Record<string, unknown>;
/** A block of the `bindings` list. */
type Block = JsonObject & { bindings: JsonObject };
type Keybindings = { text: string | null; root: JsonObject; blocks: Block[] };

/** The content of the keybindings file; no block when the file is absent. */
async function readKeybindings(file: string): Promise<Keybindings> {
  const text = await readIfPresent(file);
  if (text === null) {
    return { text, root: {}, blocks: [] };
  }
  const root = JSON.parse(text) as JsonObject;
  return { text, root, blocks: (root.bindings ?? []) as Block[] };
}

/** The text of `value` in the indent and the end of line of `like`. */
function jsonText(value: JsonObject, like: string | null): string {
  const indent = like?.match(/\n(?<indent>[ \t]+)"/u)?.groups?.indent ?? "  ";
  const end = like === null || like.endsWith("\n") ? "\n" : "";
  return JSON.stringify(value, null, indent) + end;
}

function hasFocusKey(block: Block): boolean {
  return block.context === CONTEXT && block.bindings[FOCUS_KEYS] === FOCUS_ACTION;
}

/**
 * The blocks with the binding of the setup: at the end of the first Chat block, or in a new Chat
 * block at the end of the list when there is none.
 */
function withFocusKey(blocks: Block[]): Block[] {
  const index = blocks.findIndex((block) => block.context === CONTEXT);
  const chat = blocks[index];
  if (!chat) {
    return [...blocks, { context: CONTEXT, bindings: { [FOCUS_KEYS]: FOCUS_ACTION } }];
  }
  return blocks.with(index, {
    ...chat,
    bindings: { ...chat.bindings, [FOCUS_KEYS]: FOCUS_ACTION },
  });
}

/**
 * Writes the binding of the focus key into `file`, or with dryRun only answers what it would do.
 * Each other key and value and the key order stay.
 */
export async function bindFocusKey(file: string, options: WriteOptions = {}): Promise<BindResult> {
  const { text, root, blocks } = await readKeybindings(file);
  const answer = {
    file,
    backup: null,
    binding: FOCUS_BINDING,
    other: [],
    notChanged: [],
    reformatted: false,
  };
  if (blocks.some(hasFocusKey)) {
    return { ...answer, result: "unchanged" };
  }
  const reformatted = text !== null && jsonText(root, text) !== text;
  if (options.dryRun) {
    return { ...answer, reformatted, result: "would-write" };
  }
  const time = stamp(options.now ?? new Date());
  const next = jsonText({ ...root, bindings: withFocusKey(blocks) }, text);
  const backup = await writeWithBackup(file, next, {
    backupOf: (target) => `${target}.before-brain-${time}`,
  });
  return { ...answer, reformatted, result: "written", backup };
}
