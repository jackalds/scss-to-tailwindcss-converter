export interface BoxSides {
  top: string;
  right: string;
  bottom: string;
  left: string;
}

/** Expands a padding/margin shorthand value into its four sides, following standard CSS rules. */
export function parseBoxShorthand(value: string): BoxSides | undefined {
  if (value.includes("(")) return undefined;

  const parts = value.trim().split(/\s+/);
  switch (parts.length) {
    case 1:
      return { top: parts[0], right: parts[0], bottom: parts[0], left: parts[0] };
    case 2:
      return { top: parts[0], right: parts[1], bottom: parts[0], left: parts[1] };
    case 3:
      return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[1] };
    case 4:
      return { top: parts[0], right: parts[1], bottom: parts[2], left: parts[3] };
    default:
      return undefined;
  }
}
