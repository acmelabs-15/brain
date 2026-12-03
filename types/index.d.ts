// The state declaration of the Brain mod. Claude Code reads it only at this path (RES-288).
// Each key starts with the name of its feature, such as `statuslineTick` (DEC-164).
// The file imports nothing, so each shape is written here in full. `mod/statusline/atoms.ts` has
// the same shapes as types of the mod. A value is JSON only, and a field with `?` is absent while
// the mod does not know it (SPEC-010 R16.2).
declare module "claude-code" {
  interface PluginState {
    brain: {
      /** The flag of the session-end message, kept with `lasts: "transcript"` (SPEC-010 R8.4). */
      statuslineSessionEnd: "open" | "sent" | { compactedAtTokens: number };
      /**
       * The fixed cut of the directory name for this session only, which the key `t` of the
       * directory pill sets (SPEC-010 R15.6, agent's choice 42). It has no `lasts`: it stays
       * through a reload of the mod and ends with the session. Absent: the option decides.
       */
      statuslineSessionDirectoryCut: "on" | "off";
      /**
       * The values that Claude Code owns (SPEC-010 R16.2): the session read and the hooks of
       * R16.3 write them, and the draw of the statusline reads them.
       */
      statuslineSession: {
        directory: string;
        modelId?: string;
        modelName?: string;
        /** The last `turn.step` of the main conversation (R16.9). */
        effortStep?: { level?: string };
        /** The last text of the live `Welcome` site (R16.9). */
        effortWelcome?: string;
        /** The newer one of the two notes of the effort level. */
        effortNewer?: "step" | "welcome";
        /** `CLAUDE_CODE_EFFORT_LEVEL`, read at the start. */
        effortVariable?: string;
        /** The saved setting of this model. */
        effortSaved?: string;
        /** Fast mode is on; absent with no `fast` row. */
        fast?: boolean;
        context: { tokens?: number; window: number };
        usageLimits: readonly { kind: string; percentUsed: number; resetsAt?: string }[];
      };
      /**
       * The git facts of SPEC-010 R2 and the pull request number, as `RepoInput` of
       * `pills-left.ts` has them, or `null` outside a git working copy (R16.2).
       */
      statuslineRepo: {
        root: string;
        mainRoot?: string | null;
        branch?: string | null;
        revision?: string | null;
        defaultBranch?: string | null;
        remote?: string | null;
        markers: readonly (
          | "rebase-merge"
          | "rebase-apply"
          | "MERGE_HEAD"
          | "CHERRY_PICK_HEAD"
          | "REVERT_HEAD"
          | "BISECT_LOG"
        )[];
        savedHead?: string;
        pullRequest?: number;
      } | null;
      /**
       * Only what the account pills draw (SPEC-010 R16.7, agent's choice 81). Each plugin can read
       * it, so it holds no token, no handle, no account id and no organization id. A session with
       * no account data (R6.7) has the two facts and no figures.
       */
      statuslineAccount: {
        /**
         * The usage credits pill shows (R2.6): its option is on, the person has a login, and the
         * config file of Claude Code does not say that usage credits are off.
         */
        creditsPillShows: boolean;
        /**
         * Usage credits are off by the config file of Claude Code (R2.6), in a session that takes
         * part in the account data: the rule for fast mode reads it (R15.7).
         */
        creditsOff: boolean;
        /** The figures of the last usage answer; absent with no answer. */
        usage?: {
          /** The time of the answer, in milliseconds since 1970, for the age limit of R6.6. */
          answeredAt: number;
          fiveHour?: { percentUsed: number; resetsAt?: string };
          sevenDay?: { percentUsed: number; resetsAt?: string };
          /** The used share of the weekly limit of the model of the session alone (R6.4). */
          modelWeeklyPercent?: number;
          /** The used share of the weekly limit for all models (R6.4). */
          allModelsWeeklyPercent?: number;
        };
        /** The figures of the last credits answer, in US dollars; absent with no answer. */
        credits?: {
          /** The time of the credits answer, in milliseconds since 1970 (R6.6). */
          answeredAt: number;
          leftUsd: number;
          autoReloadUsd?: number;
          /** From the usage answer; absent while the usage credits pill has no amounts. */
          usedUsd?: number;
          monthlyLimitUsd?: number;
        };
      };
      /**
       * The two gates of SPEC-010 R1.2 that the mod reads, three facts that are fixed for a
       * process, and reduced motion, the setting `prefersReducedMotion` (R16.2): the gate read
       * writes them.
       */
      statuslineHost: {
        commandSet: boolean;
        isScreenReader: boolean;
        version?: string;
        platform?: string;
        testDialog: boolean;
        reducedMotion: boolean;
      };
      /**
       * The keyboard focus of SPEC-010 R15 (R16.8): the focus state of `focus.ts` as JSON, with
       * the dialog of `dialogs.ts` and the facts that a key and a dialog read.
       */
      statuslineFocus: {
        draws: boolean;
        shown: readonly ("directory" | "model")[];
        stop?: "directory" | "model";
        /**
         * `bodyRow` is the first body row of the dialog (R15.5); absent: 0. `bodyTarget` is the
         * row that the body moves to, only while a move runs (R16.11).
         */
        dialog?:
          | {
              kind: "directory";
              pill: "directory";
              chosen: number;
              bodyRow?: number;
              bodyTarget?: number;
            }
          | {
              kind: "multiSelectTest";
              pill: "directory";
              chosen: readonly number[];
              cursor: number;
              bodyRow?: number;
              bodyTarget?: number;
            }
          | {
              kind: "model";
              pill: "model";
              focused: "model" | "effort" | "fastMode";
              chosen: { model: number; effort: number; fastMode: number };
              bodyRow?: number;
              bodyTarget?: number;
            };
        dialogInPane: boolean;
        paneOpen: boolean;
        bandHidden: boolean;
        /**
         * The size and the renderer of the band, by its last draw (R16.8). Absent while the
         * focus is off.
         */
        band?: { columns: number; maxRows: number; isFullscreen: boolean };
        /** Absent while the focus is off. */
        facts?: {
          directory: string;
          directoryNameIsLong: boolean;
          directoryCutOptionOn: boolean;
          directoryCutOn: boolean;
          platform?: string;
          fastRow?: boolean;
          modelId?: string;
          effort?: string;
          accountCanRunFastMode: boolean;
          testDialog: boolean;
          reducedMotion: boolean;
        };
      };
    };
  }
}
