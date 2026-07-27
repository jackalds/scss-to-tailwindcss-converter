import type { ScssMap } from "./variableResolver.js";

export type ThemeExtend = Record<string, Record<string, string>>;

function looksLikeColor(value: string): boolean {
  return /^#[0-9a-fA-F]{3,8}$/.test(value) || /^(rgb|hsl)a?\(/.test(value);
}

function looksLikeLength(value: string): boolean {
  return /^-?\d*\.?\d+(px|rem|em)$/.test(value);
}

function classifyVariable(name: string, value: string): string {
  const lower = name.toLowerCase();

  if (lower.includes("color") || lower.includes("colour") || looksLikeColor(value)) {
    return "colors";
  }
  if (lower.includes("radius") || lower.includes("rounded")) {
    return "borderRadius";
  }
  if (lower.includes("font-family") || lower.includes("fontfamily")) {
    return "fontFamily";
  }
  if (lower.includes("font-size") || lower.includes("fontsize")) {
    return "fontSize";
  }
  if (lower.includes("breakpoint") || lower.includes("screen")) {
    return "screens";
  }
  if (lower.includes("spacing") || lower.includes("space") || lower.includes("gap") || looksLikeLength(value)) {
    return "spacing";
  }

  return "custom";
}

export function buildThemeExtend(variables: Record<string, string>, maps: ScssMap[]): ThemeExtend {
  const theme: ThemeExtend = {};

  for (const map of maps) {
    theme[map.name] = { ...(theme[map.name] ?? {}), ...map.entries };
  }

  for (const [name, value] of Object.entries(variables)) {
    const bucket = classifyVariable(name, value);
    theme[bucket] = { ...(theme[bucket] ?? {}), [name]: value };
  }

  return theme;
}
