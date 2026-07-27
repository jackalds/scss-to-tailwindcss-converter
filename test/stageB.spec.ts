import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageB", "project");
const expectedDir = join(here, "fixtures", "stageB", "expected");

describe("runConvert with --inline-markup", () => {
  it("inlines a safe class into HTML, prunes it from the SCSS, and flags ambiguous/unmatched classes", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stageb-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));
    await copyFile(join(fixtureDir, "index.html"), join(workDir, "index.html"));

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
        selector: ".unused",
        reason: "class not found in any scanned markup file",
        raw: 'class="unused"',
      },
    ]);

    const [scss, css, html] = await Promise.all([
      readFile(join(workDir, "styles.scss"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
      readFile(join(workDir, "index.html"), "utf-8"),
    ]);

    const [expectedScss, expectedCss, expectedHtml] = await Promise.all([
      readFile(join(expectedDir, "styles.scss"), "utf-8"),
      readFile(join(expectedDir, "styles.tw.css"), "utf-8"),
      readFile(join(expectedDir, "index.html"), "utf-8"),
    ]);

    expect(scss).toBe(expectedScss);
    expect(css).toBe(expectedCss);
    expect(html).toBe(expectedHtml);
  });
});
