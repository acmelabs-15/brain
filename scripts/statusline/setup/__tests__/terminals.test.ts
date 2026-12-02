import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  chmod,
  lstat,
  mkdir,
  mkdtemp,
  readdir,
  realpath,
  rm,
  stat,
  symlink,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { writeTerminalConfig } from "../terminals";

// Each test has a throwaway folder. No test reads or writes a real terminal config.
let work: string;

beforeEach(async () => {
  work = await realpath(await mkdtemp(path.join(tmpdir(), "brain-statusline-terminals-")));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

const firstWrite = new Date("2026-12-01T10:00:00.000Z");
const secondWrite = new Date("2026-12-01T11:00:00.000Z");

/** The form of a Ghostty config with the lines of the font "Statusline Bar 18". */
const ghosttyBefore = `theme = One Dark Two
font-family = "GoogleSansCode Nerd Font Mono"
font-size = 16

keybind = global:cmd+grave_accent=toggle_quick_terminal
font-codepoint-map = U+EE00-U+EE05=FiraCode Nerd Font
font-codepoint-map = U+100000-U+10001F=Statusline Bar 18
font-codepoint-map = U+E0D6-U+E0D7=Statusline Bar 18
font-codepoint-map = U+16A0-U+16DF=Statusline Bar 7
`;

const ghosttyAfter = `theme = One Dark Two
font-family = "GoogleSansCode Nerd Font Mono"
font-size = 16

keybind = global:cmd+grave_accent=toggle_quick_terminal
font-codepoint-map = U+EE00-U+EE05=FiraCode Nerd Font

# brain statusline: start. The statusline setup of the brain plugin writes these lines.
font-codepoint-map = U+16A0-U+16DF=Brain
font-codepoint-map = U+E0D6-U+E0D7=Brain
font-codepoint-map = U+100000-U+10FFFF=Brain
font-codepoint-map = U+1400-U+167F=Brain
font-codepoint-map = U+2C00-U+2C5F=Brain
font-codepoint-map = U+2C80-U+2C85=Brain
font-codepoint-map = U+A640-U+A666=Brain
# brain statusline: end
`;

const kittyBefore = `font_family GoogleSansCode Nerd Font Mono
font_size 16.0
symbol_map U+E0A0-U+E0A3,U+E0C0-U+E0C7 PowerlineSymbols
symbol_map U+16A0-U+16DF,U+E0D6-U+E0D7,U+100000-U+10001F Statusline Bar 18
`;

const kittyAfter = `font_family GoogleSansCode Nerd Font Mono
font_size 16.0
symbol_map U+E0A0-U+E0A3,U+E0C0-U+E0C7 PowerlineSymbols

# brain statusline: start. The statusline setup of the brain plugin writes these lines.
symbol_map U+16A0-U+16DF,U+E0D6-U+E0D7,U+100000-U+10FFFF,U+1400-U+167F,U+2C00-U+2C5F,U+2C80-U+2C85,U+A640-U+A666 Brain
# brain statusline: end
`;

describe("the Ghostty config", () => {
  test("a write twice gives the same file, with the map to Brain and no line of Statusline Bar", async () => {
    const file = path.join(work, "ghostty", "config");
    await mkdir(path.dirname(file), { recursive: true });
    await Bun.write(file, ghosttyBefore);

    const first = await writeTerminalConfig("ghostty", file, { now: firstWrite });
    expect(first.result).toBe("written");
    expect(await Bun.file(file).text()).toBe(ghosttyAfter);
    expect(first.removed).toEqual([
      "font-codepoint-map = U+100000-U+10001F=Statusline Bar 18",
      "font-codepoint-map = U+E0D6-U+E0D7=Statusline Bar 18",
      "font-codepoint-map = U+16A0-U+16DF=Statusline Bar 7",
    ]);

    const second = await writeTerminalConfig("ghostty", file, { now: secondWrite });
    expect(second.result).toBe("unchanged");
    expect(second.backup).toBeNull();
    expect(await Bun.file(file).text()).toBe(ghosttyAfter);
  });

  test("keeps a copy of the old file next to it before the write", async () => {
    const file = path.join(work, "config");
    await Bun.write(file, ghosttyBefore);

    const answer = await writeTerminalConfig("ghostty", file, { now: firstWrite });

    expect(answer.backup).toBe(`${file}.before-brain-2026-12-01T10-00-00-000Z`);
    expect(await Bun.file(answer.backup ?? "").text()).toBe(ghosttyBefore);
  });

  test("a dry run gives the lines and writes nothing", async () => {
    const file = path.join(work, "config");
    await Bun.write(file, ghosttyBefore);

    const answer = await writeTerminalConfig("ghostty", file, { dryRun: true, now: firstWrite });

    expect(answer.result).toBe("would-write");
    expect(answer.added).toEqual([
      "font-codepoint-map = U+16A0-U+16DF=Brain",
      "font-codepoint-map = U+E0D6-U+E0D7=Brain",
      "font-codepoint-map = U+100000-U+10FFFF=Brain",
      "font-codepoint-map = U+1400-U+167F=Brain",
      "font-codepoint-map = U+2C00-U+2C5F=Brain",
      "font-codepoint-map = U+2C80-U+2C85=Brain",
      "font-codepoint-map = U+A640-U+A666=Brain",
    ]);
    expect(await Bun.file(file).text()).toBe(ghosttyBefore);
    expect(await readdir(work)).toEqual(["config"]);
  });

  test("an absent config file gets only the lines of the statusline, and no copy", async () => {
    const file = path.join(work, "new", "config.ghostty");

    const answer = await writeTerminalConfig("ghostty", file, { now: firstWrite });

    expect(answer.result).toBe("written");
    expect(answer.backup).toBeNull();
    expect(await Bun.file(file).text())
      .toBe(`# brain statusline: start. The statusline setup of the brain plugin writes these lines.
font-codepoint-map = U+16A0-U+16DF=Brain
font-codepoint-map = U+E0D6-U+E0D7=Brain
font-codepoint-map = U+100000-U+10FFFF=Brain
font-codepoint-map = U+1400-U+167F=Brain
font-codepoint-map = U+2C00-U+2C5F=Brain
font-codepoint-map = U+2C80-U+2C85=Brain
font-codepoint-map = U+A640-U+A666=Brain
# brain statusline: end
`);
  });

  test("writes into the target of a symlink and keeps the symlink and the mode", async () => {
    const target = path.join(work, "dotfiles", "ghostty-config");
    await mkdir(path.dirname(target), { recursive: true });
    await Bun.write(target, ghosttyBefore);
    await chmod(target, 0o640);
    const link = path.join(work, "config");
    await symlink(target, link);

    await writeTerminalConfig("ghostty", link, { now: firstWrite });

    const linkStat = await lstat(link);
    const targetStat = await stat(target);
    expect(linkStat.isSymbolicLink()).toBe(true);
    expect(await Bun.file(target).text()).toBe(ghosttyAfter);
    expect(targetStat.mode % 0o1000).toBe(0o640);
  });

  test("refuses a file with the start line of the block but no end line, and writes nothing", async () => {
    const file = path.join(work, "config");
    const text = `font-size = 16
# brain statusline: start. The statusline setup of the brain plugin writes these lines.
font-codepoint-map = U+16A0-U+16DF=Brain
theme = One Dark Two
`;
    await Bun.write(file, text);

    await expect(writeTerminalConfig("ghostty", file, { now: firstWrite })).rejects.toThrow(
      "no end line",
    );
    expect(await Bun.file(file).text()).toBe(text);
    expect(await readdir(work)).toEqual(["config"]);
  });
});

describe("the Ghostty config, the edge cases", () => {
  const block = `# brain statusline: start. The statusline setup of the brain plugin writes these lines.
font-codepoint-map = U+16A0-U+16DF=Brain
font-codepoint-map = U+E0D6-U+E0D7=Brain
font-codepoint-map = U+100000-U+10FFFF=Brain
font-codepoint-map = U+1400-U+167F=Brain
font-codepoint-map = U+2C00-U+2C5F=Brain
font-codepoint-map = U+2C80-U+2C85=Brain
font-codepoint-map = U+A640-U+A666=Brain
# brain statusline: end
`;

  test("removes a map line to the PostScript name of an old font", async () => {
    const file = path.join(work, "config");
    await Bun.write(file, "font-size = 16\nfont-codepoint-map = U+E000=StatuslineBar18-Regular\n");

    const answer = await writeTerminalConfig("ghostty", file, { now: firstWrite });

    expect(answer.removed).toEqual(["font-codepoint-map = U+E000=StatuslineBar18-Regular"]);
    expect(await Bun.file(file).text()).toBe(`font-size = 16\n\n${block}`);
  });

  test("the block of an earlier setup with three ranges gets the seven ranges, and no line is named as removed", async () => {
    const file = path.join(work, "config");
    await Bun.write(
      file,
      `font-size = 16

# brain statusline: start. The statusline setup of the brain plugin writes these lines.
font-codepoint-map = U+16A0-U+16DF=Brain
font-codepoint-map = U+E0D6-U+E0D7=Brain
font-codepoint-map = U+100000-U+10FFFF=Brain
# brain statusline: end
`,
    );

    const first = await writeTerminalConfig("ghostty", file, { now: firstWrite });
    const second = await writeTerminalConfig("ghostty", file, { now: secondWrite });

    expect(first.result).toBe("written");
    expect(first.removed).toEqual([]);
    expect(second.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(`font-size = 16\n\n${block}`);
  });

  test("names a line that the person added inside the block as removed", async () => {
    const file = path.join(work, "config");
    await Bun.write(
      file,
      `font-size = 16\n\n${block.replace("# brain statusline: end", "theme = Dark\n# brain statusline: end")}`,
    );

    const answer = await writeTerminalConfig("ghostty", file, { now: firstWrite });

    expect(answer.result).toBe("written");
    expect(answer.removed).toEqual(["theme = Dark"]);
  });

  test("moves a block in the middle of the file to the end, and keeps the other lines", async () => {
    const file = path.join(work, "config");
    await Bun.write(file, `font-size = 16\n${block}theme = Dark\n`);

    await writeTerminalConfig("ghostty", file, { now: firstWrite });

    expect(await Bun.file(file).text()).toBe(`font-size = 16\ntheme = Dark\n\n${block}`);
  });

  test("an empty file and a file with no final newline get the block once", async () => {
    const empty = path.join(work, "empty");
    const noNewline = path.join(work, "no-newline");
    await Bun.write(empty, "");
    await Bun.write(noNewline, "font-size = 16");

    await writeTerminalConfig("ghostty", empty, { now: firstWrite });
    await writeTerminalConfig("ghostty", noNewline, { now: firstWrite });

    expect(await Bun.file(empty).text()).toBe(block);
    expect(await Bun.file(noNewline).text()).toBe(`font-size = 16\n\n${block}`);
  });
});

describe("the kitty config", () => {
  test("a write twice gives the same file, with the map to Brain and no line of Statusline Bar", async () => {
    const file = path.join(work, "kitty.conf");
    await Bun.write(file, kittyBefore);

    const first = await writeTerminalConfig("kitty", file, { now: firstWrite });
    expect(first.result).toBe("written");
    expect(await Bun.file(file).text()).toBe(kittyAfter);

    const second = await writeTerminalConfig("kitty", file, { now: secondWrite });
    expect(second.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(kittyAfter);
  });
});

describe("the kitty config, the earlier setup", () => {
  test("the line of an earlier setup with three ranges goes in the same write, and the answer names it", async () => {
    const file = path.join(work, "kitty.conf");
    const oldLine = "symbol_map U+16A0-U+16DF,U+E0D6-U+E0D7,U+100000-U+10FFFF Brain";
    await Bun.write(
      file,
      `font_family GoogleSansCode Nerd Font Mono
font_size 16.0
symbol_map U+E0A0-U+E0A3,U+E0C0-U+E0C7 PowerlineSymbols

# brain statusline: start. The statusline setup of the brain plugin writes these lines.
${oldLine}
# brain statusline: end
`,
    );

    const first = await writeTerminalConfig("kitty", file, { now: firstWrite });
    const second = await writeTerminalConfig("kitty", file, { now: secondWrite });

    expect(first.result).toBe("written");
    expect(first.removed).toEqual([oldLine]);
    expect(second.result).toBe("unchanged");
    expect(await Bun.file(file).text()).toBe(kittyAfter);
  });
});

describe("the command of the setup", () => {
  const script = path.join(import.meta.dir, "..", "terminals.ts");

  async function run(...args: string[]): Promise<{ code: number; answer: { result?: string } }> {
    const child = Bun.spawn([process.execPath, script, ...args], {
      env: { PATH: process.env.PATH, HOME: path.join(work, "home") },
    });
    const text = await new Response(child.stdout).text();
    return { code: await child.exited, answer: JSON.parse(text) };
  }

  test("prints one JSON answer and exits 0 after a write", async () => {
    const file = path.join(work, "kitty.conf");
    await Bun.write(file, kittyBefore);

    const { code, answer } = await run("kitty", file);

    expect(code).toBe(0);
    expect(answer.result).toBe("written");
    expect(await Bun.file(file).text()).toBe(kittyAfter);
  });

  test("exits 2 for an unknown terminal and writes nothing", async () => {
    const file = path.join(work, "wezterm.lua");
    const { code, answer } = await run("wezterm", file);

    expect(code).toBe(2);
    expect(answer.result).toBe("usage");
    expect(await Bun.file(file).exists()).toBe(false);
  });

  test("exits 1 with result error when the config path is a folder", async () => {
    const { code, answer } = await run("ghostty", work);

    expect(code).toBe(1);
    expect(answer.result).toBe("error");
  });
});
