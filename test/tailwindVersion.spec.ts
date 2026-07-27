import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, copyFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { runConvert } from "../src/convert.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "integration");
const expectedDir = join(fixtureDir, "expected");

describe("--tailwind-version", () => {
  it("defaults to v3 behavior when omitted", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-version-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));

    const report = await runConvert(workDir);

    expect(report.unresolved).toEqual([]);
  });

  it("produces v4-shaped equivalents of every output file for the same fixture project used in the v3 integration test", async () => {
    const workDir = await mkdtemp(join(tmpdir(), "scss-tw-version-"));
    await copyFile(join(fixtureDir, "styles.scss"), join(workDir, "styles.scss"));

    const report = await runConvert(workDir, { tailwindVersion: "4" });

    expect(report.unresolved).toEqual([]);
    expect(report.filesProcessed).toBe(1);

    const [themeCss, css] = await Promise.all([
      readFile(join(workDir, "tailwind-theme.css"), "utf-8"),
      readFile(join(workDir, "styles.tw.css"), "utf-8"),
    ]);

    const [expectedThemeCss, expectedCss] = await Promise.all([
      readFile(join(expectedDir, "tailwind-theme.css"), "utf-8"),
      readFile(join(expectedDir, "styles-v4.tw.css"), "utf-8"),
    ]);

    expect(themeCss).toBe(expectedThemeCss);
    expect(css).toBe(expectedCss);
  });
});
