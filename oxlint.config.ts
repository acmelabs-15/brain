// Lint: Ultracite's Oxlint core preset, extended by hand. The TypeScript compiler
// check stays a separate step, `bun run typecheck`. Every relaxation below is a
// decision with its reason; see docs/decisions/DEC-001-lint-and-format.md.
import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";

export default defineConfig({
  extends: [core],
  ignorePatterns: [
    ...core.ignorePatterns,
    // Vendored and seeded upstream files are never linted or formatted by brain.
    "skills",
    "references",
    "agents",
    // Anchored at the root: a bare "hooks" also matches brain's own scripts/hooks/.
    "/hooks",
    "licenses",
    "commands",
    ".claude/commands",
  ],
  rules: {
    // Function declarations, not arrow constants, with helpers above their callers:
    // Ultracite's no-use-before-define requires that order.
    "func-style": "off",
    // Object keys are ordered by meaning: a pin file's fields, a fixture tree's paths.
    "sort-keys": "off",
    // The sync is sequential by design: ordered writes, and a collision check that must
    // finish before the first write. Promise.all would reorder both.
    "no-await-in-loop": "off",
    // The spec's code style uses `type` for object shapes.
    "typescript/consistent-type-definitions": ["error", "type"],
  },
  overrides: [
    {
      // The state declaration of the mod adds keys to an interface of the mods API, and only an
      // `interface` merges with it (RES-288).
      files: ["types/index.d.ts"],
      rules: { "typescript/consistent-type-definitions": "off" },
    },
  ],
});
