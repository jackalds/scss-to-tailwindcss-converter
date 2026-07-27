import type { MappedRule } from "./tailwindMapper.js";

export function writeTailwindCss(rules: MappedRule[]): string {
  const blocks = rules.map((r) => `${r.selector} {\n  @apply ${r.tailwindClasses.join(" ")};\n}`);
  return blocks.join("\n\n") + "\n";
}
