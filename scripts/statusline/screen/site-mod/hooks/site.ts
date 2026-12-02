// The site mod: a test mod that only the screen test loads, beside the Brain plugin. It is not a
// part of the shipped mod. It draws a marker at the `StatusLine` site, so the screen test sees that
// Claude Code reaches the site with the Brain mod loaded (SPEC-010 task 02).
//
// Row 1 is a pill with the glyphs and the 24-bit colors of the statusline (RES-270). Row 2 names
// the renderer that the site reports, so a run proves which renderer drew the pill.
import type { Register } from "claude-code";

const pillColor = "#FF6B80";
const textColor = "#FFE8EE";
const leftCap = String.fromCodePoint(0xe0_b6);
const rightCap = String.fromCodePoint(0xe0_b4);
// The icon of the directory pill in the statusline font.
const directoryIcon = String.fromCodePoint(0x10_00_10);

export const register: Register = (on) => {
  on("ui.render", { component: "StatusLine" }, ($, e) => {
    const { Box, Text } = $.ui.resolve(e);
    return Box({
      flexDirection: "column",
      children: [
        Box({
          key: "pill",
          flexDirection: "row",
          // Full width, as the statusline row: a notice of Claude Code then takes a row of its own
          // and does not stand beside the pill (RES-289).
          width: "100%",
          children: [
            Text({ color: pillColor, children: leftCap }),
            Text({
              color: textColor,
              backgroundColor: pillColor,
              children: ` ${directoryIcon} site `,
            }),
            Text({ color: pillColor, children: rightCap }),
          ],
        }),
        Text({
          children: `brain-screen-site isFullscreen=${String(e.viewport?.isFullscreen)}`,
        }),
      ],
    });
  });
};
