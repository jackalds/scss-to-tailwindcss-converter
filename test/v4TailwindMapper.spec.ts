import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { buildIR } from "../src/stageA/ir.js";
import { buildThemeIndex } from "../src/stageA/v4/themeIndexBuilder.js";
import { mapRulesToTailwindV4 } from "../src/stageA/v4/tailwindMapperV4.js";
import { writeTailwindCss } from "../src/stageA/cssWriter.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageA");

describe("mapRulesToTailwindV4", () => {
  it("reconstructs pseudo/media variant prefixes and shorthand-splits padding, matching the v3 fixture structurally", async () => {
    const path = join(fixtureDir, "hover-media.scss");
    const source = readFileSync(path, "utf-8");
    const ir = buildIR(source, path);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    // v3's red-500 (#ef4444) is not v4's red-500 anymore, so this honestly
    // falls back to arbitrary-value classes rather than a named token -
    // the variant prefixing and shorthand splitting are the thing under test here.
    expect(writeTailwindCss(mapped)).toBe(
      ".btn {\n  @apply text-[#ef4444] py-2 px-4 hover:text-[#b91c1c] md:py-3 md:px-6;\n}\n",
    );
  });

  it("matches v4's actual palette, a custom theme color, and splits asymmetric 4-value padding", async () => {
    const ir = buildIR(`
      $accent: #fb2c36;
      $brand: #123456;

      .card {
        color: $accent;
        background-color: $brand;
        padding: 4px 8px 12px 16px;
      }
    `);

    const index = await buildThemeIndex({ colors: { brand: "#123456" } });
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      { selector: ".card", tailwindClasses: ["text-red-500", "bg-brand", "pt-1", "pr-2", "pb-3", "pl-4"] },
    ]);
  });

  it("falls back to an arbitrary breakpoint variant for a non-standard min-width media query", async () => {
    const ir = buildIR(`
      @media (min-width: 900px) {
        .widget {
          color: #fb2c36;
        }
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([{ selector: ".widget", tailwindClasses: ["min-[900px]:text-red-500"] }]);
  });

  it("marks a rule unmapped rather than misapplying an unsupported media query shape", async () => {
    const ir = buildIR(`
      @media (orientation: landscape) {
        .widget {
          color: #fb2c36;
        }
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(mapped).toEqual([]);
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0].selector).toBe(".widget");
  });

  it("reconstructs a max-width media query into Tailwind's max-* variant family", async () => {
    const ir = buildIR(`
      @media (max-width: 768px) {
        .widget {
          color: #fb2c36;
        }
      }

      @media (max-width: 900px) {
        .other {
          color: #fb2c36;
        }
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      { selector: ".widget", tailwindClasses: ["max-md:text-red-500"] },
      { selector: ".other", tailwindClasses: ["max-[900px]:text-red-500"] },
    ]);
  });

  it("marks a rule unmapped for a CSS property outside the supported set", async () => {
    const ir = buildIR(`
      .weird {
        -webkit-mask-composite: source-in;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(mapped).toEqual([]);
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0].selector).toBe(".weird");
  });

  it("matches layout keyword properties, opacity, and inset (top/left) values", async () => {
    const ir = buildIR(`
      .box {
        display: flex;
        position: relative;
        flex-direction: column;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        overflow: hidden;
        text-align: center;
        flex: auto;
        opacity: 0.5;
        top: 40px;
        left: 40px;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      {
        selector: ".box",
        tailwindClasses: [
          "flex",
          "relative",
          "flex-col",
          "justify-between",
          "items-center",
          "flex-wrap",
          "overflow-hidden",
          "text-center",
          "flex-auto",
          "opacity-50",
          "top-10",
          "left-10",
        ],
      },
    ]);
  });

  it("falls back to arbitrary-property/value syntax for keyword and opacity values it doesn't recognize", async () => {
    const ir = buildIR(`
      .weird {
        display: revert-layer;
        opacity: 0.33;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      { selector: ".weird", tailwindClasses: ["[display:revert-layer]", "[opacity:0.33]"] },
    ]);
  });

  it("treats a single-token background as a color shorthand, and box-sizing/max-width as their own properties", async () => {
    const ir = buildIR(`
      .card {
        background: var(--primary-color);
        box-sizing: border-box;
        max-width: 300px;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      { selector: ".card", tailwindClasses: ["bg-[var(--primary-color)]", "box-border", "max-w-[300px]"] },
    ]);
  });

  it("falls back to an arbitrary font-family class for a custom font stack not in the default theme", async () => {
    const ir = buildIR(`
      code {
        font-family: source-code-pro, Menlo, Monaco, Consolas, 'Courier New', monospace;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([
      {
        selector: "code",
        tailwindClasses: ["font-[source-code-pro,_Menlo,_Monaco,_Consolas,_'Courier_New',_monospace]"],
      },
    ]);
  });

  it("maps a resolved CSS custom property declaration to Tailwind's arbitrary-property syntax", async () => {
    const ir = buildIR(`
      $background-color: #123456;

      :root {
        --background-color: #{$background-color};
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(unmapped).toEqual([]);
    expect(mapped).toEqual([{ selector: ":root", tailwindClasses: ["[--background-color:#123456]"] }]);
  });

  it("does not guess at a multi-part background shorthand", async () => {
    const ir = buildIR(`
      .card {
        background: url(image.png) no-repeat center / cover;
      }
    `);

    const index = await buildThemeIndex();
    const { mapped, unmapped } = await mapRulesToTailwindV4(ir.rules, index);

    expect(mapped).toEqual([]);
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0].selector).toBe(".card");
  });
});
