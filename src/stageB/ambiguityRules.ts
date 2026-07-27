import type { FileClassAttribute } from "./usageIndex.js";

export interface MigrationDecision {
  className: string;
  safe: boolean;
  reason?: string;
}

const SIMPLE_CLASS_SELECTOR = /^\.[a-zA-Z][a-zA-Z0-9_-]*$/;

export function isSimpleClassSelector(selector: string): boolean {
  return SIMPLE_CLASS_SELECTOR.test(selector);
}

export function classifyClassNames(
  candidateClassNames: string[],
  usageIndex: Map<string, FileClassAttribute[]>,
): MigrationDecision[] {
  return candidateClassNames.map((className) => {
    const usages = usageIndex.get(className) ?? [];

    if (usages.length === 0) {
      return { className, safe: false, reason: "class not found in any scanned markup file" };
    }

    if (usages.some((usage) => !usage.isStatic)) {
      return { className, safe: false, reason: "class appears in a dynamic/templated class attribute" };
    }

    return { className, safe: true };
  });
}
