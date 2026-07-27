export function normalizeFontFamily(value: string): string {
  return value
    .split(",")
    .map((part) => part.trim().replace(/^["']|["']$/g, "").toLowerCase())
    .join(",");
}
