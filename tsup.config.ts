import { defineConfig } from "tsup";
import { dependencies } from "./package.json";

export default defineConfig({
  entry: ["src/cli.ts"],
  format: ["esm"],
  target: "node18",
  clean: true,
  external: Object.keys(dependencies),
  banner: {
    js: "#!/usr/bin/env node",
  },
});
