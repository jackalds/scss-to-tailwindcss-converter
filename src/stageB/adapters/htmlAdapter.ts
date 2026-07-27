import { parse, type DefaultTreeAdapterMap } from "parse5";
import type { ClassAttribute, MarkupAdapter } from "./types.js";

const TEMPLATE_MARKERS = ["{{", "{%", "<%", "${", "#{"];

function looksDynamic(value: string): boolean {
  return TEMPLATE_MARKERS.some((marker) => value.includes(marker));
}

function findClassAttributes(source: string): ClassAttribute[] {
  const document = parse(source, { sourceCodeLocationInfo: true });
  const results: ClassAttribute[] = [];

  function walk(node: DefaultTreeAdapterMap["node"]): void {
    if ("attrs" in node) {
      const classAttr = node.attrs.find((a) => a.name === "class");
      const loc = node.sourceCodeLocation?.attrs?.class;
      if (classAttr && loc) {
        results.push({
          start: loc.startOffset,
          end: loc.endOffset,
          value: classAttr.value,
          isStatic: !looksDynamic(classAttr.value),
        });
      }
    }
    if ("childNodes" in node) {
      for (const child of node.childNodes) walk(child);
    }
  }

  walk(document);
  return results;
}

function renderClassAttribute(value: string): string {
  return `class="${value}"`;
}

export const htmlAdapter: MarkupAdapter = {
  extensions: [".html"],
  findClassAttributes,
  renderClassAttribute,
};
