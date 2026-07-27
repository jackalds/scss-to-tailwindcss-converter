import type { ThemeExtend } from "./themeModel.js";

function serializeBucket(entries: Record<string, string>): string {
  const lines = Object.entries(entries).map(([key, value]) => `        "${key}": ${JSON.stringify(value)},`);
  return `{\n${lines.join("\n")}\n      }`;
}

export function writeTailwindConfig(theme: ThemeExtend): string {
  const bucketNames = Object.keys(theme);

  const extendLines = bucketNames
    .map((bucket) => `      ${bucket}: ${serializeBucket(theme[bucket])},`)
    .join("\n");

  return `/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [],
  theme: {
    extend: {
${extendLines}
    },
  },
  plugins: [],
};
`;
}
