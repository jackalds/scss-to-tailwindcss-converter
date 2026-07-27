const PSEUDO_VARIANT_MAP: Record<string, string> = {
  ":hover": "hover",
  ":focus": "focus",
  ":focus-visible": "focus-visible",
  ":focus-within": "focus-within",
  ":active": "active",
  ":visited": "visited",
  ":disabled": "disabled",
  ":checked": "checked",
  ":required": "required",
  ":first-child": "first",
  ":last-child": "last",
  "::before": "before",
  "::after": "after",
  "::placeholder": "placeholder",
  "::selection": "selection",
};

/** Reconstructs a Tailwind variant prefix for a pseudo-class/element, falling back to an arbitrary variant. */
export function pseudoToVariant(pseudoCtx: string): string {
  const known = PSEUDO_VARIANT_MAP[pseudoCtx];
  return known ? `${known}:` : `[&${pseudoCtx}]:`;
}

const BREAKPOINTS: { name: string; px: number }[] = [
  { name: "sm", px: 640 },
  { name: "md", px: 768 },
  { name: "lg", px: 1024 },
  { name: "xl", px: 1280 },
  { name: "2xl", px: 1536 },
];

const MIN_WIDTH_RE = /^\(min-width:\s*([\d.]+)(px|rem)\)$/;
const MAX_WIDTH_RE = /^\(max-width:\s*([\d.]+)(px|rem)\)$/;

function toPx(match: RegExpExecArray): number {
  return match[2] === "rem" ? Number(match[1]) * 16 : Number(match[1]);
}

/**
 * Reconstructs a Tailwind responsive variant prefix for a `(min-width: ...)` or
 * `(max-width: ...)` media query, matching one of the standard breakpoints exactly
 * or falling back to an arbitrary breakpoint. Returns undefined for any other shape.
 *
 * Note: CSS `max-width: Npx` is inclusive (applies at exactly N), while Tailwind's
 * `max-*:` variants compile to an exclusive `width < Npx`. That one-pixel boundary
 * difference is treated as negligible for practical breakpoint matching.
 */
export function mediaToVariant(mediaCtx: string): string | undefined {
  const trimmed = mediaCtx.trim();

  const minMatch = MIN_WIDTH_RE.exec(trimmed);
  if (minMatch) {
    const px = toPx(minMatch);
    const breakpoint = BREAKPOINTS.find((b) => b.px === px);
    return breakpoint ? `${breakpoint.name}:` : `min-[${Math.round(px)}px]:`;
  }

  const maxMatch = MAX_WIDTH_RE.exec(trimmed);
  if (maxMatch) {
    const px = toPx(maxMatch);
    const breakpoint = BREAKPOINTS.find((b) => b.px === px);
    return breakpoint ? `max-${breakpoint.name}:` : `max-[${Math.round(px)}px]:`;
  }

  return undefined;
}
