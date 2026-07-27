import { parse, formatHex } from "culori";

export function normalizeColor(value: string): string | undefined {
  const parsed = parse(value.trim());
  if (!parsed) return undefined;
  return formatHex(parsed).toLowerCase();
}
