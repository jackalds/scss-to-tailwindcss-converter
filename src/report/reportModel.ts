export interface UnresolvedItem {
  file: string;
  selector: string;
  reason: string;
  raw: string;
}

export interface Report {
  filesProcessed: number;
  unresolved: UnresolvedItem[];
}
