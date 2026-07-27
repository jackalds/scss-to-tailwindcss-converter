// Layout keyword properties: a fixed, small set of legal CSS values, each mapping
// to exactly one Tailwind class, with no theme/scale involved - so these bypass
// the compiled reverse-index entirely and are just a static lookup.

const DISPLAY_MAP: Record<string, string> = {
  flex: "flex",
  block: "block",
  none: "hidden",
  inline: "inline",
  "inline-block": "inline-block",
  "inline-flex": "inline-flex",
  grid: "grid",
  "inline-grid": "inline-grid",
  table: "table",
  contents: "contents",
};

const POSITION_MAP: Record<string, string> = {
  relative: "relative",
  absolute: "absolute",
  fixed: "fixed",
  sticky: "sticky",
  static: "static",
};

const TEXT_ALIGN_MAP: Record<string, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
  justify: "text-justify",
  start: "text-start",
  end: "text-end",
};

const FLEX_DIRECTION_MAP: Record<string, string> = {
  row: "flex-row",
  column: "flex-col",
  "row-reverse": "flex-row-reverse",
  "column-reverse": "flex-col-reverse",
};

const FLEX_WRAP_MAP: Record<string, string> = {
  wrap: "flex-wrap",
  nowrap: "flex-nowrap",
  "wrap-reverse": "flex-wrap-reverse",
};

const JUSTIFY_CONTENT_MAP: Record<string, string> = {
  "flex-start": "justify-start",
  "flex-end": "justify-end",
  start: "justify-start",
  end: "justify-end",
  center: "justify-center",
  "space-between": "justify-between",
  "space-around": "justify-around",
  "space-evenly": "justify-evenly",
};

const ALIGN_ITEMS_MAP: Record<string, string> = {
  "flex-start": "items-start",
  "flex-end": "items-end",
  start: "items-start",
  end: "items-end",
  center: "items-center",
  baseline: "items-baseline",
  stretch: "items-stretch",
};

const OVERFLOW_MAP: Record<string, string> = {
  visible: "overflow-visible",
  hidden: "overflow-hidden",
  scroll: "overflow-scroll",
  auto: "overflow-auto",
  clip: "overflow-clip",
};

const FLEX_MAP: Record<string, string> = {
  auto: "flex-auto",
  none: "flex-none",
  initial: "flex-initial",
  "1": "flex-1",
};

const BOX_SIZING_MAP: Record<string, string> = {
  "border-box": "box-border",
  "content-box": "box-content",
};

const KEYWORD_PROPERTY_MAPS: Record<string, Record<string, string>> = {
  display: DISPLAY_MAP,
  position: POSITION_MAP,
  "text-align": TEXT_ALIGN_MAP,
  "flex-direction": FLEX_DIRECTION_MAP,
  "flex-wrap": FLEX_WRAP_MAP,
  "justify-content": JUSTIFY_CONTENT_MAP,
  "align-items": ALIGN_ITEMS_MAP,
  overflow: OVERFLOW_MAP,
  flex: FLEX_MAP,
  "box-sizing": BOX_SIZING_MAP,
};

export function isKeywordProperty(prop: string): boolean {
  return prop in KEYWORD_PROPERTY_MAPS;
}

export function matchKeywordProperty(prop: string, value: string): string | undefined {
  return KEYWORD_PROPERTY_MAPS[prop]?.[value.trim().toLowerCase()];
}
