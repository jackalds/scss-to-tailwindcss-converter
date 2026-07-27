import { parse, type AST } from "svelte/compiler";
import type { ClassAttribute, MarkupAdapter } from "./types.js";

const FRAGMENT_PROPS = ["fragment", "body", "consequent", "alternate", "pending", "then", "catch", "fallback"];

function getChildFragments(node: Record<string, unknown>): AST.Fragment[] {
  const fragments: AST.Fragment[] = [];
  for (const prop of FRAGMENT_PROPS) {
    const value = node[prop];
    if (value && typeof value === "object" && (value as { type?: string }).type === "Fragment") {
      fragments.push(value as AST.Fragment);
    }
  }
  return fragments;
}

function walk(node: AST.Fragment | Record<string, unknown>, results: ClassAttribute[]): void {
  if ((node as AST.Fragment).type === "Fragment") {
    for (const child of (node as AST.Fragment).nodes) {
      walk(child as unknown as Record<string, unknown>, results);
    }
    return;
  }

  const attributes = (node as { attributes?: unknown[] }).attributes;
  if (Array.isArray(attributes)) {
    for (const attr of attributes as Array<AST.Attribute | AST.ClassDirective | Record<string, unknown>>) {
      if ((attr as { type: string }).type === "Attribute" && (attr as AST.Attribute).name === "class") {
        const attribute = attr as AST.Attribute;
        if (Array.isArray(attribute.value)) {
          const isStatic = attribute.value.every((part) => part.type === "Text");
          const value = attribute.value
            .filter((part): part is AST.Text => part.type === "Text")
            .map((part) => part.data)
            .join("");
          results.push({ start: attribute.start, end: attribute.end, value, isStatic });
        }
      } else if ((attr as { type: string }).type === "ClassDirective") {
        const directive = attr as AST.ClassDirective;
        results.push({ start: directive.start, end: directive.end, value: directive.name, isStatic: false });
      }
    }
  }

  for (const fragment of getChildFragments(node as Record<string, unknown>)) {
    walk(fragment, results);
  }
}

function findClassAttributes(source: string): ClassAttribute[] {
  const root = parse(source, { modern: true });
  const results: ClassAttribute[] = [];
  walk(root.fragment, results);
  return results;
}

function renderClassAttribute(value: string): string {
  return `class="${value}"`;
}

export const svelteAdapter: MarkupAdapter = {
  extensions: [".svelte"],
  findClassAttributes,
  renderClassAttribute,
};
