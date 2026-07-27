import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { buildIR } from "../src/stageA/ir.js";
import { mapRulesToTailwind } from "../src/stageA/tailwindMapper.js";
import { writeTailwindCss } from "../src/stageA/cssWriter.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageA");

describe("mapRulesToTailwind + writeTailwindCss", () => {
  it("merges pseudo-class and media-query contexts into variant-prefixed @apply rules", async () => {
    const path = join(fixtureDir, "hover-media.scss");
    const source = readFileSync(path, "utf-8");
    const expected = readFileSync(join(fixtureDir, "hover-media.tw.css"), "utf-8");

    const ir = buildIR(source, path);
    const { mapped, unmapped } = await mapRulesToTailwind(ir.rules);
    const css = writeTailwindCss(mapped);

    expect(unmapped).toEqual([]);
    expect(css).toBe(expected);
  });

  it("flags a rule as unmapped when none of its declarations have a Tailwind equivalent", async () => {
    const ir = buildIR(`
      .totally-unknown {
        -webkit-mask-composite: source-in;
      }
    `);

    const { mapped, unmapped } = await mapRulesToTailwind(ir.rules);

    expect(mapped).toEqual([]);
    expect(unmapped).toHaveLength(1);
    expect(unmapped[0].selector).toBe(".totally-unknown");
  });
});
