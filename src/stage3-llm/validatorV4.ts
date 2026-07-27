import postcss from "postcss";
import tailwindcssPostcss from "@tailwindcss/postcss";
import { join } from "node:path";
import { getV4ScratchDir } from "../stageA/v4/scratchDir.js";
import { writeThemeCss } from "../stageA/v4/themeWriterV4.js";
import type { ThemeExtend } from "../stageA/themeModel.js";

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export async function validateTailwindClassesV4(
  classes: string[],
  theme: ThemeExtend = {},
): Promise<ValidationResult> {
  const scratchDir = getV4ScratchDir();
  const themeCss = Object.keys(theme).length > 0 ? writeThemeCss(theme) : "";

  const css = [`@import "tailwindcss-v4";`, themeCss, `.__llm_check__ { @apply ${classes.join(" ")}; }`].join("\n");

  try {
    await postcss([tailwindcssPostcss({ base: scratchDir })]).process(css, {
      from: join(scratchDir, "validate.css"),
    });
    return { valid: true };
  } catch (err) {
    return { valid: false, error: (err as Error).message };
  }
}
