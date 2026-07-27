import { describe, expect, it } from "vitest";
import { validateTailwindClassesV4 } from "../src/stage3-llm/validatorV4.js";

describe("validateTailwindClassesV4", () => {
  it("accepts a valid class list, mirroring the v3 accepted case from M4", async () => {
    const result = await validateTailwindClassesV4(["bg-red-500", "p-4"]);
    expect(result.valid).toBe(true);
  });

  it("rejects an invalid utility class, mirroring the v3 rejected case from M4", async () => {
    const result = await validateTailwindClassesV4(["not-a-real-utility-xyz"]);
    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/unknown utility class/);
  });

  it("accepts variant-prefixed classes", async () => {
    const result = await validateTailwindClassesV4(["hover:text-red-700", "md:p-3"]);
    expect(result.valid).toBe(true);
  });

  it("accepts a class derived from the project's own custom theme when the theme is supplied", async () => {
    const result = await validateTailwindClassesV4(["bg-primary"], { colors: { primary: "#ef4444" } });
    expect(result.valid).toBe(true);
  });

  it("rejects the same custom-theme class when the theme is not supplied", async () => {
    const result = await validateTailwindClassesV4(["bg-primary"]);
    expect(result.valid).toBe(false);
  });
});
