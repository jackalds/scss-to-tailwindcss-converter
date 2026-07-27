import type { ClassAttribute } from "./adapters/types.js";

export interface FileClassAttribute extends ClassAttribute {
  file: string;
}

export function buildUsageIndex(attributesByFile: Map<string, ClassAttribute[]>): Map<string, FileClassAttribute[]> {
  const index = new Map<string, FileClassAttribute[]>();

  for (const [file, attrs] of attributesByFile) {
    for (const attr of attrs) {
      for (const className of attr.value.split(/\s+/).filter(Boolean)) {
        const list = index.get(className) ?? [];
        list.push({ ...attr, file });
        index.set(className, list);
      }
    }
  }

  return index;
}
