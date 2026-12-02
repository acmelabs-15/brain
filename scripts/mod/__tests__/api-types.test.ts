import { describe, expect, test } from "bun:test";

import { sessionConfig, sessionEnv } from "../api-types";

describe("the session that writes the mods API types", () => {
  test("reads no login and sends no model request", () => {
    const env = sessionEnv("/tmp/brain-config");
    expect(env.CLAUDE_CONFIG_DIR).toBe("/tmp/brain-config");
    expect(env.ANTHROPIC_API_KEY).toBe("sk-ant-dummy-000000000000000000000000000000");
    expect(env.ANTHROPIC_BASE_URL).toBe("http://127.0.0.1:9");
    expect(env.CLAUDE_CODE_DISABLE_TERMINAL_TITLE).toBe("1");
    expect(Object.keys(env)).not.toContain("ANTHROPIC_AUTH_TOKEN");
  });

  test("starts with no question: onboarding done, the project trusted, the dummy key approved", () => {
    expect(JSON.parse(sessionConfig("/tmp/project"))).toEqual({
      hasCompletedOnboarding: true,
      theme: "dark",
      customApiKeyResponses: { approved: ["00000000000000000000"], rejected: [] },
      projects: {
        "/tmp/project": { hasTrustDialogAccepted: true, hasCompletedProjectOnboarding: true },
      },
    });
  });
});
