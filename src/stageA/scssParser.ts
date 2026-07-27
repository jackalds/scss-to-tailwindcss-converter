import { parse } from "postcss-scss";
import type { Root } from "postcss";

export function parseScss(source: string, filePath?: string): Root {
  return parse(source, filePath ? { from: filePath } : undefined);
}
