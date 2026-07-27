import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const CACHE_DIR_NAME = ".scss-tw-cache";

function hashKey(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

export function getCached(rootDir: string, key: string): unknown | undefined {
  const file = join(rootDir, CACHE_DIR_NAME, `${hashKey(key)}.json`);
  if (!existsSync(file)) return undefined;
  return JSON.parse(readFileSync(file, "utf-8"));
}

export function setCached(rootDir: string, key: string, value: unknown): void {
  const dir = join(rootDir, CACHE_DIR_NAME);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${hashKey(key)}.json`), JSON.stringify(value, null, 2), "utf-8");
}
