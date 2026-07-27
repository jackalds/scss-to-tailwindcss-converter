export type TokenGroup = "color" | "spacing" | "fontWeight" | "radius" | "fontFamily";

export interface PropertyMapping {
  prefixes: string[];
  group: TokenGroup;
}

export const PROPERTY_MAPPINGS: Record<string, PropertyMapping> = {
  color: { prefixes: ["text"], group: "color" },
  "background-color": { prefixes: ["bg"], group: "color" },
  "border-color": { prefixes: ["border"], group: "color" },
  "border-radius": { prefixes: ["rounded"], group: "radius" },
  padding: { prefixes: ["p"], group: "spacing" },
  "padding-top": { prefixes: ["pt"], group: "spacing" },
  "padding-right": { prefixes: ["pr"], group: "spacing" },
  "padding-bottom": { prefixes: ["pb"], group: "spacing" },
  "padding-left": { prefixes: ["pl"], group: "spacing" },
  "padding-block": { prefixes: ["py"], group: "spacing" },
  "padding-inline": { prefixes: ["px"], group: "spacing" },
  margin: { prefixes: ["m"], group: "spacing" },
  "margin-top": { prefixes: ["mt"], group: "spacing" },
  "margin-right": { prefixes: ["mr"], group: "spacing" },
  "margin-bottom": { prefixes: ["mb"], group: "spacing" },
  "margin-left": { prefixes: ["ml"], group: "spacing" },
  "margin-block": { prefixes: ["my"], group: "spacing" },
  "margin-inline": { prefixes: ["mx"], group: "spacing" },
  gap: { prefixes: ["gap"], group: "spacing" },
  width: { prefixes: ["w"], group: "spacing" },
  height: { prefixes: ["h"], group: "spacing" },
  top: { prefixes: ["top"], group: "spacing" },
  right: { prefixes: ["right"], group: "spacing" },
  bottom: { prefixes: ["bottom"], group: "spacing" },
  left: { prefixes: ["left"], group: "spacing" },
  "max-width": { prefixes: ["max-w"], group: "spacing" },
  "font-weight": { prefixes: ["font"], group: "fontWeight" },
  "font-family": { prefixes: ["font"], group: "fontFamily" },
};

export const DEFAULT_COLOR_FAMILIES = [
  "slate",
  "gray",
  "zinc",
  "neutral",
  "stone",
  "red",
  "orange",
  "amber",
  "yellow",
  "lime",
  "green",
  "emerald",
  "teal",
  "cyan",
  "sky",
  "blue",
  "indigo",
  "violet",
  "purple",
  "fuchsia",
  "pink",
  "rose",
];

export const DEFAULT_COLOR_SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"];

export const DEFAULT_SPACING_TOKENS = [
  "0",
  "px",
  "0.5",
  "1",
  "1.5",
  "2",
  "2.5",
  "3",
  "3.5",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "11",
  "12",
  "14",
  "16",
  "20",
  "24",
  "28",
  "32",
  "36",
  "40",
  "44",
  "48",
  "52",
  "56",
  "60",
  "64",
  "72",
  "80",
  "96",
];

export const DEFAULT_FONT_WEIGHT_TOKENS = [
  "thin",
  "extralight",
  "light",
  "normal",
  "medium",
  "semibold",
  "bold",
  "extrabold",
  "black",
];

export const DEFAULT_RADIUS_TOKENS = ["xs", "sm", "md", "lg", "xl", "2xl", "3xl", "full"];

export const DEFAULT_FONT_FAMILY_TOKENS = ["sans", "serif", "mono"];
