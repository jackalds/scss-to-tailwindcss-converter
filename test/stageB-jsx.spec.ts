import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageB-jsx", "project");
const expectedDir = join(here, "fixtures", "stageB-jsx", "expected");

describe("runConvert with --inline-markup (JSX/TSX)", () => {
  it("inlines a static className, and flags both a template-literal usage and a fully opaque ternary usage", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stageb-jsx-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));
    await copyFile(join(fixtureDir, "Component.tsx"), join(workDir, "Component.tsx"));

    const report = await runConvert(workDir, { inlineMarkup: true });

    expect(report.unresolved).toEqual([
      {
        file: "(markup)",
        selector: ".widget",
        reason: "class appears in a dynamic/templated class attribute",
        raw: 'class="widget"',
      },
      {
        file: "(markup)",
        selector: ".card",
        reason: "class not found in any scanned markup file",
        raw: 'class="card"',
      },
    ]);

    const [scss, css, tsx] = await Promise.all([
      readFile(join(workDir, "styles.scss"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
      readFile(join(workDir, "Component.tsx"), "utf-8"),
    ]);

    const [expectedScss, expectedCss, expectedTsx] = await Promise.all([
      readFile(join(expectedDir, "styles.scss"), "utf-8"),
      readFile(join(expectedDir, "styles.tw.css"), "utf-8"),
      readFile(join(expectedDir, "Component.tsx"), "utf-8"),
    ]);

    expect(scss).toBe(expectedScss);
    expect(css).toBe(expectedCss);
    expect(tsx).toBe(expectedTsx);
  });
});
