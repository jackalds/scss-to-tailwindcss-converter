import type { IRRule } from "./nestingFlattener.js";

export function resolveExtends(rules: IRRule[]): IRRule[] {
  const baseRuleBySelector = new Map<string, IRRule>();
  for (const rule of rules) {
    if (!rule.mediaCtx && !rule.pseudoCtx) {
      baseRuleBySelector.set(rule.selector, rule);
    }
  }

  const resolved: IRRule[] = rules.map((rule) => {
    const declarations = [...rule.declarations];
    const unresolved = rule.unresolved ? [...rule.unresolved] : [];

    for (const target of rule.extendTargets ?? []) {
      const targetRule = baseRuleBySelector.get(target);
      if (!targetRule) {
        unresolved.push({ reason: `@extend target not found: ${target}`, raw: `@extend ${target}` });
        continue;
      }
      declarations.unshift(...targetRule.declarations);
    }

    return {
      selector: rule.selector,
      mediaCtx: rule.mediaCtx,
      pseudoCtx: rule.pseudoCtx,
      declarations,
      unresolved: unresolved.length ? unresolved : undefined,
    };
  });

  return resolved.filter((r) => !r.selector.startsWith("%"));
}
