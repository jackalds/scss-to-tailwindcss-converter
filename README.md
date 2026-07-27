# scss-to-tailwindcss-converter

An agentic CLI that migrates SCSS-based styling to Tailwind CSS.

Converting SCSS to Tailwind is inherently lossy — SCSS defines styles in stylesheets,
Tailwind is applied as utility classes in markup. This tool runs a two-stage pipeline
so you can control how far the migration goes:

- **Stage A (deterministic)** — parses your SCSS (variables, maps, nesting, simple
  mixins/`@extend`, media queries, pseudo-classes) and converts it to a Tailwind theme
  file plus `@apply`-based CSS keyed to your original selectors. Markup is untouched.
- **Stage 3 (optional, `--llm`)** — for constructs the deterministic pipeline can't
  resolve (control-flow mixins, custom functions, complex interpolation), calls the
  Claude API and validates its proposed classes against a real Tailwind compile before
  accepting them. Anything that fails validation is reported, never silently applied.
- **Stage B (optional, `--inline-markup`)** — inlines the migrated Tailwind classes
  directly into HTML/JSX/TSX/Vue/Svelte markup, replacing `class`/`className`
  attributes, and prunes the corresponding SCSS. Only unambiguous static class
  attributes are rewritten; anything dynamic (`clsx()`, template literals, `:class`
  bindings, `class:name` directives) is left alone and flagged in the report.

Anything the pipeline can't safely handle is **flagged for manual review, never
guessed at** — see `report.json` after each run.

## Install

```bash
npm install
npm run build
```

This produces the `scss-tw` binary at `dist/cli.js`. Run it directly with Node, link
it locally, or use `npm run dev` during development (runs the TypeScript source via `tsx`
without a build step).

```bash
node dist/cli.js convert <path> [options]
# or, for local development:
npm run dev -- convert <path> [options]
```

## Usage

```bash
scss-tw convert <path> [options]
```

`<path>` is a directory. It's scanned recursively for `.scss` files, skipping
`node_modules/` and `.git/`.

### Options

| Flag | Description |
|---|---|
| `--dry-run` | List discovered `.scss` files without converting anything. |
| `--tailwind-version <version>` | Target Tailwind major version: `3` (default) or `4`. |
| `--llm` | Use the Claude API to resolve constructs the deterministic pipeline can't (requires `ANTHROPIC_API_KEY`). |
| `--inline-markup` | Inline migrated Tailwind classes into HTML/JSX/Vue/Svelte markup and prune the migrated SCSS. |

### Examples

List the SCSS files that would be processed:

```bash
scss-tw convert ./src --dry-run
```

Convert against Tailwind v3 (default), deterministic only:

```bash
scss-tw convert ./src
```

Convert against Tailwind v4:

```bash
scss-tw convert ./src --tailwind-version 4
```

Convert with LLM fallback for constructs the deterministic pipeline can't resolve:

```bash
export ANTHROPIC_API_KEY=sk-...
scss-tw convert ./src --llm
```

Convert and inline the resulting classes into markup:

```bash
scss-tw convert ./src --inline-markup
```

All flags can be combined, e.g. `scss-tw convert ./src --tailwind-version 4 --llm --inline-markup`.

## Output

- **`*.tw.css`** next to each converted `.scss` file — `@apply` rules keyed to your
  original selectors, for anything not inlined into markup.
- **`tailwind.config.js`** (Tailwind v3) or **`tailwind-theme.css`** (Tailwind v4) at
  the root of `<path>` — your SCSS variables/maps translated into a Tailwind theme.
- **`report.json`** at the root of `<path>` — every item that needed manual review,
  with the file, selector, reason, and original raw source.
- With `--inline-markup`: your HTML/JSX/Vue/Svelte files are rewritten in place, and
  migrated rules are pruned from the source `.scss`.

## Known limitations

- `@use` is resolved for relative and same-directory partials (following Sass's
  `_name.scss` convention), exposing the target module's mixins and variables under
  its namespace — but `@forward`, `@use ... with (...)` configuration overrides, and
  wildcard `as *` imports are not, and are flagged rather than resolved. A missing
  target file or a circular `@use` chain is also flagged, not guessed at.
- `#{...}` interpolation is resolved only when it's the *entire* value (e.g.
  `--prop: #{$var};`). Interpolation used to build a property name or concatenated
  string (e.g. `--#{$name}-color: ...`) is not supported.
- Sass built-in module functions (e.g. `color.adjust()`, `math.div()`) are not
  evaluated — a declaration or mixin body that calls one is flagged, not computed.
- CSS Modules / Vue `scoped` styles: markup scanning is global-class-name based, not
  scope-aware.
- Dynamic markup classes (`clsx()`, template literals, ternaries, `:class` bindings,
  `class:name` directives) are never rewritten — only statically-analyzable class
  attributes are.

## Development

```bash
npm run typecheck   # tsc --noEmit
npm test            # vitest run
npm run build        # tsup
```
