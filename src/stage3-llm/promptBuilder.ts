import type { UnresolvedTask } from "../stageA/unresolved.js";

export interface PromptContext {
  variables: Record<string, string>;
  theme: Record<string, Record<string, string>>;
}

export function buildPrompt(task: UnresolvedTask, context: PromptContext): string {
  return `You are helping migrate a SCSS codebase to Tailwind CSS utility classes.

A construct in the SCSS source could not be resolved by the deterministic converter:

  Selector: ${task.selector ?? "(file-level, no single selector)"}
  Reason: ${task.reason}
  Raw SCSS: ${task.raw}

Resolved SCSS variables available in scope:
${JSON.stringify(context.variables, null, 2)}

Tailwind theme tokens already extracted from this project (theme.extend):
${JSON.stringify(context.theme, null, 2)}

Propose the Tailwind CSS utility classes (or arbitrary-value classes like m-[17px] if no token
matches) that reproduce this construct's visual effect. Only propose classes you are confident are
valid Tailwind utilities. If you cannot confidently resolve this, set confidence low and explain why.`;
}
