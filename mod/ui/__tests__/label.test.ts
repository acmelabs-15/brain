import { describe, expect, test } from "bun:test";

import { Label } from "../label";
import { cellsOf, elements, goldenRuns } from "./stand-in";

// SPEC-010 R15.7 and RES-303, "Labels": a label is all capitals, as small capitals in `#7f848e`
// on the panel. The golden state is the Model dialog at 210 by 60 with its three controls: the
// label MODEL in one row, and the labels EFFORT and FAST MODE side by side in a later row. Its
// last run of this color is the hint row.

const [model = [], effort = [], fastMode = []] = goldenRuns(
  "main-full-210x60-06-model-dialog",
  "band",
  "#7f848e",
);

describe("a label (R15.7)", () => {
  test.each([
    ["Model", model],
    ["Effort", effort],
    ["Fast mode", fastMode],
  ])("the label of %p draws the cells of the golden state", (text, golden) => {
    expect(cellsOf(Label({ text }, elements))).toEqual(golden);
  });
});
