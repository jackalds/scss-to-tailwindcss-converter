import type { IRRule } from "./nestingFlattener.js";
import type { UnresolvedNote } from "./substitute.js";

export interface UnresolvedTask {
  selector?: string;
  reason: string;
  raw: string;
}

export function collectUnresolvedTasks(rules: IRRule[], fileUnresolved: UnresolvedNote[] = []): UnresolvedTask[] {
  const tasks: UnresolvedTask[] = [];

  for (const rule of rules) {
    for (const note of rule.unresolved ?? []) {
      tasks.push({ selector: rule.selector, reason: note.reason, raw: note.raw });
    }
  }

  for (const note of fileUnresolved) {
    tasks.push({ reason: note.reason, raw: note.raw });
  }

  return tasks;
}
