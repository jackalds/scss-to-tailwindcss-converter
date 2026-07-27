export interface LlmClient {
  complete(prompt: string): Promise<unknown>;
}

const TOOL_NAME = "propose_tailwind_classes";
const DEFAULT_MODEL = "claude-sonnet-5";

export class AnthropicLlmClient implements LlmClient {
  private apiKey: string;
  private model: string;

  constructor(options?: { apiKey?: string; model?: string }) {
    this.apiKey = options?.apiKey ?? process.env.ANTHROPIC_API_KEY ?? "";
    this.model = options?.model ?? DEFAULT_MODEL;
  }

  async complete(prompt: string): Promise<unknown> {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const client = new Anthropic({ apiKey: this.apiKey });

    const response = await client.messages.create({
      model: this.model,
      max_tokens: 1024,
      tools: [
        {
          name: TOOL_NAME,
          description: "Propose Tailwind CSS utility classes equivalent to the given SCSS construct.",
          input_schema: {
            type: "object",
            properties: {
              utilityClasses: { type: "array", items: { type: "string" } },
              confidence: { type: "number" },
              explanation: { type: "string" },
            },
            required: ["utilityClasses", "confidence"],
          },
        },
      ],
      tool_choice: { type: "tool", name: TOOL_NAME },
      messages: [{ role: "user", content: prompt }],
    });

    const toolUse = response.content.find((block) => block.type === "tool_use");
    return toolUse?.input;
  }
}
