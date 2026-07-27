import type { Root } from "postcss";
import { parseScss } from "./scssParser.js";
import { resolveVariables, type ScssMap } from "./variableResolver.js";
import { flattenNesting, type IRRule } from "./nestingFlattener.js";
import { resolveExtends } from "./extendResolver.js";
import type { UnresolvedNote } from "./substitute.js";
import type { ModuleResolution } from "./moduleResolver.js";

export interface IR {
  variables: Record<string, string>;
  maps: ScssMap[];
  rules: IRRule[];
  fileUnresolved: UnresolvedNote[];
}

export type { ScssMap } from "./variableResolver.js";
export type { Declaration, UnresolvedNote, IRRule } from "./nestingFlattener.js";

function detectFileLevelIssues(root: Root): UnresolvedNote[] {
  const notes: UnresolvedNote[] = [];

  for (const node of root.nodes ?? []) {
    if (node.type === "atrule" && (node.name === "use" || node.name === "forward")) {
      notes.push({
        reason: `@${node.name} module resolution is not supported by the deterministic pipeline`,
        raw: `@${node.name} ${node.params}`,
      });
    }
  }

  return notes;
}

export function buildIR(source: string, filePath?: string, moduleResolution?: ModuleResolution): IR {
  const root = parseScss(source, filePath);
  const { variables, maps } = resolveVariables(root, moduleResolution?.variables);
  const rawRules = flattenNesting(root, variables, moduleResolution?.mixins, moduleResolution?.variables);
  const rules = resolveExtends(rawRules);
  const fileUnresolved = moduleResolution ? moduleResolution.unresolved : detectFileLevelIssues(root);
  return { variables, maps, rules, fileUnresolved };
}
