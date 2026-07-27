import type { ThemeExtend } from "../themeModel.js";

const NAMESPACE_OVERRIDES: Record<string, string> = {
  colors: "color",
  fontFamily: "font",
  fontWeight: "font-weight",
  fontSize: "font-size",
  borderRadius: "radius",
  screens: "breakpoint",
  boxShadow: "shadow",
  zIndex: "z",
};

function kebabCase(value: string): string {
  return value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
}

function namespaceFor(bucket: string): string {
  return NAMESPACE_OVERRIDES[bucket] ?? kebabCase(bucket);
}

export function writeThemeCss(theme: ThemeExtend): string {
  const lines = Object.entries(theme).flatMap(([bucket, entries]) => {
    const namespace = namespaceFor(bucket);
    return Object.entries(entries).map(([name, value]) => `  --${namespace}-${name}: ${value};`);
  });

  return `@theme {\n${lines.join("\n")}\n}\n`;
}
