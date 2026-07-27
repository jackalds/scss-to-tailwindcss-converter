import { readdir } from "node:fs/promises";
import { join } from "node:path";

const SKIPPED_DIRECTORIES = new Set(["node_modules", ".git"]);

export async function discoverFiles(rootDir: string, extension: string): Promise<string[]> {
  const entries = await readdir(rootDir, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.isDirectory() && SKIPPED_DIRECTORIES.has(entry.name)) continue;

    const fullPath = join(rootDir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await discoverFiles(fullPath, extension)));
    } else if (entry.isFile() && entry.name.endsWith(extension)) {
      files.push(fullPath);
    }
  }

  return files.sort();
}

export async function discoverScssFiles(rootDir: string): Promise<string[]> {
  return discoverFiles(rootDir, ".scss");
}
