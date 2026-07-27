import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join, dirname } from "node:path";
import { parseScss } from "../src/stageA/scssParser.js";
import { resolveModuleUses } from "../src/stageA/moduleResolver.js";
import { buildIR } from "../src/stageA/ir.js";

const here = dirname(fileURLToPath(import.meta.url));
const fixtureDir = join(here, "fixtures", "moduleUse");

describe("resolveModuleUses", () => {
  it("resolves an aliased relative @use, exposing its mixins and variables under the alias", async () => {
    const path = join(fixtureDir, "consumer.scss");
    const source = readFileSync(path, "utf-8");
    const root = parseScss(source, path);

    const resolution = await resolveModuleUses(root, path);

    expect(resolution.unresolved).toEqual([]);
    expect(resolution.mixins.has("m.flex-center")).toBe(true);
    expect(resolution.variables.get("m")).toEqual({ accent: "#123456" });
  });

  it("end-to-end: expands a cross-file mixin and a namespaced variable reference via buildIR", async () => {
    const path = join(fixtureDir, "consumer.scss");
    const source = readFileSync(path, "utf-8");
    const root = parseScss(source, path);
    const resolution = await resolveModuleUses(root, path);
    const ir = buildIR(source, path, resolution);

    expect(ir.fileUnresolved).toEqual([]);
    expect(ir.rules).toEqual([
      {
        selector: ".btn",
        mediaCtx: undefined,
        pseudoCtx: undefined,
        declarations: [
          { prop: "display", value: "flex" },
          { prop: "justify-content", value: "center" },
          { prop: "align-items", value: "center" },
          { prop: "color", value: "#123456" },
        ],
        unresolved: undefined,
        extendTargets: undefined,
      },
    ]);
  });

  it("treats a bare @use with no alias as the file's own basename namespace", async () => {
    const path = join(fixtureDir, "entry.scss");
    const source = readFileSync(path, "utf-8");
    const root = parseScss(source, path);

    const resolution = await resolveModuleUses(root, path);

    expect(resolution.unresolved).toEqual([]);
    expect(resolution.variables.has("partial")).toBe(true);
  });

  it("treats a sass: built-in module as resolved with nothing to extract", async () => {
    const root = parseScss(`@use "sass:color";\n.card { color: blue; }`);
    const resolution = await resolveModuleUses(root, join(fixtureDir, "builtin.scss"));

    expect(resolution.unresolved).toEqual([]);
    expect(resolution.mixins.size).toBe(0);
  });

  it("flags a missing @use target file", async () => {
    const path = join(fixtureDir, "missing-use.scss");
    const source = readFileSync(path, "utf-8");
    const root = parseScss(source, path);

    const resolution = await resolveModuleUses(root, path);

    expect(resolution.unresolved).toHaveLength(1);
    expect(resolution.unresolved[0].reason).toBe("@use target file not found: ./does-not-exist");
  });

  it("flags a circular @use chain instead of recursing forever", async () => {
    const path = join(fixtureDir, "circular-a.scss");
    const source = readFileSync(path, "utf-8");
    const root = parseScss(source, path);

    const resolution = await resolveModuleUses(root, path);

    expect(resolution.unresolved.some((u) => u.reason.includes("circular"))).toBe(true);
  });

  it("flags @forward, @use with configuration, and @use as * as unsupported", async () => {
    const root = parseScss(`
      @forward "src";
      @use "./x" with ($color: red);
      @use "./y" as *;
      .box { color: red; }
    `);

    const resolution = await resolveModuleUses(root, join(fixtureDir, "synthetic.scss"));

    expect(resolution.unresolved).toHaveLength(3);
    expect(resolution.unresolved[0].reason).toContain("@forward");
    expect(resolution.unresolved[1].reason).toContain("configuration");
    expect(resolution.unresolved[2].reason).toContain("wildcard");
  });
});
