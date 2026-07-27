import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "integration");
const expectedDir = join(fixtureDir, "expected");

describe("runConvert (end-to-end)", () => {
  it("converts a project with vars, maps, mixins, @extend, pseudo-classes, and media queries cleanly", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-integration-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));

    const report = await runConvert(workDir);

    expect(report.unresolved).toEqual([]);
    expect(report.filesProcessed).toBe(1);

    const [config, css, reportJson] = await Promise.all([
      readFile(join(workDir, "tailwind.config.js"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
      readFile(join(workDir, "report.json"), "utf-8"),
    ]);

    const [expectedConfig, expectedCss, expectedReport] = await Promise.all([
      readFile(join(expectedDir, "tailwind.config.js"), "utf-8"),
      readFile(join(expectedDir, "styles.tw.css"), "utf-8"),
      readFile(join(expectedDir, "report.json"), "utf-8"),
    ]);

    expect(config).toBe(expectedConfig);
    expect(css).toBe(expectedCss);
    expect(reportJson).toBe(expectedReport);
  });
});
