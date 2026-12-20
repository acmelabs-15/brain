// The form of a golden file of the default look check (SPEC-010 R13): the capture tool writes it,
// the test reads it. A row is a list of runs; each run is one text with its colors, or one icon,
// as one string, so that a reader can review a golden file line by line:
//
//   "<fg>|<bg>|<mark>|<text>"
//
// `fg` and `bg` are `#rrggbb` or empty. `mark` is empty, `dim` (dim text), or `icon` (the text is
// then the name of a Nerd Font icon, R13.3). In the file, each glyph of the font is an escape:
// the private-use codes, the Runic codes of the progress icon and the progress bar, and U+2800.

/** One cell, as the test compares it. */
export type GoldenCell = {
  readonly char: string;
  readonly fg?: string;
  readonly bg?: string;
  readonly dim?: true;
  /** The name of the icon, on an icon cell; `char` is then empty. */
  readonly icon?: string;
};

/** The git facts of the working folder after the setup: what the mod gets from `$.vcs.detect`. */
export type GitFacts = {
  /** The branch, or `null` on a detached HEAD. */
  readonly branch: string | null;
  /** The full commit id of HEAD. */
  readonly revision: string;
  /** The markers of an unfinished operation that exist in the git dir. */
  readonly markers: readonly string[];
  /** The branch that git saved for a rebase or a bisect. */
  readonly savedHead?: string;
  /** The folder is a linked worktree. */
  readonly worktree: boolean;
  /** The name of the folder of the main working tree. */
  readonly mainFolder: string;
  /** The URL of `origin`. */
  readonly remote: string;
};

/** One golden file. */
export type GoldenFile = {
  readonly id: string;
  /** `STATUSLINE_COLUMNS` of the run. */
  readonly columns: number;
  /** The SHA-256 of the script that made the cells. */
  readonly scriptSha256: string;
  readonly git?: GitFacts;
  /** The rows of the output, as runs. */
  readonly rows: readonly (readonly string[])[];
};

const MARKS = ["", "dim", "icon"] as const;

function markOf(cell: GoldenCell): (typeof MARKS)[number] {
  if (cell.icon !== undefined) {
    return "icon";
  }
  return cell.dim === true ? "dim" : "";
}

/** The runs of a row: neighbour cells with the same colors join into one run. */
export function encodeRow(cells: readonly GoldenCell[]): string[] {
  const runs: { cell: GoldenCell; text: string }[] = [];
  for (const cell of cells) {
    const last = runs.at(-1);
    const joins =
      last !== undefined &&
      cell.icon === undefined &&
      last.cell.icon === undefined &&
      last.cell.fg === cell.fg &&
      last.cell.bg === cell.bg &&
      last.cell.dim === cell.dim;
    if (joins) {
      last.text += cell.char;
    } else {
      runs.push({ cell, text: cell.icon ?? cell.char });
    }
  }
  return runs.map(({ cell, text }) => `${cell.fg ?? ""}|${cell.bg ?? ""}|${markOf(cell)}|${text}`);
}

/** The cells of a row of a golden file. */
export function decodeRow(runs: readonly string[]): GoldenCell[] {
  return runs.flatMap((run): GoldenCell[] => {
    const [fg = "", bg = "", mark = "", ...rest] = run.split("|");
    const text = rest.join("|");
    if (!(MARKS as readonly string[]).includes(mark)) {
      throw new Error(`a golden run with an unknown mark: ${run}`);
    }
    const colors = { ...(fg === "" ? {} : { fg }), ...(bg === "" ? {} : { bg }) };
    if (mark === "icon") {
      return [{ char: "", icon: text, ...colors }];
    }
    return [...text].map((char) => ({
      char,
      ...colors,
      ...(mark === "dim" ? { dim: true as const } : {}),
    }));
  });
}

/**
 * The codes of the script's glyphs, which the statusline font draws (`statusline.ts`, lines
 * 270-286 and 378-379). The test and this file share them.
 */
export const GLYPH = {
  leftEnd: 0xe0_b6,
  rightEnd: 0xe0_b4,
  dividerClose: 0xe0_d6,
  /** The empty row: U+2800 draws as empty, but Claude Code does not trim it. */
  spacer: 0x28_00,
  /** The first and last Runic code of the progress icon and the progress bar. */
  progressFirst: 0x16_a0,
  progressLast: 0x16_df,
  /** The four pieces of the progress bar, by their round ends. */
  progressBarLeft: 0x16_d8,
  progressBarMid: 0x16_d9,
  progressBarRight: 0x16_da,
  progressBarBoth: 0x16_db,
} as const;

/**
 * A glyph of the font or the empty row's spacer, which the file writes as an escape: U+2800, the
 * Runic codes of the progress icon and the progress bar, and the private-use area of the round
 * ends and the dividers.
 */
function isFontGlyph(code: number): boolean {
  return (
    code === GLYPH.spacer ||
    (code >= GLYPH.progressFirst && code <= GLYPH.progressLast) ||
    (code >= 0xe0_00 && code <= 0xf8_ff)
  );
}

/** The text of a golden file, with each font glyph as an escape. */
export function goldenText(file: GoldenFile): string {
  const json = [...JSON.stringify(file, null, 2)]
    .map((char) => {
      const code = char.codePointAt(0) ?? 0;
      return isFontGlyph(code) ? `\\u${code.toString(16).padStart(4, "0")}` : char;
    })
    .join("");
  return `${json}\n`;
}
