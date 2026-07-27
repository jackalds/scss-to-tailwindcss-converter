import { writeFile } from "node:fs/promises";
import type { Report } from "./reportModel.js";

export async function writeReport(report: Report, path: string): Promise<void> {
  await writeFile(path, `${JSON.stringify(report, null, 2)}\n`, "utf-8");
}
