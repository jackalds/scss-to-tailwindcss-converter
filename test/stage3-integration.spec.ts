import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";
import type { LlmClient } from "../src/stage3-llm/claudeClient.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stage3-integration");

class FakeLlmClient implements LlmClient {
  async complete(): Promise<unknown> {
    return { utilityClasses: ["bg-red-700"], confidence: 0.9 };
  }
}

class RejectingFakeLlmClient implements LlmClient {
  async complete(): Promise<unknown> {
    return { utilityClasses: ["not-a-real-utility-xyz"], confidence: 0.9 };
  }
}

describe("runConvert with --llm", () => {
  it("merges an LLM-accepted proposal for a control-flow mixin into the final .tw.css output", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stage3-"));
    await copyFile(join(fixtureDir, "alert.scss"), join(workDir, "alert.scss"));

    const report = await runConvert(workDir, { llmClient: new FakeLlmClient() });

    expect(report.unresolved).toEqual([]);

    const css = await readFile(join(workDir, "alert.tw.css"), "utf-8");
    const expected = await readFile(join(fixtureDir, "alert.tw.css"), "utf-8");
    expect(css).toBe(expected);
  });

  it("does not apply a rejected LLM proposal, and reports why", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stage3-"));
    await copyFile(join(fixtureDir, "alert.scss"), join(workDir, "alert.scss"));

    const report = await runConvert(workDir, { llmClient: new RejectingFakeLlmClient() });

    expect(report.unresolved).toHaveLength(1);
    expect(report.unresolved[0].selector).toBe(".alert");
    expect(report.unresolved[0].reason).toMatch(/LLM fallback:.*invalid Tailwind classes/);
  });
});
