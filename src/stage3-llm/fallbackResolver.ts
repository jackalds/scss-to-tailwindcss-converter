import type { UnresolvedTask } from "../stageA/unresolved.js";
import type { LlmClient } from "./claudeClient.js";
import { buildPrompt, type PromptContext } from "./promptBuilder.js";
import { LlmResponseSchema } from "./responseSchema.js";
import { validateTailwindClasses } from "./validator.js";
import { getCached, setCached } from "./cache.js";

export interface FallbackOptions extends PromptContext {
  confidenceThreshold?: number;
  cacheDir?: string;
  validate?: (classes: string[]) => Promise<{ valid: boolean; error?: string }>;
}

export interface FallbackResult {
  task: UnresolvedTask;
  accepted: boolean;
  utilityClasses?: string[];
  rejectionReason?: string;
}

const DEFAULT_CONFIDENCE_THRESHOLD = 0.7;

export async function resolveWithLlm(
  task: UnresolvedTask,
  client: LlmClient,
  options: FallbackOptions,
): Promise<FallbackResult> {
  const threshold = options.confidenceThreshold ?? DEFAULT_CONFIDENCE_THRESHOLD;
  const prompt = buildPrompt(task, options);

  let raw: unknown = options.cacheDir ? getCached(options.cacheDir, prompt) : undefined;
  if (raw === undefined) {
    raw = await client.complete(prompt);
    if (options.cacheDir) setCached(options.cacheDir, prompt, raw);
  }

  const parsed = LlmResponseSchema.safeParse(raw);
  if (!parsed.success) {
    return { task, accepted: false, rejectionReason: "LLM response did not match the expected schema" };
  }

  if (parsed.data.confidence < threshold) {
    return {
      task,
      accepted: false,
      rejectionReason: `LLM confidence ${parsed.data.confidence} is below the threshold ${threshold}`,
    };
  }

  const validate = options.validate ?? validateTailwindClasses;
  const validation = await validate(parsed.data.utilityClasses);
  if (!validation.valid) {
    return {
      task,
      accepted: false,
      rejectionReason: `LLM proposed invalid Tailwind classes: ${validation.error}`,
    };
  }

  return { task, accepted: true, utilityClasses: parsed.data.utilityClasses };
}
