import { parse as parseSfc } from "@vue/compiler-sfc";
import { parse as parseTemplate, NodeTypes, type RootNode, type TemplateChildNode } from "@vue/compiler-dom";
import type { ClassAttribute, MarkupAdapter } from "./types.js";

const QUOTED_STRING = /['"]([^'"]*)['"]/g;

function extractQuotedLiterals(source: string): string {
  return [...source.matchAll(QUOTED_STRING)].map((match) => match[1]).join(" ");
}

function findClassAttributes(source: string): ClassAttribute[] {
  const { descriptor } = parseSfc(source);
  const template = descriptor.template;
  if (!template) return [];

  const baseOffset = template.loc.start.offset;
  const ast = parseTemplate(template.content);
  const results: ClassAttribute[] = [];

  function walk(node: RootNode | TemplateChildNode): void {
    if (node.type === NodeTypes.ELEMENT) {
      for (const prop of node.props) {
        if (prop.type === NodeTypes.ATTRIBUTE && prop.name === "class") {
          results.push({
            start: baseOffset + prop.loc.start.offset,
            end: baseOffset + prop.loc.end.offset,
            value: prop.value?.content ?? "",
            isStatic: true,
          });
        } else if (
          prop.type === NodeTypes.DIRECTIVE &&
          prop.name === "bind" &&
          prop.arg?.type === NodeTypes.SIMPLE_EXPRESSION &&
          prop.arg.content === "class"
        ) {
          const expSource = prop.exp?.type === NodeTypes.SIMPLE_EXPRESSION ? prop.exp.content : "";
          results.push({
            start: baseOffset + prop.loc.start.offset,
            end: baseOffset + prop.loc.end.offset,
            value: extractQuotedLiterals(expSource),
            isStatic: false,
          });
        }
      }
    }

    if ("children" in node) {
      for (const child of node.children) {
        if (typeof child === "object" && child !== null && "type" in child) {
          walk(child as RootNode | TemplateChildNode);
        }
      }
    }
  }

  walk(ast);
  return results;
}

function renderClassAttribute(value: string): string {
  return `class="${value}"`;
}

export const vueAdapter: MarkupAdapter = {
  extensions: [".vue"],
  findClassAttributes,
  renderClassAttribute,
};
