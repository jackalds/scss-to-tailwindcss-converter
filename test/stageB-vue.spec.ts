import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageB-vue", "project");
const expectedDir = join(here, "fixtures", "stageB-vue", "expected");

describe("runConvert with --inline-markup (Vue)", () => {
  it("inlines a static class, and flags a class only reachable through a :class binding, and one not found at all", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-stageb-vue-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));
    await copyFile(join(fixtureDir, "Component.vue"), join(workDir, "Component.vue"));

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

    const [scss, css, vue] = await Promise.all([
      readFile(join(workDir, "styles.scss"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
      readFile(join(workDir, "Component.vue"), "utf-8"),
    ]);

    const [expectedScss, expectedCss, expectedVue] = await Promise.all([
      readFile(join(expectedDir, "styles.scss"), "utf-8"),
      readFile(join(expectedDir, "styles.tw.css"), "utf-8"),
      readFile(join(expectedDir, "Component.vue"), "utf-8"),
    ]);

    expect(scss).toBe(expectedScss);
    expect(css).toBe(expectedCss);
    expect(vue).toBe(expectedVue);
  });
});
