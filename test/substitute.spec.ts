import { describe, expect, it } from "vitest";
import { substituteValue } from "../src/stageA/substitute.js";

describe("substituteValue", () => {
  it("resolves a full-value interpolation the same as a plain variable reference", () => {
    const result = substituteValue("#{$background-color}", { "background-color": "#123456" });
    expect(result).toEqual({ value: "#123456" });
  });

  it("still flags an unresolved variable inside a full-value interpolation", () => {
    const result = substituteValue("#{$missing}", {});
    expect(result.unresolvedReason).toBe("unresolved variable reference: $missing");
  });

  it("does not guess at interpolation used to build a property name or concatenated string", () => {
    const result = substituteValue("#{$name}-color", { name: "primary" });
    expect(result.unresolvedReason).toBe("interpolation (#{...}) is not supported by the deterministic pipeline");
  });

  it("does not guess at multiple interpolation blocks in one value", () => {
    const result = substituteValue("#{$a}-#{$b}", { a: "1", b: "2" });
    expect(result.unresolvedReason).toBe("interpolation (#{...}) is not supported by the deterministic pipeline");
  });
});
