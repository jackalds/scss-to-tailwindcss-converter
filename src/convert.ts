import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { discoverScssFiles, discoverFiles } from "./discoverFiles.js";
import { buildIR, type IR } from "./stageA/ir.js";
import { parseScss } from "./stageA/scssParser.js";
import { resolveModuleUses } from "./stageA/moduleResolver.js";
import { mapRulesToTailwind, type MappedRule } from "./stageA/tailwindMapper.js";
import { writeTailwindCss } from "./stageA/cssWriter.js";
import { buildThemeExtend } from "./stageA/themeModel.js";
import { writeTailwindConfig } from "./stageA/themeWriter.js";
import { collectUnresolvedTasks } from "./stageA/unresolved.js";
import type { Report, UnresolvedItem } from "./report/reportModel.js";
import { writeReport } from "./report/reportWriter.js";
import { AnthropicLlmClient, type LlmClient } from "./stage3-llm/claudeClient.js";
import { resolveWithLlm } from "./stage3-llm/fallbackResolver.js";
import { htmlAdapter } from "./stageB/adapters/htmlAdapter.js";
import { jsxAdapter } from "./stageB/adapters/jsxAdapter.js";
import { vueAdapter } from "./stageB/adapters/vueAdapter.js";
import { svelteAdapter } from "./stageB/adapters/svelteAdapter.js";
import { inlineMarkup, pruneMigratedRules } from "./stageB/inliner.js";
import { stringify as stringifyScss } from "postcss-scss";
import { mapRulesToTailwindV4 } from "./stageA/v4/tailwindMapperV4.js";
import { buildThemeIndex, type ThemeIndex } from "./stageA/v4/themeIndexBuilder.js";
import { writeThemeCss } from "./stageA/v4/themeWriterV4.js";
import { validateTailwindClassesV4 } from "./stage3-llm/validatorV4.js";

export interface ConvertOptions {
  llm?: boolean;
  llmClient?: LlmClient;
  inlineMarkup?: boolean;
  tailwindVersion?: "3" | "4";
}

interface FileResult {
  file: string;
  source: string;
  mapped: MappedRule[];
}

export async function runConvert(rootDir: string, options: ConvertOptions = {}): Promise<Report> {
  const tailwindVersion = options.tailwindVersion ?? "3";
  const files = await discoverScssFiles(rootDir);

  const allVariables: Record<string, string> = {};
  const allMaps: Record<string, Record<string, string>> = {};
  const unresolved: UnresolvedItem[] = [];
  const fileResults: FileResult[] = [];

  const llmClient: LlmClient | undefined = options.llmClient ?? (options.llm ? new AnthropicLlmClient() : undefined);

  // Phase 1: parse every file first so the project's full variables/maps are known
  // up front - the v4 path needs the complete custom theme before it can build its
  // utility reverse-index (a single index is built once, not per file).
  const parsedFiles: { file: string; source: string; ir: IR }[] = [];
  for (const file of files) {
    const source = await readFile(file, "utf-8");
    const root = parseScss(source, file);
    const moduleResolution = await resolveModuleUses(root, file);
    const ir = buildIR(source, file, moduleResolution);
    parsedFiles.push({ file, source, ir });

    Object.assign(allVariables, ir.variables);
    for (const map of ir.maps) {
      allMaps[map.name] = { ...(allMaps[map.name] ?? {}), ...map.entries };
    }
  }

  const projectTheme = buildThemeExtend(
    allVariables,
    Object.entries(allMaps).map(([name, entries]) => ({ name, entries })),
  );

  const themeIndex: ThemeIndex | undefined =
    tailwindVersion === "4" ? await buildThemeIndex(projectTheme) : undefined;

  // Phase 2: map each file's rules to Tailwind classes, then resolve anything
  // left unresolved via the LLM fallback (if enabled).
  for (const { file, source, ir } of parsedFiles) {
    const { mapped, unmapped } =
      tailwindVersion === "4" ? await mapRulesToTailwindV4(ir.rules, themeIndex!) : await mapRulesToTailwind(ir.rules);

    const tasks = collectUnresolvedTasks(ir.rules, ir.fileUnresolved);
    const llmResolvedSelectors = new Set<string>();

    if (llmClient && tasks.length > 0) {
      const validate =
        tailwindVersion === "4" ? (classes: string[]) => validateTailwindClassesV4(classes, projectTheme) : undefined;

      for (const task of tasks) {
        const result = await resolveWithLlm(task, llmClient, {
          variables: ir.variables,
          theme: projectTheme,
          cacheDir: rootDir,
          validate,
        });

        if (result.accepted && task.selector) {
          llmResolvedSelectors.add(task.selector);
          const existing = mapped.find((m) => m.selector === task.selector);
          if (existing) {
            existing.tailwindClasses.push(...result.utilityClasses!);
          } else {
            mapped.push({ selector: task.selector, tailwindClasses: result.utilityClasses! });
          }
        } else {
          unresolved.push({
            file,
            selector: task.selector ?? "(file-level)",
            reason: result.accepted ? task.reason : `${task.reason} (LLM fallback: ${result.rejectionReason})`,
            raw: task.raw,
          });
        }
      }
    } else {
      for (const task of tasks) {
        unresolved.push({ file, selector: task.selector ?? "(file-level)", reason: task.reason, raw: task.raw });
      }
    }

    for (const rule of unmapped) {
      if (llmResolvedSelectors.has(rule.selector)) continue;
      if (rule.unresolved && rule.unresolved.length > 0) continue;
      unresolved.push({
        file,
        selector: rule.selector,
        reason: "no Tailwind utility mapping found for this rule",
        raw: rule.declarations.map((d) => `${d.prop}: ${d.value}`).join("; "),
      });
    }

    fileResults.push({ file, source, mapped });
  }

  const migratedSelectors = new Set<string>();

  if (options.inlineMarkup) {
    const adapters = [htmlAdapter, jsxAdapter, vueAdapter, svelteAdapter];
    const markupSources = new Map<string, string>();
    for (const adapter of adapters) {
      for (const extension of adapter.extensions) {
        for (const file of await discoverFiles(rootDir, extension)) {
          markupSources.set(file, await readFile(file, "utf-8"));
        }
      }
    }

    const allMapped = fileResults.flatMap((r) => r.mapped);
    const { rewrittenMarkup, migratedSelectors: migrated, decisions } = inlineMarkup(
      markupSources,
      allMapped,
      adapters,
    );
    for (const selector of migrated) migratedSelectors.add(selector);

    for (const [file, newSource] of rewrittenMarkup) {
      await writeFile(file, newSource, "utf-8");
    }

    for (const decision of decisions) {
      if (!decision.safe) {
        unresolved.push({
          file: "(markup)",
          selector: `.${decision.className}`,
          reason: decision.reason!,
          raw: `class="${decision.className}"`,
        });
      }
    }
  }

  for (const { file, source, mapped } of fileResults) {
    const fileMigrated = mapped.some((m) => migratedSelectors.has(m.selector));
    const remainingMapped = mapped.filter((m) => !migratedSelectors.has(m.selector));

    if (fileMigrated) {
      const root = parseScss(source, file);
      pruneMigratedRules(root, migratedSelectors);
      await writeFile(file, root.toString(stringifyScss), "utf-8");
    }

    if (remainingMapped.length > 0) {
      const outputPath = file.replace(/\.scss$/, ".tw.css");
      await writeFile(outputPath, writeTailwindCss(remainingMapped), "utf-8");
    }
  }

  if (Object.keys(allVariables).length > 0 || Object.keys(allMaps).length > 0) {
    if (tailwindVersion === "4") {
      await writeFile(join(rootDir, "tailwind-theme.css"), writeThemeCss(projectTheme), "utf-8");
    } else {
      await writeFile(join(rootDir, "tailwind.config.js"), writeTailwindConfig(projectTheme), "utf-8");
    }
  }

  const report: Report = { filesProcessed: files.length, unresolved };
  await writeReport(report, join(rootDir, "report.json"));

  return report;
}
