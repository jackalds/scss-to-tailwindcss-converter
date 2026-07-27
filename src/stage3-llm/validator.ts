import postcss from "postcss";
import tailwindcss from "tailwindcss";

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export async function validateTailwindClasses(classes: string[]): Promise<ValidationResult> {
  const css = `.__llm_check__ { @apply ${classes.join(" ")}; }`;

  try {
    await postcss([tailwindcss({ content: [], theme: {}, plugins: [] })]).process(css, { from: undefined });
    return { valid: true };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}
