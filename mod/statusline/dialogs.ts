// The dialogs of the statusline (SPEC-010 R15.5 to R15.7; DEC-183, DEC-186, DEC-187): the dialog
// that is open with the pill that owns it, its keys, its actions as plain data, and its props for
// `Dialog` of `mod/ui`. The frozen prototype is the reference for each rule here (DEC-185;
// RES-303, "Dialog", "Select" and "Keys, actions and hint words").
//
// One dialog is open at most. `focus.ts` keeps it in the focus state, opens it with Enter on a
// focused pill, and gives it each key while it is open. `api.ts` draws its tree at the
// `AbovePrompt` site and runs its actions.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { Elements } from "../ui/cells";
import { Dialog } from "../ui/dialog";
import type { DialogProps } from "../ui/dialog";
import { itemAfter } from "../ui/select";
import type { SelectItem } from "../ui/select";
import type { Action } from "./actions";
import { limitNoCellRuns, printable } from "./cut";
import type { FocusFacts, FocusStop } from "./focus";
import { lastName } from "./pills-left";

/**
 * The dialog that is open, with the pill that owns it: Esc closes the dialog, and that pill has
 * the focus again (R15.5). The Model dialog of R15.7 is one more member of this type.
 */
export type DialogState = {
  /** The Directory dialog (R15.6): one single select with three items. */
  readonly kind: "directory";
  readonly pill: "directory";
  /** The index of the chosen item. */
  readonly chosen: number;
};

/**
 * The dialog that Enter opens on a focused pill (R15.5), as it opens: the first item of the
 * Directory dialog is chosen. `undefined` for a pill with no dialog.
 */
export function dialogOf(pill: FocusStop): DialogState | undefined {
  return pill === "directory" ? { kind: "directory", pill, chosen: 0 } : undefined;
}

/** One item of the Directory dialog: its texts, and the action that Enter runs for it. */
type DirectoryItem = SelectItem & { readonly action: Action };

/** The platforms where the Directory dialog has its Linux items; `wsl` is Linux under Windows. */
const LINUX_PLATFORMS: ReadonlySet<string | undefined> = new Set(["linux", "wsl"]);

/**
 * The items of the Directory dialog with their actions (R15.6; RES-303, "Select" and "The calls
 * each action makes"). No shell runs: each program gets the path of the directory as one argument.
 * On Linux the first item names the file manager and runs `xdg-open`, and Open in Cursor runs
 * `cursor` (agent's choice 32). Each other platform gets the items of macOS, the reference.
 */
function directoryItems(facts: FocusFacts): readonly DirectoryItem[] {
  const { directory, platform } = facts;
  const isLinux = LINUX_PLATFORMS.has(platform);
  return [
    isLinux
      ? {
          title: "Open in file manager",
          description: "Shows the directory in the file manager.",
          action: { call: "process.run", argv: ["xdg-open", directory] },
        }
      : {
          title: "Open in Finder",
          description: "Shows the directory in a new Finder window.",
          action: { call: "process.run", argv: ["/usr/bin/open", directory] },
        },
    {
      title: "Open in Cursor",
      description: "Opens the directory as a project in Cursor.",
      action: {
        call: "process.run",
        argv: isLinux ? ["cursor", directory] : ["/usr/bin/open", "-a", "Cursor", directory],
      },
    },
    {
      title: "Copy path",
      description: "Puts the full path of the directory on the clipboard.",
      action: { call: "ui.copy", text: directory },
    },
  ];
}

/** What a key does in an open dialog (R15.5). The dialog takes each key. */
export type DialogKeyResult =
  /** The dialog stays open. `dialog` is the same object when the key changed nothing. */
  | { readonly dialog: DialogState }
  /** Esc closed the dialog: the pill that owns it has the focus again. */
  | { readonly closed: "back-to-pill" }
  /**
   * Enter applied the dialog and closed it: the focus ends, and the prompt has the keys again.
   * `actions` are the calls of the dialog in their order, which `api.ts` runs.
   */
  | { readonly closed: "applied"; readonly actions: readonly Action[] };

/**
 * The actions of an applied dialog, in the order of their calls (R15.6; RES-303, "The calls each
 * action makes"). The Directory dialog gives the one action of its chosen item.
 */
function appliedActions(dialog: DialogState, facts: FocusFacts): Action[] {
  const item = directoryItems(facts)[dialog.chosen];
  return item === undefined ? [] : [item.action];
}

/**
 * A key in an open dialog, as `ui.key` names it, in lower case (R15.5, R15.6; RES-303, "Keys,
 * actions and hint words"). Enter applies the dialog with no confirmation, and Esc closes it. In
 * the Directory dialog, Up and Down move the chosen item and stop at the ends. Each other key
 * does nothing: the dialog takes each key while it is open.
 */
export function dialogKey(dialog: DialogState, key: string, facts: FocusFacts): DialogKeyResult {
  if (key === "escape") {
    return { closed: "back-to-pill" };
  }
  if (key === "return") {
    return { closed: "applied", actions: appliedActions(dialog, facts) };
  }
  if (key === "up" || key === "down") {
    const chosen = itemAfter(dialog.chosen, directoryItems(facts).length, key);
    return { dialog: chosen === dialog.chosen ? dialog : { ...dialog, chosen } };
  }
  return { dialog };
}

/** The size of the site where a dialog draws: `bodyColumns` and `maxRows` of the band (R15.5). */
export type DialogSite = { readonly columns: number; readonly maxRows: number };

/**
 * The props of a dialog for `Dialog` of `mod/ui` at a site (R15.5, R15.6). The name of the
 * directory in the description has no character that acts on the terminal.
 */
export function dialogProps(dialog: DialogState, facts: FocusFacts, site: DialogSite): DialogProps {
  const name = printable(limitNoCellRuns(lastName(facts.directory)));
  return {
    title: "Directory",
    description: `The directory ${name} of this session: open it or copy its path.`,
    hints: ["move", "apply", "close"],
    children: [
      {
        type: "select",
        form: "single",
        chosen: dialog.chosen,
        items: directoryItems(facts).map(({ title, description }) => ({ title, description })),
      },
    ],
    columns: site.columns,
    maxRows: site.maxRows,
  };
}

/**
 * The tree of the open dialog at a site, in the first form that fits it (R15.5), or `undefined`
 * while no dialog is open. The band and the pane both draw the dialog with this function; `focus`
 * is the focus state of the mod.
 */
export function dialogTree<Tree>(
  focus: { readonly dialog?: DialogState; readonly facts?: FocusFacts },
  site: DialogSite,
  elements: Elements<Tree>,
): Tree | undefined {
  const { dialog, facts } = focus;
  return dialog === undefined || facts === undefined
    ? undefined
    : Dialog(dialogProps(dialog, facts, site), elements);
}
