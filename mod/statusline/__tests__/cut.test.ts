import { describe, expect, test } from "bun:test";

import { cellsOf, cutToCells, fixedCut, limitNoCellRuns, printable } from "../cut";

// The expected values come from SPEC-010 R4.1 and R4.4 (DEC-178, the agent's choices 26 and 45):
// a name of 21 cells shows 19 cells and `…`; a name of 20 cells shows in full; a character that
// takes two cells is not split. Each expected text is a literal, not the rule of the code. The
// cell counts of the sample names come from `Bun.stringWidth`, which the mod cannot call
// (RES-288).

/** A text from the codes of its characters, so that a test names each code. */
const fromCodes = (...codes: number[]): string => String.fromCodePoint(...codes);

describe("the cells of a text (R4.1)", () => {
  test("are one cell for each character of a plain name", () => {
    expect(cellsOf("statusline-mod")).toBe(14);
    expect(cellsOf("")).toBe(0);
  });

  test("are two cells for a wide character", () => {
    expect(cellsOf("日本語")).toBe(6);
    expect(cellsOf("한국")).toBe(4);
    expect(cellsOf("ａｂ")).toBe(4);
    expect(cellsOf("go-🚀")).toBe(5);
  });

  test("are no cell for a combining mark, also in a name that macOS wrote in parts", () => {
    // `é` as `e` and U+0301; `한` as its three parts U+1112, U+1161 and U+11AB.
    expect(cellsOf("cafe\u{301}")).toBe(4);
    expect(cellsOf("\u{1112}\u{1161}\u{11AB}")).toBe(2);
  });

  test("are no cell for a character that the layout removes", () => {
    // A zero-width space (U+200B), the escape character and a line separator (U+2028).
    expect(cellsOf("a\u{200B}b")).toBe(2);
    expect(cellsOf("a\u001Bb")).toBe(2);
    expect(cellsOf(`a${String.fromCodePoint(0x20_28)}b`)).toBe(2);
  });

  test("are the cells that the terminal gives each name of a sample", () => {
    const sample = [
      "feat/statusline-mod",
      "Übergrößenträger",
      "проект-статус",
      "日本語のプロジェクト",
      "프로젝트-이름",
      "ｆｕｌｌ-width",
      "release-🚀-2026",
      "cafe\u{301}-projekt",
      "한국어".normalize("NFD"),
      "〈name〉",
      "sun-\u{2600}\u{FE0F}",
    ];
    for (const name of sample) {
      expect({ name, cells: cellsOf(name) }).toEqual({ name, cells: Bun.stringWidth(name) });
    }
  });

  test("are two cells for a sign that the emoji selector U+FE0F makes a picture", () => {
    // The sun U+2600 takes one cell as a text sign, and two cells as a picture.
    expect(cellsOf("\u{2600}")).toBe(1);
    expect(cellsOf("\u{2600}\u{FE0F}")).toBe(2);
  });

  test("are never fewer than the terminal takes for an emoji with the selector", () => {
    // The watch U+231A is a picture with no selector, and the star U+2B50 too. The selector can
    // add one cell that the terminal does not take: the measure is then on the safe side.
    for (const emoji of ["\u{231A}\u{FE0F}", "\u{2B50}\u{FE0F}", "\u{2600}\u{FE0F}"]) {
      expect(cellsOf(emoji)).toBeGreaterThanOrEqual(Bun.stringWidth(emoji));
    }
  });

  test("are never fewer than the terminal takes for a keycap", () => {
    // The keycap mark U+20E3 is a combining mark that draws with cells: `#` and the mark take 2.
    expect(cellsOf("#\u{20E3}")).toBe(2);
    expect(Bun.stringWidth("#\u{20E3}")).toBe(2);
    const withSelector = "1\u{FE0F}\u{20E3}";
    expect(cellsOf(withSelector)).toBeGreaterThanOrEqual(Bun.stringWidth(withSelector));
  });
});

describe("a printable text", () => {
  // One character of each class that a text loses: the escape character (a control character),
  // a zero-width space (a format character), the line separator and the paragraph separator.
  const removed = [0x1b, 0x20_0b, 0x20_28, 0x20_29].map((code) => String.fromCodePoint(code));

  test("has no character of the four classes that act on the terminal or hide", () => {
    for (const character of removed) {
      expect(printable(`ab${character}cd`)).toBe("abcd");
    }
  });

  test("keeps a combining mark, a wide character and an emoji", () => {
    const name = "cafe\u{301}-日本-🚀";
    expect(printable(name)).toBe(name);
  });

  test("takes the cells of the text before: a removed character takes no cell", () => {
    // The fixed cut measures a name before the layout removes these characters.
    for (const character of removed) {
      const text = `ab${character}cd`;
      expect(cellsOf(text)).toBe(4);
      expect(cellsOf(printable(text))).toBe(4);
    }
  });
});

describe("the limit of 30 characters in a row that take no cell (R4.1, the agent's choice 48)", () => {
  // The combining acute accent, which takes no cell.
  const mark = fromCodes(0x3_01);

  test("keeps a run of 30 such characters", () => {
    const name = `a${mark.repeat(30)}b`;
    expect(limitNoCellRuns(name)).toBe(name);
  });

  test("drops the characters after the 30th of a run", () => {
    expect(limitNoCellRuns(`a${mark.repeat(31)}b`)).toBe(`a${mark.repeat(30)}b`);
    expect(limitNoCellRuns(`a${mark.repeat(100_000)}`)).toBe(`a${mark.repeat(30)}`);
  });

  test("counts each run by itself: a character that takes a cell starts a new count", () => {
    const name = `a${mark.repeat(30)}b${mark.repeat(30)}`;
    expect(limitNoCellRuns(name)).toBe(name);
    expect(limitNoCellRuns(`a${mark.repeat(40)}b${mark.repeat(40)}`)).toBe(name);
  });

  test("limits a run at the start of a name", () => {
    expect(limitNoCellRuns(`${mark.repeat(50)}a`)).toBe(`${mark.repeat(30)}a`);
  });

  test("limits a run of characters that the layout removes", () => {
    // The zero-width space U+200B.
    expect(limitNoCellRuns(`a${fromCodes(0x20_0b).repeat(50)}b`)).toBe(
      `a${fromCodes(0x20_0b).repeat(30)}b`,
    );
  });

  test("gives at most 31 characters for each cell of a name, and 30 more at its start", () => {
    const name = limitNoCellRuns(`${mark.repeat(1000)}${`a${mark.repeat(1000)}`.repeat(5)}`);
    expect(cellsOf(name)).toBe(5);
    expect([...name]).toHaveLength(30 + 5 * 31);
  });

  test("keeps a real name as it is", () => {
    const names = [
      // A Hangul syllable in its three parts, as macOS writes it: a run of 2.
      fromCodes(0x11_12, 0x11_61, 0x11_ab),
      // Vietnamese: `e` with a dot below and a circumflex, in parts: a run of 2.
      `Vi${fromCodes(0x65, 0x3_23, 0x3_02)}t Nam`,
      // Tibetan: a stack of three letters with a vowel sign: a run of 3.
      fromCodes(0xf_56, 0xf_66, 0xf_92, 0xf_b2, 0xf_74, 0xf_56, 0xf_66),
      // Tibetan: the stack of seven letters of the Kalachakra sign: a run of 8.
      fromCodes(0xf_67, 0xf_90, 0xf_b5, 0xf_a8, 0xf_b3, 0xf_ba, 0xf_bc, 0xf_bb, 0xf_82),
      // Devanagari: a conjunct of five consonants: runs of 1.
      fromCodes(
        0x9_15,
        0x9_3e,
        0x9_30,
        0x9_4d,
        0x9_24,
        0x9_4d,
        0x9_38,
        0x9_4d,
        0x9_28,
        0x9_4d,
        0x9_2f,
      ),
      // An emoji sequence with two skin tones, two joiners and a selector: runs of 1.
      fromCodes(0x1_f4_69, 0x1_f3_fd, 0x20_0d, 0x27_64, 0xfe_0f, 0x20_0d, 0x1_f4_68, 0x1_f3_fb),
      // The flag of Scotland: 6 tag characters with the cancel tag: a run of 6.
      fromCodes(0x1_f3_f4, 0xe_00_67, 0xe_00_62, 0xe_00_73, 0xe_00_63, 0xe_00_74, 0xe_00_7f),
      "feat/statusline-mod",
      "",
    ];
    for (const name of names) {
      expect(limitNoCellRuns(name)).toBe(name);
    }
  });
});

describe("a name cut to a number of cells (R4.1, R4.4)", () => {
  test("keeps a name that takes that number of cells or fewer", () => {
    expect(cutToCells("abcdefghi", 9)).toBe("abcdefghi");
    expect(cutToCells("abc", 9)).toBe("abc");
  });

  test("shows the first cells and the mark, so that both take that number of cells", () => {
    expect(cutToCells("abcdefghij", 9)).toBe("abcdefgh…");
    expect(cutToCells("feat/statusline-responsive-layout", 15)).toBe("feat/statuslin…");
  });

  test("does not split a character that takes two cells: that character goes too", () => {
    // 7 cells, then a wide character: 9 cells with it, so the name and the mark take 8 cells.
    expect(cutToCells("abcdefg日本語", 9)).toBe("abcdefg…");
    // 4 wide characters are 8 cells: with the mark 9 cells.
    expect(cutToCells("日本語日本語", 9)).toBe("日本語日…");
  });

  test("keeps a combining mark with its character", () => {
    expect(cutToCells("abcdefge\u{301}xyz", 9)).toBe("abcdefge\u{301}…");
  });

  test("cuts a name that ends with the mark further, with one mark only", () => {
    expect(cutToCells("abcdefghijklmnopqrs…", 9)).toBe("abcdefgh…");
    expect(cutToCells("abcdefghijklmnopqrs…", 20)).toBe("abcdefghijklmnopqrs…");
  });
});

describe("the fixed cut (R4.1, DEC-178)", () => {
  const defaults = { on: true, length: 20 };

  test("shows a name of 21 cells as 19 cells and the mark", () => {
    expect(fixedCut("abcdefghijklmnopqrstu", defaults)).toBe("abcdefghijklmnopqrs…");
  });

  test("shows a name of 20 cells in full", () => {
    expect(fixedCut("abcdefghijklmnopqrst", defaults)).toBe("abcdefghijklmnopqrst");
  });

  test("shows a name in full while its switch is off", () => {
    const name = "sample-project-with-a-long-name";
    expect(fixedCut(name, { on: false, length: 20 })).toBe(name);
  });

  test("counts cells, not characters: 10 wide characters take the 20 cells", () => {
    expect(fixedCut("日本語日本語日本語日", defaults)).toBe("日本語日本語日本語日");
    expect(fixedCut("日本語日本語日本語日本", defaults)).toBe("日本語日本語日本語…");
  });

  test("does not split a wide character: the name and the mark then take 19 cells", () => {
    // 18 cells, then a wide character: the 19 cells before the mark would split it.
    expect(fixedCut("abcdefghijklmnopqr日本", defaults)).toBe("abcdefghijklmnopqr…");
  });

  test("takes the length that it gets: 9 cells, or a very large number", () => {
    expect(fixedCut("abcdefghij", { on: true, length: 9 })).toBe("abcdefgh…");
    const long = "a".repeat(500);
    expect(fixedCut(long, { on: true, length: 1e9 })).toBe(long);
    expect(fixedCut(long, { on: true, length: Number.MAX_VALUE })).toBe(long);
  });
});
