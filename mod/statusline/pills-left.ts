// The left group of the statusline (SPEC-010 R2): the directory pill, the repo pill and the model
// pill, built from plain inputs into the shared form of `pill.ts`. The parts and the segments are
// the ones of `~/.claude/statusline.ts` (DEC-135, DEC-166); an option only permits a part, and the
// logic of a pill decides if it shows. `api.ts` fills `LeftGroupInput`; the layout of task 13
// turns the pills into cells.
// Mod code: no `node:`, no `Bun`, no mods API (RES-288).
import type { NameList } from "./icons";
import { statuslineOptions } from "./options";
import { pillColors } from "./pill";
import type { IconPart, LabelPart, Part, PillOf } from "./pill";
import { iconValue } from "./values";
import type { IconValue, OptionValues } from "./values";

/** All inputs of the left group, as `api.ts` reads them at a tick. */
export type LeftGroupInput = {
  /** `$.session.cwd()`: the directory that the session works in. */
  readonly directory: string;
  /** The options of the statusline, as `register(on, options)` gives them. */
  readonly options: OptionValues;
  /** The name list of Nerd Fonts (R5.2). */
  readonly names: NameList;
  /** The record of the font build (R10.6); absent: each code counts as present (R5.4). */
  readonly fontCodes?: ReadonlySet<number>;
};

/** The value of a pick option; a value out of its list gives the default (DEC-134). */
function pickValue(options: OptionValues, key: string): string {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "pick") {
    throw new Error(`${key} is not a pick option of the statusline`);
  }
  const value = options[key];
  return typeof value === "string" && option.values.includes(value) ? value : option.default;
}

const isOn = (options: OptionValues, key: string): boolean => pickValue(options, key) === "on";

/**
 * The label part of a label option: its text with no space at the start or end. `none` gives no
 * label; a value that is not a text, or an empty text, gives the default of the option.
 */
function labelPart(options: OptionValues, key: string): LabelPart | undefined {
  const option = statuslineOptions.find((row) => row.key === key);
  if (option?.kind !== "text" || option.values.includes("name")) {
    throw new Error(`${key} is not a label option of the statusline`);
  }
  const value = options[key];
  const text = typeof value === "string" && value.trim() !== "" ? value.trim() : option.default;
  return text === "none" ? undefined : { kind: "label", text };
}

function icon(input: LeftGroupInput, key: string): IconValue {
  return iconValue(input.options, key, input.names, input.fontCodes);
}

/** The parts in the order of the screen, with each absent part left out. */
function parts(...list: readonly (Part | undefined)[]): Part[] {
  return list.filter((part): part is Part => part !== undefined);
}

/** An icon value that is a copy, or none: the value of an option with no `progress` and no `host`. */
function plainIcon(value: IconValue): IconPart | undefined {
  return value.kind === "icon" ? value : undefined;
}

/** The name of a path: its last part, or the path itself when it has none (the script's `dirName`). */
function lastName(path: string): string {
  return path.split("/").findLast((name) => name !== "") ?? path;
}

/**
 * The directory pill: its icon, its label and the name of the directory. With no directory there
 * is no pill, as in the script.
 */
export function directoryPill(input: LeftGroupInput): PillOf<"directory"> | undefined {
  if (!isOn(input.options, "statuslineDirectory") || input.directory === "") {
    return undefined;
  }
  return {
    id: "directory",
    colors: pillColors.good,
    parts: parts(
      plainIcon(icon(input, "statuslineDirectoryIcon")),
      labelPart(input.options, "statuslineDirectoryLabel"),
      { kind: "text", text: lastName(input.directory), cut: "directory" },
    ),
    segments: [],
  };
}
