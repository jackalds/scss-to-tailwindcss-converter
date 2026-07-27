import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageB-svelte", "project");
const expectedDir = join(here, "fixtures", "stageB-svelte", "expected");

describe("runConvert with --inline-markup (Svelte)", () => {
  it("inlines a static class, flags a mixed-content class and a class:name directive, and one not found at all", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stageb-svelte-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));
    await copyFile(join(fixtureDir, "Component.svelte"), join(workDir, "Component.svelte"));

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
        selector: ".active",
        reason: "class appears in a dynamic/templated class attribute",
        raw: 'class="active"',
      },
      {
        file: "(markup)",
        selector: ".unused",
        reason: "class not found in any scanned markup file",
        raw: 'class="unused"',
      },
    ]);

    const [scss, css, svelte] = await Promise.all([
      readFile(join(workDir, "styles.scss"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
      readFile(join(workDir, "Component.svelte"), "utf-8"),
    ]);

    const [expectedScss, expectedCss, expectedSvelte] = await Promise.all([
      readFile(join(expectedDir, "styles.scss"), "utf-8"),
      readFile(join(expectedDir, "styles.tw.css"), "utf-8"),
      readFile(join(expectedDir, "Component.svelte"), "utf-8"),
    ]);

    expect(scss).toBe(expectedScss);
    expect(css).toBe(expectedCss);
    expect(svelte).toBe(expectedSvelte);
  });
});
