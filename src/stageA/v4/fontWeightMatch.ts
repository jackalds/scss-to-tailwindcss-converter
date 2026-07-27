const FONT_WEIGHT_KEYWORDS: Record<string, string> = {
  normal: "400",
  bold: "700",
};

export function normalizeFontWeight(value: string): string {
  const trimmed = value.trim().toLowerCase();
  return FONT_WEIGHT_KEYWORDS[trimmed] ?? trimmed;
}
