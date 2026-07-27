import type { ChildNode, Root } from "postcss";
import { splitTopLevel } from "./utils.js";
import { substituteValue, type Declaration, type UnresolvedNote } from "./substitute.js";

export interface MixinParam {
  name: string;
  default?: string;
}

export interface MixinDef {
  name: string;
  params: MixinParam[];
  body: ChildNode[];
}

export interface ExpandResult {
  declarations: Declaration[];
  unresolved: UnresolvedNote[];
}

function parseSignature(raw: string): { name: string; args: string[] } {
  const parenIndex = raw.indexOf("(");
  if (parenIndex === -1) return { name: raw.trim(), args: [] };

  const name = raw.slice(0, parenIndex).trim();
  const argsStr = raw.slice(parenIndex + 1, raw.lastIndexOf(")"));
  const args = splitTopLevel(argsStr, ",")
    .map((a) => a.trim())
    .filter(Boolean);

  return { name, args };
}

function parseMixinDefSignature(raw: string): { name: string; params: MixinParam[] } {
  const { name, args } = parseSignature(raw);
  const params = args.map((arg) => {
    const colonIndex = arg.indexOf(":");
    if (colonIndex === -1) return { name: arg.replace(/^\$/, "") };
    return {
      name: arg.slice(0, colonIndex).trim().replace(/^\$/, ""),
      default: arg.slice(colonIndex + 1).trim(),
    };
  });
  return { name, params };
}

function parseIncludeSignature(raw: string): {
  name: string;
  args: { name?: string; value: string }[];
} {
  const { name, args } = parseSignature(raw);
  const parsedArgs = args.map((arg) => {
    const colonIndex = arg.indexOf(":");
    if (colonIndex === -1) return { value: arg };
    return {
      name: arg.slice(0, colonIndex).trim().replace(/^\$/, ""),
      value: arg.slice(colonIndex + 1).trim(),
    };
  });
  return { name, args: parsedArgs };
}

function isSimpleMixinBody(body: ChildNode[]): boolean {
  return body.every(
    (node) => node.type === "decl" || (node.type === "atrule" && node.name === "include"),
  );
}

export function collectMixinDefinitions(root: Root): Map<string, MixinDef> {
  const mixins = new Map<string, MixinDef>();

  for (const node of root.nodes ?? []) {
    if (node.type === "atrule" && node.name === "mixin") {
      const { name, params } = parseMixinDefSignature(node.params);
      mixins.set(name, { name, params, body: node.nodes ?? [] });
    }
  }

  return mixins;
}

const MAX_MIXIN_DEPTH = 5;

export function expandInclude(
  includeParams: string,
  mixins: Map<string, MixinDef>,
  callerVariables: Record<string, string>,
  moduleVariables?: Map<string, Record<string, string>>,
  depth = 0,
): ExpandResult {
  const raw = `@include ${includeParams}`;
  const { name, args } = parseIncludeSignature(includeParams);
  const mixin = mixins.get(name);

  if (!mixin) {
    return { declarations: [], unresolved: [{ reason: `unknown mixin: ${name}`, raw }] };
  }

  if (!isSimpleMixinBody(mixin.body)) {
    return {
      declarations: [],
      unresolved: [
        {
          reason: `mixin '${name}' uses control flow or nested rules, not supported by the deterministic pipeline`,
          raw,
        },
      ],
    };
  }

  if (depth > MAX_MIXIN_DEPTH) {
    return { declarations: [], unresolved: [{ reason: `mixin '${name}' recursion too deep`, raw }] };
  }

  const positional = args.filter((a) => !a.name);
  const named = args.filter((a) => a.name);

  const localVariables: Record<string, string> = { ...callerVariables };
  const missing: string[] = [];

  mixin.params.forEach((param, i) => {
    const namedArg = named.find((a) => a.name === param.name);
    const rawValue = namedArg?.value ?? positional[i]?.value ?? param.default;
    if (rawValue === undefined) {
      missing.push(param.name);
      return;
    }
    localVariables[param.name] = substituteValue(rawValue, callerVariables, moduleVariables).value;
  });

  if (missing.length > 0) {
    return {
      declarations: [],
      unresolved: [
        { reason: `mixin '${name}' missing required argument(s): ${missing.join(", ")}`, raw },
      ],
    };
  }

  const declarations: Declaration[] = [];
  const unresolved: UnresolvedNote[] = [];

  for (const node of mixin.body) {
    if (node.type === "decl") {
      const { value, unresolvedReason } = substituteValue(node.value, localVariables, moduleVariables);
      declarations.push({ prop: node.prop, value });
      if (unresolvedReason) unresolved.push({ reason: unresolvedReason, raw: `${node.prop}: ${node.value}` });
    } else if (node.type === "atrule" && node.name === "include") {
      const nested = expandInclude(node.params, mixins, localVariables, moduleVariables, depth + 1);
      declarations.push(...nested.declarations);
      unresolved.push(...nested.unresolved);
    }
  }

  return { declarations, unresolved };
}
