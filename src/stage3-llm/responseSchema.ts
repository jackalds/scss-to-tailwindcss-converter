import { z } from "zod";

export const LlmResponseSchema = z.object({
  utilityClasses: z.array(z.string()).min(1),
  confidence: z.number().min(0).max(1),
  explanation: z.string().optional(),
});

export type LlmResponse = z.infer<typeof LlmResponseSchema>;
