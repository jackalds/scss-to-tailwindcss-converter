export interface ClassAttribute {
  /** Offset of the start of the whole `class="..."` attribute text within the source. */
  start: number;
  /** Offset of the end of the whole `class="..."` attribute text within the source. */
  end: number;
  /** The raw class attribute value, e.g. "btn active". */
  value: string;
  /** False if this attribute contains templating syntax and must not be rewritten. */
  isStatic: boolean;
}

export interface MarkupAdapter {
  extensions: string[];
  findClassAttributes(source: string): ClassAttribute[];
  /** Rebuild the full `class="..."` attribute text from a new class list value. */
  renderClassAttribute(value: string): string;
}
