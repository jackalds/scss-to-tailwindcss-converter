import {
  PROPERTY_MAPPINGS,
  DEFAULT_COLOR_FAMILIES,
  DEFAULT_COLOR_SHADES,
  DEFAULT_SPACING_TOKENS,
  DEFAULT_FONT_WEIGHT_TOKENS,
  DEFAULT_RADIUS_TOKENS,
  DEFAULT_FONT_FAMILY_TOKENS,
  type TokenGroup,
} from "./propertyPrefixes.js";

function colorTokens(customColorNames: string[]): string[] {
  const builtin = DEFAULT_COLOR_FAMILIES.flatMap((family) =>
    DEFAULT_COLOR_SHADES.map((shade) => `${family}-${shade}`),
  );
  return [...builtin, ...customColorNames];
}

function tokensForGroup(group: TokenGroup, customColorNames: string[]): string[] {
  switch (group) {
    case "color":
      return colorTokens(customColorNames);
    case "spacing":
      return DEFAULT_SPACING_TOKENS;
    case "fontWeight":
      return DEFAULT_FONT_WEIGHT_TOKENS;
    case "radius":
      return DEFAULT_RADIUS_TOKENS;
    case "fontFamily":
      return DEFAULT_FONT_FAMILY_TOKENS;
  }
}

export function buildCandidateClassList(customColorNames: string[] = []): string[] {
  const candidates = new Set<string>();

  for (const mapping of Object.values(PROPERTY_MAPPINGS)) {
    for (const prefix of mapping.prefixes) {
      if (mapping.group === "radius") {
        candidates.add(prefix);
      }
      for (const token of tokensForGroup(mapping.group, customColorNames)) {
        candidates.add(`${prefix}-${token}`);
      }
    }
  }

  return [...candidates];
}
