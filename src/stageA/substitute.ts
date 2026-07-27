export interface Declaration {
  prop: string;
  value: string;
}

export interface UnresolvedNote {
  reason: string;
  raw: string;
}

const KNOWN_CSS_FUNCTIONS = new Set([
  "rgb",
  "rgba",
  "hsl",
  "hsla",
  "hwb",
  "lab",
  "lch",
  "oklab",
  "oklch",
  "calc",
  "min",
  "max",
  "clamp",
  "var",
  "url",
  "attr",
  "counter",
  "counters",
  "linear-gradient",
  "radial-gradient",
  "conic-gradient",
  "repeating-linear-gradient",
  "repeating-radial-gradient",
  "translate",
  "translatex",
  "translatey",
  "translatez",
  "translate3d",
  "scale",
  "scalex",
  "scaley",
  "scalez",
  "scale3d",
  "rotate",
  "rotatex",
  "rotatey",
  "rotatez",
  "rotate3d",
  "skew",
  "skewx",
  "skewy",
  "matrix",
  "matrix3d",
  "perspective",
  "cubic-bezier",
  "steps",
  "minmax",
  "repeat",
  "fit-content",
  "format",
  "local",
]);

function findUnknownFunctionCall(value: string): string | undefined {
  for (const match of value.matchAll(/([a-zA-Z_-][a-zA-Z0-9_-]*)\(/g)) {
    const fn = match[1];
    if (fn === "map-get" || KNOWN_CSS_FUNCTIONS.has(fn.toLowerCase())) continue;
    return fn;
  }
  return undefined;
}

/** If the entire value is a single `#{...}` interpolation block (e.g. `--prop: #{$var};`),
 * unwrapping it is equivalent to not having used interpolation at all - the inner
 * expression goes through the normal resolution path. Partial/multi-block interpolation
 * (e.g. building a property name or concatenating into a string) is not safe to guess at. */
function unwrapFullInterpolation(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed.startsWith("#{") || !trimmed.endsWith("}")) return undefined;
  if ((trimmed.match(/#\{/g) ?? []).length !== 1) return undefined;
  return trimmed.slice(2, -1).trim();
}

export function substituteValue(
  value: string,
  variables: Record<string, string>,
  moduleVariables?: Map<string, Record<string, string>>,
): { value: string; unresolvedReason?: string } {
  const unwrapped = unwrapFullInterpolation(value);
  if (unwrapped !== undefined) {
    return substituteValue(unwrapped, variables, moduleVariables);
  }

  if (value.includes("map-get(")) {
    return { value, unresolvedReason: "map-get() calls are not supported by the deterministic pipeline" };
  }

  if (value.includes("#{")) {
    return { value, unresolvedReason: "interpolation (#{...}) is not supported by the deterministic pipeline" };
  }

  const unknownFn = findUnknownFunctionCall(value);
  if (unknownFn) {
    return {
      value,
      unresolvedReason: `function call '${unknownFn}()' is not supported by the deterministic pipeline`,
    };
  }

  let unresolvedVar: string | undefined;
  const substituted = value.replace(
    /(?:([a-zA-Z_][a-zA-Z0-9_-]*)\.)?\$([a-zA-Z_-][a-zA-Z0-9_-]*)/g,
    (full: string, ns: string | undefined, name: string) => {
      if (ns) {
        const nsVars = moduleVariables?.get(ns);
        if (nsVars && name in nsVars) return nsVars[name];
        unresolvedVar = `${ns}.$${name}`;
        return full;
      }
      if (name in variables) return variables[name];
      unresolvedVar = `$${name}`;
      return full;
    },
  );

  return unresolvedVar
    ? { value: substituted, unresolvedReason: `unresolved variable reference: ${unresolvedVar}` }
    : { value: substituted };
}
