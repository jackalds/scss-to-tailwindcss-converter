import type { AtRule, Root, Rule } from "postcss";
import { splitTopLevel } from "./utils.js";
import { substituteValue, type Declaration, type UnresolvedNote } from "./substitute.js";
import { collectMixinDefinitions, expandInclude, type MixinDef } from "./mixinResolver.js";

export type { Declaration, UnresolvedNote };

export interface IRRule {
  selector: string;
  mediaCtx?: string;
  pseudoCtx?: string;
  declarations: Declaration[];
  unresolved?: UnresolvedNote[];
  extendTargets?: string[];
}

function splitPseudo(selector: string): { base: string; pseudo?: string } {
  const match = selector.match(/^(.*?)((?:::?[a-zA-Z-][a-zA-Z0-9-]*(?:\([^()]*\))?)+)$/);
  if (!match || !match[1]) return { base: selector };
  return { base: match[1], pseudo: match[2] };
}

function combineSelectors(parents: string[] | null, childSelectorRaw: string): string[] {
  const children = splitTopLevel(childSelectorRaw, ",")
    .map((s) => s.trim())
    .filter(Boolean);

  if (parents === null) return children;

  const result: string[] = [];
  for (const parent of parents) {
    for (const child of children) {
      result.push(child.includes("&") ? child.split("&").join(parent) : `${parent} ${child}`);
    }
  }
  return result;
}

function parseExtendTarget(rawParams: string): string {
  return rawParams.replace(/\s*!optional\s*$/, "").trim();
}

function walk(
  node: Root | Rule | AtRule,
  parentSelectors: string[] | null,
  mediaCtx: string | undefined,
  variables: Record<string, string>,
  mixins: Map<string, MixinDef>,
  moduleVariables: Map<string, Record<string, string>> | undefined,
  out: IRRule[],
): void {
  for (const child of node.nodes ?? []) {
    if (child.type === "rule") {
      const selectors = combineSelectors(parentSelectors, child.selector);

      const declarations: Declaration[] = [];
      const unresolved: UnresolvedNote[] = [];
      const extendTargets: string[] = [];

      for (const member of child.nodes ?? []) {
        if (member.type === "decl") {
          if (member.prop.startsWith("$")) continue;
          const { value, unresolvedReason } = substituteValue(member.value, variables, moduleVariables);
          declarations.push({ prop: member.prop, value });
          if (unresolvedReason) {
            unresolved.push({ reason: unresolvedReason, raw: `${member.prop}: ${member.value}` });
          }
        } else if (member.type === "atrule" && member.name === "include") {
          const result = expandInclude(member.params, mixins, variables, moduleVariables);
          declarations.push(...result.declarations);
          unresolved.push(...result.unresolved);
        } else if (member.type === "atrule" && member.name === "extend") {
          extendTargets.push(parseExtendTarget(member.params));
        }
      }

      if (declarations.length > 0 || extendTargets.length > 0 || unresolved.length > 0) {
        for (const rawSelector of selectors) {
          const { base, pseudo } = splitPseudo(rawSelector);
          out.push({
            selector: base,
            mediaCtx,
            pseudoCtx: pseudo,
            declarations: [...declarations],
            unresolved: unresolved.length ? [...unresolved] : undefined,
            extendTargets: extendTargets.length ? [...extendTargets] : undefined,
          });
        }
      }

      walk(child, selectors, mediaCtx, variables, mixins, moduleVariables, out);
    } else if (child.type === "atrule" && child.name === "media") {
      const combinedMedia = mediaCtx ? `${mediaCtx} and ${child.params}` : child.params;
      walk(child, parentSelectors, combinedMedia, variables, mixins, moduleVariables, out);
    }
  }
}

export function flattenNesting(
  root: Root,
  variables: Record<string, string>,
  externalMixins?: Map<string, MixinDef>,
  moduleVariables?: Map<string, Record<string, string>>,
): IRRule[] {
  const localMixins = collectMixinDefinitions(root);
  const mixins = externalMixins ? new Map([...externalMixins, ...localMixins]) : localMixins;
  const out: IRRule[] = [];
  walk(root, null, undefined, variables, mixins, moduleVariables, out);
  return out;
}
