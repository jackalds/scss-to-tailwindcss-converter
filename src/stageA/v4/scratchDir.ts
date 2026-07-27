import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { join, sep } from "node:path";

const require = createRequire(import.meta.url);

const SCRATCH_DIR_NAME = ".tailwind-v4-scratch";

function findOwnPackageRoot(): string {
  const resolvedEntry = require.resolve("tailwindcss-v4");
  const marker = `${sep}node_modules${sep}tailwindcss-v4${sep}`;
  const idx = resolvedEntry.indexOf(marker);
  if (idx === -1) {
    throw new Error("Could not locate the tailwindcss-v4 installation to derive a scratch directory.");
  }
  return resolvedEntry.slice(0, idx);
}

/**
 * A directory inside our own package (not the target project) used to compile
 * Tailwind v4 candidate stylesheets in isolation. Tailwind v4's automatic content
 * detection scans the compile's `base` directory by default, so this must stay
 * free of unrelated source files to avoid picking up unrelated class-like tokens.
 */
export function getV4ScratchDir(): string {
  const dir = join(findOwnPackageRoot(), SCRATCH_DIR_NAME);
  mkdirSync(dir, { recursive: true });
  return dir;
}
