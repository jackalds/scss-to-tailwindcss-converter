import type { IRRule } from "../nestingFlattener.js";
import type { MappedRule, MappingResult } from "../tailwindMapper.js";
import type { ThemeIndex } from "./themeIndexBuilder.js";
import { PROPERTY_MAPPINGS } from "./propertyPrefixes.js";
import { parseBoxShorthand } from "./boxShorthand.js";
import { pseudoToVariant, mediaToVariant } from "./variants.js";
import { isKeywordProperty, matchKeywordProperty } from "./keywordProperties.js";
import { matchOpacity } from "./opacityMatch.js";

function arbitraryValueClass(prop: string, value: string): string {
  const prefix = PROPERTY_MAPPINGS[prop]?.prefixes[0];
  const safeValue = value.trim().replace(/\s+/g, "_");
  return prefix ? `${prefix}-[${safeValue}]` : `[${prop}:${safeValue}]`;
}

/** True if the value is a single token (no top-level whitespace outside of parens) - i.e.
 * plausibly just a color, not a multi-part `background` shorthand we shouldn't guess at. */
function isSingleToken(value: string): boolean {
  let depth = 0;
  for (const char of value.trim()) {
    if (char === "(") depth++;
    else if (char === ")") depth--;
    else if (/\s/.test(char) && depth === 0) return false;
  }
  return true;
}

function classifyBoxProperty(prop: "padding" | "margin", value: string, index: ThemeIndex): string[] {
  const sides = parseBoxShorthand(value);
  if (!sides) return [arbitraryValueClass(prop, value)];

  const uniform = sides.top === sides.right && sides.right === sides.bottom && sides.bottom === sides.left;
  if (uniform) {
    return [index.lookup(prop, sides.top) ?? arbitraryValueClass(prop, sides.top)];
  }

  const symmetric = sides.top === sides.bottom && sides.left === sides.right;
  if (symmetric) {
    const blockProp = `${prop}-block`;
    const inlineProp = `${prop}-inline`;
    return [
      index.lookup(blockProp, sides.top) ?? arbitraryValueClass(blockProp, sides.top),
      index.lookup(inlineProp, sides.left) ?? arbitraryValueClass(inlineProp, sides.left),
    ];
  }

  return (["top", "right", "bottom", "left"] as const).map((side) => {
    const sideProp = `${prop}-${side}`;
    return index.lookup(sideProp, sides[side]) ?? arbitraryValueClass(sideProp, sides[side]);
  });
}

function classifyDeclaration(prop: string, value: string, index: ThemeIndex): string[] | undefined {
  if (prop === "padding" || prop === "margin") {
    return classifyBoxProperty(prop, value, index);
  }

  if (isKeywordProperty(prop)) {
    return [matchKeywordProperty(prop, value) ?? arbitraryValueClass(prop, value)];
  }

  if (prop === "opacity") {
    return [matchOpacity(value) ?? arbitraryValueClass(prop, value)];
  }

  if (prop === "background") {
    // Only treat `background` as a color shorthand when it's a single token - a
    // multi-part shorthand (image, position, repeat, ...) isn't safe to guess at.
    if (!isSingleToken(value)) return undefined;
    return [index.lookup("background-color", value) ?? arbitraryValueClass("background-color", value)];
  }

  // A CSS custom property (--foo) has no fixed theme mapping by definition - Tailwind's
  // arbitrary-property syntax ([--foo:value]) is the documented, intended way to set one.
  if (prop.startsWith("--")) {
    return [arbitraryValueClass(prop, value)];
  }

  if (!(prop in PROPERTY_MAPPINGS)) return undefined;

  return [index.lookup(prop, value) ?? arbitraryValueClass(prop, value)];
}

export async function mapRulesToTailwindV4(rules: IRRule[], index: ThemeIndex): Promise<MappingResult> {
  const classesBySelector = new Map<string, string[]>();
  const unmapped: IRRule[] = [];

  for (const rule of rules) {
    let variantPrefix = "";

    if (rule.mediaCtx) {
      const mediaVariant = mediaToVariant(rule.mediaCtx);
      if (!mediaVariant) {
        unmapped.push(rule);
        continue;
      }
      variantPrefix += mediaVariant;
    }

    if (rule.pseudoCtx) {
      variantPrefix += pseudoToVariant(rule.pseudoCtx);
    }

    const classes: string[] = [];
    for (const decl of rule.declarations) {
      const result = classifyDeclaration(decl.prop, decl.value, index);
      if (!result) continue;
      classes.push(...result.map((cls) => `${variantPrefix}${cls}`));
    }

    if (classes.length === 0) {
      unmapped.push(rule);
      continue;
    }

    const existing = classesBySelector.get(rule.selector) ?? [];
    existing.push(...classes);
    classesBySelector.set(rule.selector, existing);
  }

  const mapped: MappedRule[] = [...classesBySelector.entries()].map(([selector, tailwindClasses]) => ({
    selector,
    tailwindClasses,
  }));

  return { mapped, unmapped };
}
