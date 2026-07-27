import { Command } from "commander";
import { resolve } from "node:path";
import { discoverScssFiles } from "./discoverFiles.js";
import { runConvert } from "./convert.js";

const program = new Command();

program
  .name("scss-tw")
  .description("Agentic SCSS to Tailwind CSS migration CLI");

program
  .command("convert")
  .description("Convert SCSS files in a directory to Tailwind CSS")
  .argument("<path>", "directory containing SCSS files")
  .option("--dry-run", "list discovered SCSS files without converting")
  .option("--llm", "use the Claude API to resolve constructs the deterministic pipeline can't handle")
  .option("--inline-markup", "inline migrated Tailwind classes into HTML markup and prune the SCSS source")
  .option("--tailwind-version <version>", "Tailwind CSS major version to target: 3 or 4", "3")
  .action(
    async (
      path: string,
      options: { dryRun?: boolean; llm?: boolean; inlineMarkup?: boolean; tailwindVersion: string },
    ) => {
      const rootDir = resolve(path);

      if (options.dryRun) {
        const files = await discoverScssFiles(rootDir);
        for (const file of files) {
          console.log(file);
        }
        return;
      }

      if (options.tailwindVersion !== "3" && options.tailwindVersion !== "4") {
        console.error(`Invalid --tailwind-version "${options.tailwindVersion}": must be "3" or "4".`);
        process.exitCode = 1;
        return;
      }

      try {
        const report = await runConvert(rootDir, {
          llm: options.llm,
          inlineMarkup: options.inlineMarkup,
          tailwindVersion: options.tailwindVersion,
        });
        console.log(`Processed ${report.filesProcessed} file(s).`);
        if (report.unresolved.length > 0) {
          console.log(`${report.unresolved.length} item(s) need manual review — see report.json.`);
        } else {
          console.log("Everything converted cleanly.");
        }
      } catch (err) {
        console.error((err as Error).message);
        process.exitCode = 1;
      }
    },
  );

program.parse();
