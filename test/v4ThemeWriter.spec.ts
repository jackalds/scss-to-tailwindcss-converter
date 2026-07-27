import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { buildIR } from "../src/stageA/ir.js";
import { buildThemeExtend } from "../src/stageA/themeModel.js";
import { writeThemeCss } from "../src/stageA/v4/themeWriterV4.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "integration");

describe("writeThemeCss", () => {
  it("emits an @theme CSS block matching the same fixture theme used for the v3 tailwind.config.js output", () => {
    const source = readFileSync(join(fixtureDir, "styles.scss"), "utf-8");
    const ir = buildIR(source);
    const theme = buildThemeExtend(ir.variables, ir.maps);

    const css = writeThemeCss(theme);
    const expected = readFileSync(join(fixtureDir, "expected", "tailwind-theme.css"), "utf-8");

    expect(css).toBe(expected);
  });
});
