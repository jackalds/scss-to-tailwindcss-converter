const REM_TO_PX = 16;

function parseLength(value: string): { value: number; unit: string } | undefined {
  const trimmed = value.trim();
  if (trimmed === "0") return { value: 0, unit: "px" };

  const match = /^(-?\d*\.?\d+)(px|rem|em|%)$/.exec(trimmed);
  if (!match) return undefined;
  return { value: Number(match[1]), unit: match[2] };
}

export function normalizeLength(value: string): string | undefined {
  const parsed = parseLength(value);
  if (!parsed) return undefined;

  const px = parsed.unit === "rem" || parsed.unit === "em" ? parsed.value * REM_TO_PX : parsed.value;
  return `${Math.round(px * 1000) / 1000}${parsed.unit === "%" ? "%" : "px"}`;
}
