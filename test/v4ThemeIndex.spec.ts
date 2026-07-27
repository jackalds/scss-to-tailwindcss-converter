import { describe, expect, it } from "vitest";
import { buildThemeIndex } from "../src/stageA/v4/themeIndexBuilder.js";

describe("buildThemeIndex (Tailwind v4)", () => {
  it("matches custom theme colors regardless of hex case", async () => {
    const index = await buildThemeIndex({
      colors: { primary: "#ef4444", "primary-dark": "#b91c1c" },
    });

    expect(index.lookup("background-color", "#ef4444")).toBe("bg-primary");
    expect(index.lookup("color", "#ef4444")).toBe("text-primary");
    expect(index.lookup("background-color", "#b91c1c")).toBe("bg-primary-dark");
    expect(index.lookup("background-color", "#EF4444")).toBe("bg-primary");
  });

  it("matches spacing values regardless of unit (px vs rem)", async () => {
    const index = await buildThemeIndex();

    expect(index.lookup("padding", "8px")).toBe("p-2");
    expect(index.lookup("padding", "0.5rem")).toBe("p-2");
    expect(index.lookup("padding", "12px")).toBe("p-3");
    expect(index.lookup("padding", "24px")).toBe("p-6");
  });

  it("resolves border-radius including the var()-indirected and infinity/full cases", async () => {
    const index = await buildThemeIndex();

    expect(index.lookup("border-radius", "4px")).toBe("rounded");
    expect(index.lookup("border-radius", "6px")).toBe("rounded-md");
    expect(index.lookup("border-radius", "9999px")).toBe("rounded-full");
  });

  it("normalizes font-weight keyword aliases against numeric theme values", async () => {
    const index = await buildThemeIndex();

    expect(index.lookup("font-weight", "bold")).toBe("font-bold");
    expect(index.lookup("font-weight", "700")).toBe("font-bold");
    expect(index.lookup("font-weight", "normal")).toBe("font-normal");
  });

  it("does not match Tailwind v3's palette hex against v4's shifted default colors", async () => {
    const index = await buildThemeIndex();

    // v3's red-500 (#ef4444) is not v4's red-500 anymore (v4 recalculated the
    // palette in OKLCH space) - this must honestly fail to match, not silently
    // snap to a now-different color.
    expect(index.lookup("color", "#ef4444")).toBeUndefined();
    // v4's actual red-500 does match.
    expect(index.lookup("color", "#fb2c36")).toBe("text-red-500");
  });

  it("returns undefined for values that don't match anything", async () => {
    const index = await buildThemeIndex();

    expect(index.lookup("color", "not-a-real-color")).toBeUndefined();
    expect(index.lookup("padding", "17px")).toBeUndefined();
  });
});
