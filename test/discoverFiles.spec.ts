import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { discoverScssFiles } from "../src/discoverFiles.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "discover");

describe("discoverScssFiles", () => {
  it("finds all .scss files recursively, ignoring non-.scss files", async () => {
    const files = await discoverScssFiles(fixtureDir);

    expect(files).toEqual([
      join(fixtureDir, "components", "button.scss"),
      join(fixtureDir, "styles.scss"),
    ]);
  });

  it("skips node_modules and .git directories entirely", async () => {
    const files = await discoverScssFiles(fixtureDir);

    expect(files).not.toContain(join(fixtureDir, "node_modules", "some-package", "styles.scss"));
    expect(files).not.toContain(join(fixtureDir, ".git", "hooks", "stray.scss"));
  });
});
