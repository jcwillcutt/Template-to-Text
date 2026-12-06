# Development guide

The shipped artefact is **one file**. The repository keeps it as modules so it can be tested, and a build step
concatenates them. The original single-file sources in the repo root (`template-to-text.tsx`, `t2t2_bugs.tsx`,
`template-syntax-guide`, `Errors/`) are untouched and are used only as reference material and as the test oracle.

```
npm install
npm test            # unit + behaviour + differential + build tests (vitest)
npm run typecheck   # strict type-check of src/engine, src/domain, src/format, tests
npm run build       # writes dist/template-to-text.tsx  <- the single file to deploy
npm run bench       # old vs. new engine timings (add `-- legacy` for only the old one)
```

`dist/template-to-text.tsx` has **all comments and blank lines removed** (comments stay in `src/`), so its line numbers
are as small as possible; compiler errors from the host refer to that stripped file. Comments are found as syntax-tree
trivia, never by text matching, so strings, template literals (e.g. the syntax guide) and JSX text are untouched;
`tests/build/bundle.test.ts` proves the stripped file has the same syntax tree as the commented build.

## Layout

```
src/
  domain/types.ts            product / variant / template / selection data types
  storage/                   shop-metafield constants, GraphQL, JSON <-> typed data
  format/helpers.ts          slugify, sanitizeExtension, display helpers
  engine/                    the template engine (pure TypeScript, no UI, no Shopify)
    lexicon.ts  scan.ts      reserved words, identifier grammar, brace-aware scanning
    parse.ts                 text -> AST (parsed once; cached)
    ast.ts                   node / condition / context types
    evaluate.ts              AST + context -> text (one pass, document order, resource guards)
    fields.ts                {{ product.* }} / {{ variant.* }} / metafield / selection.* resolution
    math.ts  datetime.ts  wrap.ts  zip.ts  rows.ts  markers.ts
    textops.ts               index / repeat / replace / insert, and the case / strip conversions
    plan.ts                  file planning: counts, names, Merge IF grouping, zip names
    multi.ts                 downloads of several templates at once (grouped / alternate, folders)
    templates-catalog.ts     editor menu snippets + field catalogs
    index.ts                 what the UI imports (test / typecheck entry; not shipped)
  ui/
    Extension.tsx               the component: calls useAppState and shows the page for the current view
    app-state.tsx               useAppState(): all state, Shopify reads/writes and event handlers (one hook)
    views/                      one module per page, each `makeXView(s, shared)` returning its render function:
      shared.tsx                  Insert menus, product rows and pager, template/folder rows
      main.tsx editor.tsx selection.tsx settings.tsx globals.tsx
    pure helpers (unit-tested):
    search-query.ts search.ts   product search grammar and matching, scanner/paste handling
    interaction.ts              insert-into-text, double-click detection
    template-list.ts            template list order: pins, folders, search, folder membership
    view-state.ts               what the main page remembers across reloads; Download Settings keys
    syntax-guide.tsx format.tsx graphql.ts
templates/                   ready-made templates (wall-pricing-sheet.html), tested in tests/templates
scripts/build.mjs            concatenates src/ -> dist/template-to-text.tsx
scripts/bench.ts             performance comparison
tests/                       see docs/testing.md
```

## The single-file rule

All modules share ONE scope in the bundle, so:

1. Use normal `import { x } from './y'` / `export function ...` while authoring; `scripts/build.mjs` strips relative
   imports and `export` modifiers, hoists/merges external imports (`preact`), and keeps the single
   `export default`.
2. **Top-level names must be unique across the whole project.** The build fails with the clashing name.
3. No `export { a, b }` or `export * from` (they can't be flattened safely) -- use inline `export`.
4. Order matters only for load-time constants; the order is the `ORDER` array in `scripts/build.mjs`. A new module
   must be added there (a test fails if a file in `src/` is neither listed nor the `engine/index.ts` entry point).
5. Don't import from `src/engine/index.ts` inside `src/` (it is not part of the bundle). Import the defining module.

`tests/build/bundle.test.ts` proves the output is a faithful single file: no leftover module syntax, only `preact`
imports, exactly one default export, every identifier resolves (the only free name is the Shopify `shopify` global),
and the engine inside the bundle renders identically to the one imported from `src/`.

## Adding a template feature

1. Parse it in `engine/parse.ts` (a new opener/closer pair in `OPENERS`/`CLOSERS`, a node type in `ast.ts`).
2. Evaluate it in `engine/evaluate.ts`. Loops must follow the loop protocol (`ctx.ctl`, `tick(ctx)` for the step
   budget).
3. If it introduces a keyword that could clash with a variable name, add it to `RESERVED_ASSIGNMENT_NAMES` and
   `RESERVED_KEYWORDS_IN_USE` (`engine/lexicon.ts`); `tests/engine/lexicon.test.ts` checks the pair stays consistent.
   A block tag that always starts with `#` (like `#case` / `#strip`) does not need to be reserved.
4. Add behaviour tests (`tests/engine/*.test.ts`), the syntax-guide entry (`template-syntax-guide` is legacy; the
   in-app copy is `src/ui/syntax-guide.tsx`), and a case in the generator (`tests/helpers/template-gen.ts`) if the
   legacy engine had the feature.

## Global variables

`{{ $global:NAME }}` is expanded as **text** in `compileTemplate` (`lexicon.ts: spliceGlobalVariables`), before parsing,
so a global can be used anywhere a token can. Globals may use globals; expansion is capped (`GLOBAL_MAX_EXPANSIONS`,
`GLOBAL_MAX_CHARS`, `GLOBAL_MAX_MS`) and a global whose braces do not balance is replaced by a marker. The compile cache
key includes every global reached, directly or through other globals.

## Compatibility

`tests/build/compat.test.ts` keeps the engine to ES2019-level APIs (no `.at()`, `replaceAll`, `structuredClone`,
lookbehind, logical assignment, ...) because older Chrome versions are in use.
