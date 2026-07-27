import type { Root } from "postcss";
import { splitTopLevel } from "./utils.js";

export interface ScssMap {
  name: string;
  entries: Record<string, string>;
}

export interface ResolvedVariables {
  variables: Record<string, string>;
  maps: ScssMap[];
}

function substituteVarRefs(
  value: string,
  variables: Record<string, string>,
  moduleVariables?: Map<string, Record<string, string>>,
): string {
  return value.replace(
    /(?:([a-zA-Z_][a-zA-Z0-9_-]*)\.)?\$([a-zA-Z_-][a-zA-Z0-9_-]*)/g,
    (full: string, ns: string | undefined, name: string) => {
      if (ns) {
        const nsVars = moduleVariables?.get(ns);
        return nsVars && name in nsVars ? nsVars[name] : full;
      }
      return name in variables ? variables[name] : full;
    },
  );
}

function isMapLiteral(value: string): boolean {
  const trimmed = value.trim();
  return trimmed.startsWith("(") && trimmed.endsWith(")") && trimmed.includes(":");
}

function parseMapLiteral(raw: string): Record<string, string> {
  const inner = raw.trim().slice(1, -1);
  const entries: Record<string, string> = {};

  for (const rawEntry of splitTopLevel(inner, ",")) {
    const entry = rawEntry.trim();
    if (!entry) continue;

    const colonIndex = entry.indexOf(":");
    const key = entry.slice(0, colonIndex).trim().replace(/^["']|["']$/g, "");
    const value = entry.slice(colonIndex + 1).trim();
    entries[key] = value;
  }

  return entries;
}

export function resolveVariables(
  root: Root,
  moduleVariables?: Map<string, Record<string, string>>,
): ResolvedVariables {
  const rawVars: Record<string, string> = {};

  root.walkDecls((decl) => {
    if (decl.parent !== root) return;
    if (!decl.prop.startsWith("$")) return;
    rawVars[decl.prop.slice(1)] = decl.value;
  });

  const variables: Record<string, string> = {};
  for (const name of Object.keys(rawVars)) {
    let value = rawVars[name];
    for (let i = 0; i < 10 && /\$[a-zA-Z_-]/.test(value); i++) {
      const next = substituteVarRefs(value, { ...rawVars, ...variables }, moduleVariables);
      if (next === value) break;
      value = next;
    }
    variables[name] = value;
  }

  const maps: ScssMap[] = [];
  for (const name of Object.keys(variables)) {
    if (isMapLiteral(variables[name])) {
      maps.push({ name, entries: parseMapLiteral(variables[name]) });
      delete variables[name];
    }
  }

  return { variables, maps };
}
