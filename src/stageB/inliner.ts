import type { Root } from "postcss";
import type { ClassAttribute, MarkupAdapter } from "./adapters/types.js";
import type { MappedRule } from "../stageA/tailwindMapper.js";
import { buildUsageIndex } from "./usageIndex.js";
import { classifyClassNames, isSimpleClassSelector, type MigrationDecision } from "./ambiguityRules.js";

export interface InlineResult {
  rewrittenMarkup: Map<string, string>;
  migratedSelectors: string[];
  decisions: MigrationDecision[];
}

function resolveAdapter(file: string, adapters: MarkupAdapter[]): MarkupAdapter | undefined {
  return adapters.find((adapter) => adapter.extensions.some((ext) => file.endsWith(ext)));
}

export function inlineMarkup(
  markupSources: Map<string, string>,
  mapped: MappedRule[],
  adapters: MarkupAdapter[],
): InlineResult {
  const attributesByFile = new Map<string, ClassAttribute[]>();
  const adapterByFile = new Map<string, MarkupAdapter>();

  for (const [file, source] of markupSources) {
    const adapter = resolveAdapter(file, adapters);
    if (!adapter) continue;
    adapterByFile.set(file, adapter);
    attributesByFile.set(file, adapter.findClassAttributes(source));
  }

  // Built once across every file/adapter, so a class used dynamically in one
  // file type still marks it unsafe to migrate anywhere else.
  const usageIndex = buildUsageIndex(attributesByFile);

  const classNameToTailwind = new Map<string, string[]>();
  for (const rule of mapped) {
    if (isSimpleClassSelector(rule.selector)) {
      classNameToTailwind.set(rule.selector.slice(1), rule.tailwindClasses);
    }
  }

  const decisions = classifyClassNames([...classNameToTailwind.keys()], usageIndex);
  const safeClassNames = new Set(decisions.filter((d) => d.safe).map((d) => d.className));

  const rewrittenMarkup = new Map<string, string>();

  for (const [file, source] of markupSources) {
    const adapter = adapterByFile.get(file);
    if (!adapter) continue;

    const attrs = attributesByFile.get(file) ?? [];
    let result = source;
    let changed = false;

    for (const attr of [...attrs].sort((a, b) => b.start - a.start)) {
      if (!attr.isStatic) continue;

      const tokens = attr.value.split(/\s+/).filter(Boolean);
      let tokenChanged = false;
      const newTokens = tokens.flatMap((token) => {
        if (safeClassNames.has(token)) {
          tokenChanged = true;
          return classNameToTailwind.get(token)!;
        }
        return [token];
      });

      if (!tokenChanged) continue;

      result = result.slice(0, attr.start) + adapter.renderClassAttribute(newTokens.join(" ")) + result.slice(attr.end);
      changed = true;
    }

    if (changed) rewrittenMarkup.set(file, result);
  }

  const migratedSelectors = [...safeClassNames].map((name) => `.${name}`);

  return { rewrittenMarkup, migratedSelectors, decisions };
}

export function pruneMigratedRules(root: Root, migratedSelectors: Set<string>): void {
  for (const node of [...(root.nodes ?? [])]) {
    if (node.type === "rule" && migratedSelectors.has(node.selector.trim())) {
      node.remove();
    } else if (node.type === "atrule" && node.name === "media") {
      for (const child of [...(node.nodes ?? [])]) {
        if (child.type === "rule" && migratedSelectors.has(child.selector.trim())) {
          child.remove();
        }
      }
      if ((node.nodes ?? []).length === 0) node.remove();
    }
  }
}
