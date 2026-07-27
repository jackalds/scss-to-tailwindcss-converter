import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { buildIR } from "../src/stageA/ir.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "stageA");

describe("buildIR", () => {
  it("resolves variables and maps, and flattens nested selectors", () => {
    const source = readFileSync(join(fixtureDir, "basic.scss"), "utf-8");
    const expected = JSON.parse(readFileSync(join(fixtureDir, "basic.ir.json"), "utf-8"));

    const ir = buildIR(source, join(fixtureDir, "basic.scss"));

    expect(JSON.parse(JSON.stringify(ir))).toEqual(expected);
  });

  it("expands simple mixins and @extend, flags unknown mixins/targets as unresolved", () => {
    const source = readFileSync(join(fixtureDir, "mixins-extend.scss"), "utf-8");
    const expected = JSON.parse(readFileSync(join(fixtureDir, "mixins-extend.ir.json"), "utf-8"));

    const ir = buildIR(source, join(fixtureDir, "mixins-extend.scss"));

    expect(JSON.parse(JSON.stringify(ir.rules))).toEqual(expected);
  });
});
