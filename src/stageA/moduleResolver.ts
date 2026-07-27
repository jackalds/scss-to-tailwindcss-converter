import { readFile } from "node:fs/promises";
import { dirname, basename, resolve as resolvePath } from "node:path";
import type { Root } from "postcss";
import { parseScss } from "./scssParser.js";
import { resolveVariables } from "./variableResolver.js";
import { collectMixinDefinitions, type MixinDef } from "./mixinResolver.js";
import type { UnresolvedNote } from "./substitute.js";

export interface ModuleResolution {
  mixins: Map<string, MixinDef>;
  variables: Map<string, Record<string, string>>;
  unresolved: UnresolvedNote[];
}

const SASS_BUILTIN_PREFIX = "sass:";

type UseClause = { target: string; isWildcard: true } | { target: string; isWildcard: false; alias: string };

function defaultNamespace(target: string): string {
  return basename(target).replace(/^_/, "").replace(/\.scss$/, "");
}

function parseUseClause(params: string): UseClause {
  const asMatch = params.match(/^(.+?)\s+as\s+(\*|[a-zA-Z_][a-zA-Z0-9_-]*)\s*$/);
  const targetRaw = (asMatch ? asMatch[1] : params).trim();
  const target = targetRaw.replace(/^["']|["']$/g, "");

  if (asMatch && asMatch[2] === "*") return { target, isWildcard: true };
  return { target, isWildcard: false, alias: asMatch ? asMatch[2] : defaultNamespace(target) };
}

async function resolveScssFile(
  fromFile: string,
  target: string,
): Promise<{ path: string; source: string } | undefined> {
  const baseDir = dirname(fromFile);
  const targetDir = dirname(target);
  const targetBase = basename(target);

  const candidates = [
    resolvePath(baseDir, targetDir, `${targetBase}.scss`),
    resolvePath(baseDir, targetDir, `_${targetBase}.scss`),
  ];

  for (const candidate of candidates) {
    try {
      const source = await readFile(candidate, "utf-8");
      return { path: candidate, source };
    } catch {
      continue;
    }
  }
  return undefined;
}

export async function resolveModuleUses(
  root: Root,
  filePath: string | undefined,
  visited: Set<string> = new Set(),
): Promise<ModuleResolution> {
  const mixins = new Map<string, MixinDef>();
  const variables = new Map<string, Record<string, string>>();
  const unresolved: UnresolvedNote[] = [];

  if (filePath) visited.add(resolvePath(filePath));

  for (const node of root.nodes ?? []) {
    if (node.type !== "atrule" || (node.name !== "use" && node.name !== "forward")) continue;

    const raw = `@${node.name} ${node.params}`;

    if (node.name === "forward") {
      unresolved.push({ reason: "@forward module resolution is not supported by the deterministic pipeline", raw });
      continue;
    }

    if (/\bwith\s*\(/.test(node.params)) {
      unresolved.push({
        reason: "@use with configuration overrides (with (...)) is not supported by the deterministic pipeline",
        raw,
      });
      continue;
    }

    const clause = parseUseClause(node.params);

    if (clause.isWildcard) {
      unresolved.push({
        reason: "@use with a wildcard alias (as *) is not supported by the deterministic pipeline",
        raw,
      });
      continue;
    }

    if (clause.target.startsWith(SASS_BUILTIN_PREFIX)) continue;

    if (!filePath) {
      unresolved.push({ reason: `@use target file not found: ${clause.target}`, raw });
      continue;
    }

    const resolved = await resolveScssFile(filePath, clause.target);
    if (!resolved) {
      unresolved.push({ reason: `@use target file not found: ${clause.target}`, raw });
      continue;
    }

    if (visited.has(resolved.path)) {
      unresolved.push({ reason: `@use circular module reference: ${clause.target}`, raw });
      continue;
    }

    const childRoot = parseScss(resolved.source, resolved.path);
    const childVisited = new Set(visited);
    const childResolution = await resolveModuleUses(childRoot, resolved.path, childVisited);
    const { variables: childVars } = resolveVariables(childRoot, childResolution.variables);
    const childMixins = collectMixinDefinitions(childRoot);
    const mergedMixins = new Map([...childResolution.mixins, ...childMixins]);

    for (const [name, def] of mergedMixins) mixins.set(`${clause.alias}.${name}`, def);
    variables.set(clause.alias, { ...(variables.get(clause.alias) ?? {}), ...childVars });

    unresolved.push(...childResolution.unresolved);
  }

  return { mixins, variables, unresolved };
}
