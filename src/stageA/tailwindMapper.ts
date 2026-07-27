import { TailwindConverter, type TailwindConverterConfig } from "css-to-tailwindcss";
import type { IRRule } from "./nestingFlattener.js";

export interface MappedRule {
  selector: string;
  tailwindClasses: string[];
}

export interface MappingResult {
  mapped: MappedRule[];
  unmapped: IRRule[];
}

function serializeRule(rule: IRRule): string {
  const selector = `${rule.selector}${rule.pseudoCtx ?? ""}`;
  const body = rule.declarations.map((d) => `  ${d.prop}: ${d.value};`).join("\n");
  const block = `${selector} {\n${body}\n}`;
  return rule.mediaCtx ? `@media ${rule.mediaCtx} {\n${block}\n}` : block;
}

export async function mapRulesToTailwind(
  rules: IRRule[],
  config?: Partial<TailwindConverterConfig>,
): Promise<MappingResult> {
  const converter = new TailwindConverter({ remInPx: 16, ...config });

  const inputCss = rules.map(serializeRule).join("\n\n");
  const { nodes } = await converter.convertCSS(inputCss);

  const mapped: MappedRule[] = nodes.map((node) => ({
    selector: node.rule.selector,
    tailwindClasses: node.tailwindClasses,
  }));

  const mappedSelectors = new Set(mapped.map((m) => m.selector));
  const unmapped = rules.filter((r) => !mappedSelectors.has(r.selector));

  return { mapped, unmapped };
}
