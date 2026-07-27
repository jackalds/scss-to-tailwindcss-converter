import postcss, { type Container } from "postcss";
import tailwindcssPostcss from "@tailwindcss/postcss";
import { join } from "node:path";
import { getV4ScratchDir } from "./scratchDir.js";
import { buildCandidateClassList } from "./candidateGenerator.js";
import { PROPERTY_MAPPINGS } from "./propertyPrefixes.js";
import { normalizeColor } from "./colorMatch.js";
import { normalizeLength } from "./lengthMatch.js";
import { normalizeFontWeight } from "./fontWeightMatch.js";
import { normalizeFontFamily } from "./fontFamilyMatch.js";

export interface ThemeIndex {
  lookup(cssProperty: string, rawValue: string): string | undefined;
}

const INFINITY_RADIUS = "calc(infinity * 1px)";
const VAR_RE = /^var\((--[\w-]+)\)$/;
const SPACING_CALC_RE = /^calc\(var\(--spacing\)\s*\*\s*([\d.]+)\)$/;
const LENGTH_RE = /^(-?\d*\.?\d+)([a-z%]*)$/;

function unescapeClassName(selector: string): string {
  return selector.replace(/\\(.)/g, "$1");
}

function resolveDeclarationValue(rawValue: string, themeVars: Map<string, string>, depth = 0): string | undefined {
  if (depth > 5) return undefined;
  if (rawValue === INFINITY_RADIUS) return "9999px";

  const varMatch = rawValue.match(VAR_RE);
  if (varMatch) {
    const resolved = themeVars.get(varMatch[1]);
    return resolved ? resolveDeclarationValue(resolved, themeVars, depth + 1) : undefined;
  }

  const calcMatch = rawValue.match(SPACING_CALC_RE);
  if (calcMatch) {
    const base = themeVars.get("--spacing");
    if (!base) return undefined;
    const baseLength = LENGTH_RE.exec(base.trim());
    if (!baseLength) return undefined;
    return `${Number(baseLength[1]) * Number(calcMatch[1])}${baseLength[2]}`;
  }

  return rawValue;
}

function normalizeByGroup(group: string, value: string): string | undefined {
  switch (group) {
    case "color":
      return normalizeColor(value);
    case "spacing":
    case "radius":
      return normalizeLength(value);
    case "fontWeight":
      return normalizeFontWeight(value);
    case "fontFamily":
      return normalizeFontFamily(value);
    default:
      return undefined;
  }
}

interface UtilityRule {
  selector: string;
  declarations: { prop: string; value: string }[];
}

function collectUtilityRules(node: Container, out: UtilityRule[]): void {
  for (const child of node.nodes ?? []) {
    if (child.type === "rule") {
      out.push({
        selector: child.selector,
        declarations: child.nodes
          .filter((n) => n.type === "decl")
          .map((d) => ({ prop: d.prop, value: d.value })),
      });
    } else if (child.type === "atrule") {
      collectUtilityRules(child, out);
    }
  }
}

export async function buildThemeIndex(
  customTheme: Record<string, Record<string, string>> = {},
): Promise<ThemeIndex> {
  const scratchDir = getV4ScratchDir();

  const customColorNames = Object.keys(customTheme.colors ?? {});
  const candidates = buildCandidateClassList(customColorNames);

  const themeLines = Object.entries(customTheme.colors ?? {}).map(([name, value]) => `  --color-${name}: ${value};`);

  const css = [
    `@import "tailwindcss-v4";`,
    "",
    "@theme {",
    ...themeLines,
    "}",
    "",
    `@source inline("${candidates.join(" ")}");`,
    "",
  ].join("\n");

  const inputPath = join(scratchDir, "index.css");
  const result = await postcss([tailwindcssPostcss({ base: scratchDir })]).process(css, { from: inputPath });
  const root = postcss.parse(result.css);

  const themeVars = new Map<string, string>();
  const utilityRules: UtilityRule[] = [];

  for (const node of root.nodes) {
    if (node.type !== "atrule" || node.name !== "layer") continue;
    if (node.params === "theme") {
      node.walkDecls((decl) => {
        if (decl.prop.startsWith("--")) themeVars.set(decl.prop, decl.value);
      });
    } else if (node.params === "utilities") {
      collectUtilityRules(node, utilityRules);
    }
  }

  const index = new Map<string, Map<string, string>>();

  for (const { selector, declarations } of utilityRules) {
    if (!selector.startsWith(".")) continue;
    const className = unescapeClassName(selector.slice(1));

    for (const [cssProperty, mapping] of Object.entries(PROPERTY_MAPPINGS)) {
      const decl = declarations.find((d) => d.prop === cssProperty);
      if (!decl) continue;

      const resolved = resolveDeclarationValue(decl.value, themeVars);
      if (resolved === undefined) continue;

      const normalized = normalizeByGroup(mapping.group, resolved);
      if (normalized === undefined) continue;

      const byValue = index.get(cssProperty) ?? new Map<string, string>();
      if (!byValue.has(normalized)) byValue.set(normalized, className);
      index.set(cssProperty, byValue);
    }
  }

  return {
    lookup(cssProperty: string, rawValue: string): string | undefined {
      const mapping = PROPERTY_MAPPINGS[cssProperty];
      if (!mapping) return undefined;
      const normalized = normalizeByGroup(mapping.group, rawValue);
      if (normalized === undefined) return undefined;
      return index.get(cssProperty)?.get(normalized);
    },
  };
}
