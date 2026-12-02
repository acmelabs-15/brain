import { describe, expect, test } from "bun:test";
import path from "node:path";

import { parseNameList } from "../icons";
import { pillColors } from "../pill";
import { directoryPill, leftPills, modelPill, repoPill } from "../pills-left";
import type { LeftGroupInput, ModelInput, RepoInput } from "../pills-left";

// The expected values come from `~/.claude/statusline.ts` (the parts of each pill and the order of
// its segments), from the defaults of DEC-165, from DEC-122, DEC-151, DEC-157, DEC-166 and
// SPEC-010 R2, from the Nerd Fonts cheat sheet (nf-md-folder_outline is U+F0256) and from the
// copy codes of R5.3 (U+F0256 copies to U+104256), not from the rules of the code.

const names = parseNameList(
  await Bun.file(path.join(import.meta.dir, "../data/nerd-font-names.txt")).text(),
);

const folderIcon = { kind: "icon", source: 0xf_02_56, copy: 0x10_42_56 } as const;
const gitIcon = { kind: "icon", source: 0xe7_02, copy: 0x10_e7_02 } as const;

/** Fable 5.2 on high effort with 40 % of its weekly limit used, fast mode off. */
function model(change: Partial<ModelInput> = {}): ModelInput {
  return {
    id: "claude-fable-5-2",
    name: "Fable 5.2",
    effort: { turnStep: { effort: "high" } },
    fast: false,
    weeklyPercent: 40,
    ...change,
  };
}

/** A session in `/Users/peter/Dev/brain`, outside git, with each option at its default. */
function input(change: Partial<LeftGroupInput> = {}): LeftGroupInput {
  return {
    directory: "/Users/peter/Dev/brain",
    model: model(),
    options: {},
    names,
    ...change,
  };
}

describe("the directory pill", () => {
  test("with the defaults it is the folder icon and the name of the directory", () => {
    expect(directoryPill(input())).toEqual({
      id: "directory",
      colors: pillColors.good,
      parts: [folderIcon, { kind: "text", text: "brain", cut: "directory" }],
      segments: [],
    });
  });

  test("the name is the last part of the path", () => {
    expect(directoryPill(input({ directory: "/a/b/" }))?.parts[1]).toEqual({
      kind: "text",
      text: "b",
      cut: "directory",
    });
    expect(directoryPill(input({ directory: "/" }))?.parts[1]).toEqual({
      kind: "text",
      text: "/",
      cut: "directory",
    });
  });

  test("with no directory there is no pill", () => {
    expect(directoryPill(input({ directory: "" }))).toBeUndefined();
  });

  test("the switch off hides the pill; a wrong value gives the default on", () => {
    expect(directoryPill(input({ options: { statuslineDirectory: "off" } }))).toBeUndefined();
    expect(directoryPill(input({ options: { statuslineDirectory: "yes" } }))?.id).toBe("directory");
    expect(directoryPill(input({ options: { statuslineDirectory: true } }))?.id).toBe("directory");
  });

  test("the icon option sets the icon, and none leaves it out", () => {
    expect(
      directoryPill(input({ options: { statuslineDirectoryIcon: "nf-dev-git" } }))?.parts[0],
    ).toEqual(gitIcon);
    expect(directoryPill(input({ options: { statuslineDirectoryIcon: "none" } }))?.parts).toEqual([
      { kind: "text", text: "brain", cut: "directory" },
    ]);
  });

  test("the label option puts a label after the icon", () => {
    expect(directoryPill(input({ options: { statuslineDirectoryLabel: " dir " } }))?.parts).toEqual(
      [
        folderIcon,
        { kind: "label", text: "dir" },
        { kind: "text", text: "brain", cut: "directory" },
      ],
    );
  });

  test("a label of none, an empty text or no text gives no label", () => {
    for (const statuslineDirectoryLabel of ["none", "", "  ", 3, null]) {
      expect(directoryPill(input({ options: { statuslineDirectoryLabel } }))?.parts).toEqual([
        folderIcon,
        { kind: "text", text: "brain", cut: "directory" },
      ]);
    }
  });
});

// The icons of the repo pill (the script's GIT_STATE_ICON, DEC-122, DEC-165 point 3), by their
// codes in the cheat sheet; each copy code is U+100000 plus the low 16 bits (R5.3).
const repoIcons = {
  github: { kind: "icon", source: 0xea_84, copy: 0x10_ea_84 },
  git: gitIcon,
  branch: { kind: "icon", source: 0xe7_25, copy: 0x10_e7_25 },
  worktree: { kind: "icon", source: 0xec_7d, copy: 0x10_ec_7d },
  commit: { kind: "icon", source: 0xe7_29, copy: 0x10_e7_29 },
  merge: { kind: "icon", source: 0xe7_27, copy: 0x10_e7_27 },
  compare: { kind: "icon", source: 0xe7_28, copy: 0x10_e7_28 },
} as const;

const revision = "0123456789abcdef0123456789abcdef01234567";

/** The main working tree of a GitHub project on `main`. */
function repo(change: Partial<RepoInput> = {}): RepoInput {
  return {
    root: "/Users/peter/Dev/brain",
    mainRoot: "/Users/peter/Dev/brain",
    branch: "main",
    revision,
    defaultBranch: "main",
    remote: "git@github.com:example-owner/example-repo.git",
    markers: [],
    ...change,
  };
}

const nameText = (text: string) => ({ kind: "text", text }) as const;
const branchSegment = (text: string) =>
  ({
    id: "branch",
    parts: [{ kind: "text", text, cut: "branch" }],
  }) as const;

describe("the repo pill", () => {
  test("outside a git repo there is no pill", () => {
    expect(repoPill(input())).toBeUndefined();
  });

  test("on the main branch of a GitHub project: the GitHub logo, the project and the branch", () => {
    expect(repoPill(input({ repo: repo() }))).toEqual({
      id: "repo",
      colors: pillColors.good,
      parts: [repoIcons.github, nameText("example-repo")],
      segments: [branchSegment("main")],
    });
  });

  test("on the main branch of a project on another host: the git logo", () => {
    const pill = repoPill(
      input({ repo: repo({ remote: "https://gitlab.com/group/sub/proj.git" }) }),
    );
    expect(pill?.parts).toEqual([repoIcons.git, nameText("proj")]);
  });

  test("the project name comes from each form of the origin URL", () => {
    for (const [remote, name] of [
      ["git@github.com:example-owner/example-repo.git", "example-repo"],
      ["https://github.com/example-owner/example-repo", "example-repo"],
      ["https://github.com/example-owner/example-repo/", "example-repo"],
      ["ssh://git@github.com/example-owner/example-repo.git", "example-repo"],
      ["https://user@github.example.com/team/tool.git", "tool"],
    ] as const) {
      expect(repoPill(input({ repo: repo({ remote }) }))?.parts).toEqual([
        repoIcons.github,
        nameText(name),
      ]);
    }
  });

  test("with no origin the name is the folder of the main working tree, with the git logo", () => {
    for (const remote of [undefined, null, ""]) {
      expect(repoPill(input({ repo: repo({ remote }) }))?.parts).toEqual([
        repoIcons.git,
        nameText("brain"),
      ]);
    }
  });

  test("each state of the working tree has its icon and its name in the branch segment", () => {
    const table = [
      ["a branch", repo({ branch: "feat/pills" }), repoIcons.branch, "feat/pills"],
      [
        "the default branch of origin",
        repo({ branch: "trunk", defaultBranch: "trunk" }),
        repoIcons.github,
        "trunk",
      ],
      ["master", repo({ branch: "master", defaultBranch: null }), repoIcons.github, "master"],
      [
        "main with another default",
        repo({ branch: "main", defaultBranch: "trunk" }),
        repoIcons.github,
        "main",
      ],
      [
        "a linked worktree",
        repo({ root: "/Users/peter/Dev/brain-wt", branch: "main" }),
        repoIcons.worktree,
        "main",
      ],
      ["a detached HEAD", repo({ branch: null }), repoIcons.commit, "0123456"],
      ["a merge", repo({ markers: ["MERGE_HEAD"] }), repoIcons.merge, "main"],
      [
        "a rebase of rebase-merge",
        repo({ branch: null, markers: ["rebase-merge"], savedHead: "refs/heads/feat/pills" }),
        repoIcons.compare,
        "feat/pills",
      ],
      [
        "a rebase of rebase-apply",
        repo({ branch: null, markers: ["rebase-apply"], savedHead: "refs/heads/fix" }),
        repoIcons.compare,
        "fix",
      ],
      [
        "a rebase with no saved branch",
        repo({ branch: null, markers: ["rebase-merge"] }),
        repoIcons.compare,
        "0123456",
      ],
      [
        "a bisect from a branch",
        repo({ branch: null, markers: ["BISECT_LOG"], savedHead: "feat/pills" }),
        repoIcons.compare,
        "feat/pills",
      ],
      [
        "a bisect from a detached HEAD",
        repo({ branch: null, markers: ["BISECT_LOG"], savedHead: revision }),
        repoIcons.compare,
        "0123456",
      ],
      ["a cherry-pick", repo({ markers: ["CHERRY_PICK_HEAD"] }), repoIcons.commit, "main"],
      ["a revert", repo({ markers: ["REVERT_HEAD"] }), repoIcons.commit, "main"],
    ] as const;
    for (const [, state, stateIcon, branch] of table) {
      const pill = repoPill(input({ repo: state }));
      expect(pill?.parts[0]).toEqual(stateIcon);
      expect(pill?.segments).toEqual([branchSegment(branch)]);
    }
  });

  test("an operation that is not finished wins, in the order of the script", () => {
    const stateOf = (markers: RepoInput["markers"]) =>
      repoPill(input({ repo: repo({ root: "/x/wt", branch: null, markers }) }))?.parts[0];
    expect(stateOf(["MERGE_HEAD", "rebase-merge"])).toEqual(repoIcons.compare);
    expect(stateOf(["CHERRY_PICK_HEAD", "MERGE_HEAD"])).toEqual(repoIcons.merge);
    expect(stateOf(["BISECT_LOG", "REVERT_HEAD"])).toEqual(repoIcons.commit);
    expect(stateOf(["BISECT_LOG"])).toEqual(repoIcons.compare);
  });

  test("a saved name outside a rebase or a bisect is not used", () => {
    const pill = repoPill(input({ repo: repo({ branch: null, savedHead: "refs/heads/old" }) }));
    expect(pill?.segments).toEqual([branchSegment("0123456")]);
  });

  test("a slash at the end of a path does not make a linked worktree", () => {
    for (const paths of [
      { root: "/Users/peter/Dev/brain/", mainRoot: "/Users/peter/Dev/brain" },
      { root: "/Users/peter/Dev/brain", mainRoot: "/Users/peter/Dev/brain/" },
      { root: "/Users/peter/Dev/brain", mainRoot: null },
    ]) {
      expect(repoPill(input({ repo: repo({ ...paths, remote: null }) }))?.parts).toEqual([
        repoIcons.git,
        nameText("brain"),
      ]);
    }
  });

  test("with no name for the branch there is no branch segment", () => {
    const pill = repoPill(input({ repo: repo({ branch: null, revision: null }) }));
    expect(pill?.segments).toEqual([]);
  });

  test("the switch off hides the pill", () => {
    expect(repoPill(input({ repo: repo(), options: { statuslineRepo: "off" } }))).toBeUndefined();
  });

  test("each state takes the icon of its own option", () => {
    const table = [
      ["statuslineRepoIconMain", repo()],
      ["statuslineRepoIconBranch", repo({ branch: "feat" })],
      ["statuslineRepoIconWorktree", repo({ root: "/x/wt" })],
      ["statuslineRepoIconDetached", repo({ branch: null })],
      ["statuslineRepoIconMerge", repo({ markers: ["MERGE_HEAD"] })],
      ["statuslineRepoIconRebase", repo({ markers: ["rebase-apply"] })],
      ["statuslineRepoIconBisect", repo({ markers: ["BISECT_LOG"] })],
      ["statuslineRepoIconCherryPickRevert", repo({ markers: ["CHERRY_PICK_HEAD"] })],
      ["statuslineRepoIconCherryPickRevert", repo({ markers: ["REVERT_HEAD"] })],
    ] as const;
    for (const [key, state] of table) {
      expect(
        repoPill(input({ repo: state, options: { [key]: "nf-md-folder_outline" } }))?.parts[0],
      ).toEqual(folderIcon);
      expect(repoPill(input({ repo: state, options: { [key]: "none" } }))?.parts[0]).toEqual(
        nameText("example-repo"),
      );
    }
  });

  test("host is a value of the main icon only; on another option it gives the default", () => {
    expect(
      repoPill(
        input({ repo: repo({ branch: "feat" }), options: { statuslineRepoIconBranch: "host" } }),
      )?.parts[0],
    ).toEqual(repoIcons.branch);
    expect(
      repoPill(input({ repo: repo(), options: { statuslineRepoIconMain: "progress" } }))?.parts[0],
    ).toEqual(repoIcons.github);
  });

  test("the label option puts a label after the icon", () => {
    expect(
      repoPill(input({ repo: repo(), options: { statuslineRepoLabel: "repo" } }))?.parts,
    ).toEqual([repoIcons.github, { kind: "label", text: "repo" }, nameText("example-repo")]);
  });

  test("the branch segment takes its switch, its icon and its label", () => {
    expect(
      repoPill(input({ repo: repo(), options: { statuslineRepoBranch: "off" } }))?.segments,
    ).toEqual([]);
    expect(
      repoPill(
        input({
          repo: repo(),
          options: {
            statuslineRepoBranchIcon: "nf-dev-git_branch",
            statuslineRepoBranchLabel: "on",
          },
        }),
      )?.segments,
    ).toEqual([
      {
        id: "branch",
        parts: [
          repoIcons.branch,
          { kind: "label", text: "on" },
          { kind: "text", text: "main", cut: "branch" },
        ],
      },
    ]);
  });

  test("the pull request number goes on the pill while its switch is on", () => {
    expect(repoPill(input({ repo: repo({ pullRequest: 42 }) }))?.pullRequest).toBe(42);
    expect(
      repoPill(
        input({ repo: repo({ pullRequest: 42 }), options: { statuslinePullRequest: "off" } }),
      ),
    ).not.toHaveProperty("pullRequest");
    for (const pullRequest of [0, -3, 1.5, Number.NaN]) {
      expect(repoPill(input({ repo: repo({ pullRequest }) }))).not.toHaveProperty("pullRequest");
    }
  });
});

// nf-md-robot_outline is U+F167A, so its copy is U+10567A (R5.3); nf-fa-bolt is U+F0E7.
const robotIcon = { kind: "icon", source: 0xf_16_7a, copy: 0x10_56_7a } as const;
const boltIcon = { kind: "icon", source: 0xf0_e7, copy: 0x10_f0_e7 } as const;

const effortSegment = (text: string) =>
  ({ id: "effort", parts: [{ kind: "text", text }] }) as const;
const fastSegment = { id: "fast", parts: [{ kind: "label", text: "fast" }] } as const;

describe("the model pill", () => {
  test("with the defaults: the progress icon of the weekly limit, the name and the effort", () => {
    expect(modelPill(input())).toEqual({
      id: "model",
      colors: pillColors.good,
      parts: [
        { kind: "progressIcon", fraction: 0.4 },
        { kind: "text", text: "Fable 5.2" },
      ],
      segments: [effortSegment("high")],
    });
  });

  test("with no figure of a weekly limit the robot icon shows (DEC-157)", () => {
    for (const weeklyPercent of [undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(modelPill(input({ model: model({ weeklyPercent }) }))?.parts[0]).toEqual(robotIcon);
    }
  });

  test("a model with no name is Claude, as in the script", () => {
    for (const name of [undefined, "", "  "]) {
      expect(modelPill(input({ model: model({ name }) }))?.parts[1]).toEqual({
        kind: "text",
        text: "Claude",
      });
    }
  });

  test("the effort comes from the chain of DEC-151 and DEC-187", () => {
    const welcome = model({ effort: { welcomeText: "Fable 5.2 with xhigh effort" } });
    expect(modelPill(input({ model: welcome }))?.segments).toEqual([effortSegment("xhigh")]);
    const saved = model({
      effort: { savedSettings: { "claude-fable-5-2": { effortLevel: "low" } } },
    });
    expect(modelPill(input({ model: saved }))?.segments).toEqual([effortSegment("low")]);
    expect(modelPill(input({ model: model({ effort: {} }) }))?.segments).toEqual([
      effortSegment("medium"),
    ]);
    const noEffort = model({ effort: { turnStep: {} } });
    expect(modelPill(input({ model: noEffort }))?.segments).toEqual([]);
  });

  test("the effort segment takes its switch, its icon and its label", () => {
    expect(modelPill(input({ options: { statuslineModelEffort: "off" } }))?.segments).toEqual([]);
    expect(
      modelPill(
        input({
          options: {
            statuslineModelEffortIcon: "nf-fa-bolt",
            statuslineModelEffortLabel: "effort",
          },
        }),
      )?.segments,
    ).toEqual([
      {
        id: "effort",
        parts: [boltIcon, { kind: "label", text: "effort" }, { kind: "text", text: "high" }],
      },
    ]);
  });

  test("the fast segment shows with its label while fast mode is on (DEC-166)", () => {
    expect(modelPill(input({ model: model({ fast: true }) }))?.segments).toEqual([
      effortSegment("high"),
      fastSegment,
    ]);
  });

  test("the fast segment does not show while fast mode is off", () => {
    expect(
      modelPill(input({ options: { statuslineModelFastIcon: "nf-fa-bolt" } }))?.segments,
    ).toEqual([effortSegment("high")]);
  });

  test("the fast segment needs its switch and an icon or a label", () => {
    const fast = model({ fast: true });
    expect(
      modelPill(input({ model: fast, options: { statuslineModelFast: "off" } }))?.segments,
    ).toEqual([effortSegment("high")]);
    expect(
      modelPill(input({ model: fast, options: { statuslineModelFastLabel: "none" } }))?.segments,
    ).toEqual([effortSegment("high")]);
    expect(
      modelPill(
        input({
          model: fast,
          options: { statuslineModelFastLabel: "none", statuslineModelFastIcon: "nf-fa-bolt" },
        }),
      )?.segments,
    ).toEqual([effortSegment("high"), { id: "fast", parts: [boltIcon] }]);
    expect(
      modelPill(input({ model: fast, options: { statuslineModelFastLabel: "" } }))?.segments,
    ).toEqual([effortSegment("high"), fastSegment]);
  });

  test("a person's own icon, or none, takes the place of the progress icon", () => {
    expect(modelPill(input({ options: { statuslineModelIcon: "nf-fa-bolt" } }))?.parts[0]).toEqual(
      boltIcon,
    );
    expect(modelPill(input({ options: { statuslineModelIcon: "none" } }))?.parts).toEqual([
      { kind: "text", text: "Fable 5.2" },
    ]);
  });

  test("the label option puts a label after the icon", () => {
    expect(modelPill(input({ options: { statuslineModelLabel: "model" } }))?.parts).toEqual([
      { kind: "progressIcon", fraction: 0.4 },
      { kind: "label", text: "model" },
      { kind: "text", text: "Fable 5.2" },
    ]);
  });

  test("the switch off hides the pill", () => {
    expect(modelPill(input({ options: { statuslineModel: "off" } }))).toBeUndefined();
  });
});

describe("the left group", () => {
  test("is the directory pill, the repo pill and the model pill, in that order", () => {
    const pills = leftPills(input({ repo: repo() }));
    expect(pills.map((pill) => pill.id)).toEqual(["directory", "repo", "model"]);
  });

  test("leaves out each pill that does not show", () => {
    const pills = leftPills(input({ options: { statuslineDirectory: "off" } }));
    expect(pills.map((pill) => pill.id)).toEqual(["model"]);
  });
});

// The fixed cut of R4.1 (DEC-178, DEC-179, DEC-180): with the defaults `on` and 20 cells, a name
// of 21 cells shows 19 cells and `…`. Each name below is the alphabet, so a reader can count it.
const name21 = "abcdefghijklmnopqrstu";
const name20 = "abcdefghijklmnopqrst";
const cut21 = "abcdefghijklmnopqrs…";

type ShownNames = { directory: string; repo: string; branch: string };

function textOf(parts: readonly { kind: string; text?: string }[] | undefined): string {
  return parts?.find((part) => part.kind === "text")?.text ?? "";
}

/** The names that the left group shows for a directory, a project and a branch of one name. */
function shownNames(options: LeftGroupInput["options"], name = name21): ShownNames {
  const [directory, repoOfGroup] = leftPills(
    input({
      directory: `/Users/peter/Dev/${name}`,
      repo: repo({ remote: `git@github.com:example-owner/${name}.git`, branch: name }),
      options,
    }),
  );
  return {
    directory: textOf(directory?.parts),
    repo: textOf(repoOfGroup?.parts),
    branch: textOf(repoOfGroup?.segments[0]?.parts),
  };
}

/** The same text for each of the three names. */
function sameForAll(text: string): ShownNames {
  return { directory: text, repo: text, branch: text };
}

/** The names that show with one value for each of the three cut lengths. */
function withLength(length: unknown): ShownNames {
  return shownNames({
    statuslineDirectoryCutLength: length,
    statuslineRepoCutLength: length,
    statuslineRepoBranchCutLength: length,
  });
}

describe("the fixed cut of a name (R4.1)", () => {
  test("with the defaults, a name of 21 cells shows 19 cells and the mark", () => {
    expect(shownNames({})).toEqual(sameForAll(cut21));
  });

  test("with the defaults, a name of 20 cells shows in full", () => {
    expect(shownNames({}, name20)).toEqual(sameForAll(name20));
  });

  test("each name shows in full while its own switch is off", () => {
    expect(shownNames({ statuslineDirectoryCut: "off" })).toEqual({
      directory: name21,
      repo: cut21,
      branch: cut21,
    });
    expect(shownNames({ statuslineRepoCut: "off" })).toEqual({
      directory: cut21,
      repo: name21,
      branch: cut21,
    });
    expect(shownNames({ statuslineRepoBranchCut: "off" })).toEqual({
      directory: cut21,
      repo: cut21,
      branch: name21,
    });
  });

  test("each name takes its own length", () => {
    expect(
      shownNames({
        statuslineDirectoryCutLength: 12,
        statuslineRepoCutLength: 16,
        statuslineRepoBranchCutLength: 30,
      }),
    ).toEqual({ directory: "abcdefghijk…", repo: "abcdefghijklmno…", branch: name21 });
  });

  test("a length below 9 takes 9: 8 cells and the mark (the agent's choice 25)", () => {
    expect(withLength(5)).toEqual(sameForAll("abcdefgh…"));
    expect(withLength(0)).toEqual(sameForAll("abcdefgh…"));
  });

  test("a length that is not whole takes the whole number below it", () => {
    expect(withLength(12.9)).toEqual(sameForAll("abcdefghijk…"));
  });

  test("a length that is below 0, not finite or no number takes the default 20", () => {
    expect(withLength(-3)).toEqual(sameForAll(cut21));
    expect(withLength(Number.NaN)).toEqual(sameForAll(cut21));
    expect(withLength(Number.POSITIVE_INFINITY)).toEqual(sameForAll(cut21));
    expect(withLength("12")).toEqual(sameForAll(cut21));
  });

  test("a very large length cuts no name", () => {
    expect(withLength(1e9)).toEqual(sameForAll(name21));
  });

  test("a wide character is not split: the name and the mark then take 19 cells", () => {
    // 18 cells, then two wide characters: 22 cells.
    expect(shownNames({}, "abcdefghijklmnopqr日本")).toEqual(sameForAll("abcdefghijklmnopqr…"));
  });

  test("the directory name and the branch name stay names that the width cut can cut further", () => {
    const [directory, repoOfGroup] = leftPills(
      input({ directory: `/Users/peter/Dev/${name21}`, repo: repo({ branch: name21 }) }),
    );
    expect(directory?.parts.at(-1)).toEqual({ kind: "text", text: cut21, cut: "directory" });
    expect(repoOfGroup?.segments[0]?.parts).toEqual([{ kind: "text", text: cut21, cut: "branch" }]);
  });
});
