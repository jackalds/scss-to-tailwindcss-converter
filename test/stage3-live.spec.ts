import { describe, expect, it } from "vitest";
import { AnthropicLlmClient } from "../src/stage3-llm/claudeClient.js";
import { resolveWithLlm } from "../src/stage3-llm/fallbackResolver.js";

const runLive = process.env.RUN_LIVE_LLM_TESTS === "1";

describe.skipIf(!runLive)("AnthropicLlmClient (live API)", () => {
  it("resolves a real unresolved construct via the Claude API", async () => {
    const client = new AnthropicLlmClient();

    const result = await resolveWithLlm(
      {
        selector: ".alert",
        reason: "mixin 'alert-variant' uses control flow, not supported by the deterministic pipeline",
        raw: "@include alert-variant($danger)",
      },
      client,
      {
        variables: { danger: "#b91c1c" },
        theme: { colors: { danger: "#b91c1c" } },
      },
    );

    expect(result.accepted).toBe(true);
    expect(result.utilityClasses?.length).toBeGreaterThan(0);
  });
});
