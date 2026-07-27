import { describe, expect, it } from "vitest";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { LlmClient } from "../src/stage3-llm/claudeClient.js";
import { resolveWithLlm } from "../src/stage3-llm/fallbackResolver.js";
import type { UnresolvedTask } from "../src/stageA/unresolved.js";

class FakeLlmClient implements LlmClient {
  callCount = 0;

  constructor(private response: unknown) {}

  async complete(): Promise<unknown> {
    this.callCount++;
    return this.response;
  }
}

const task: UnresolvedTask = {
  selector: ".alert",
  reason: "mixin 'alert-variant' uses control flow or nested rules, not supported by the deterministic pipeline",
  raw: "@include alert-variant($danger)",
};

const context = {
  variables: { danger: "#b91c1c" },
  theme: { colors: { danger: "#b91c1c" } },
};

describe("resolveWithLlm", () => {
  it("accepts a high-confidence response whose classes are valid Tailwind utilities", async () => {
    const client = new FakeLlmClient({
      utilityClasses: ["bg-red-100", "text-red-700", "p-4"],
      confidence: 0.92,
      explanation: "Maps the alert-variant mixin to Tailwind's red palette.",
    });

    const result = await resolveWithLlm(task, client, context);

    expect(result.accepted).toBe(true);
    expect(result.utilityClasses).toEqual(["bg-red-100", "text-red-700", "p-4"]);
  });

  it("rejects a response containing an invalid Tailwind utility class, without applying it", async () => {
    const client = new FakeLlmClient({
      utilityClasses: ["not-a-real-utility-xyz"],
      confidence: 0.95,
    });

    const result = await resolveWithLlm(task, client, context);

    expect(result.accepted).toBe(false);
    expect(result.utilityClasses).toBeUndefined();
    expect(result.rejectionReason).toMatch(/invalid Tailwind classes/);
  });

  it("rejects a response below the confidence threshold", async () => {
    const client = new FakeLlmClient({
      utilityClasses: ["bg-red-100"],
      confidence: 0.4,
    });

    const result = await resolveWithLlm(task, client, context);

    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/confidence/);
  });

  it("rejects a response that doesn't match the expected schema", async () => {
    const client = new FakeLlmClient({ classes: ["bg-red-100"] });

    const result = await resolveWithLlm(task, client, context);

    expect(result.accepted).toBe(false);
    expect(result.rejectionReason).toMatch(/schema/);
  });

  it("caches accepted responses by prompt content-hash, avoiding a repeat LLM call", async () => {
    const cacheDir = await mkdtemp(join(tmpdir(), "scss-tw-cache-"));
    const client = new FakeLlmClient({ utilityClasses: ["p-4"], confidence: 0.9 });

    await resolveWithLlm(task, client, { ...context, cacheDir });
    await resolveWithLlm(task, client, { ...context, cacheDir });

    expect(client.callCount).toBe(1);
  });
});
