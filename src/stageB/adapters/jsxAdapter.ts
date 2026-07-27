import { parse } from "@babel/parser";
import traverse from "@babel/traverse";
import type { TemplateLiteral } from "@babel/types";
import type { ClassAttribute, MarkupAdapter } from "./types.js";

function extractTemplateLiteralText(node: TemplateLiteral): string {
  return node.quasis.map((quasi) => quasi.value.raw).join(" ");
}

function findClassAttributes(source: string): ClassAttribute[] {
  const ast = parse(source, { sourceType: "module", plugins: ["jsx", "typescript"] });
  const results: ClassAttribute[] = [];

  traverse(ast, {
    JSXAttribute(path) {
      const node = path.node;
      if (node.name.type !== "JSXIdentifier" || node.name.name !== "className") return;
      if (node.start == null || node.end == null) return;

      const { start, end } = node;

      if (node.value?.type === "StringLiteral") {
        results.push({ start, end, value: node.value.value, isStatic: true });
        return;
      }

      if (node.value?.type === "JSXExpressionContainer") {
        const expr = node.value.expression;

        if (expr.type === "StringLiteral") {
          results.push({ start, end, value: expr.value, isStatic: true });
          return;
        }

        if (expr.type === "TemplateLiteral") {
          results.push({ start, end, value: extractTemplateLiteralText(expr), isStatic: false });
          return;
        }

        results.push({ start, end, value: "", isStatic: false });
      }
    },
  });

  return results;
}

function renderClassAttribute(value: string): string {
  return `className="${value}"`;
}

export const jsxAdapter: MarkupAdapter = {
  extensions: [".jsx", ".tsx"],
  findClassAttributes,
  renderClassAttribute,
};
