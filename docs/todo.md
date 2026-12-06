# Template to Text: to-do and improvement notes

Kept for later work. (The "needs testing in a live admin" list was reviewed and cleared by the owner.)

## Open bugs and unconfirmed fixes
- **Single-file downloads:** the browser ignores a plain single-file data link (zip links download). Default is now to wrap a single file in a zip
  (Settings > Download Settings). Next options: a `blob:` link, or a small helper endpoint if the app gets a backend.
- **Folder contents at the bottom of the list:** the template table is rebuilt whenever its rows change. If that does not fix it, replace Shopify's
  table with a plain stack of rows (loses the row hover highlight).
- Current Selection page: "Load Selected" still ignores which items are ticked.
- An empty `field:` term in the product search breaks the search (owner said to ignore for now).
- Metafield-text search across pages no longer works, except as a fallback when Shopify returns nothing for the search.
- Variant lists do not appear on the Settings > History page yet.

## Parked features
- Metafield filter menu: list only defined product metafields (`metafieldDefinitions(ownerType: PRODUCT)`); picking one inserts `metafields.ns.key:` into the search box.
- Inventory/scan mode (normal vs scanner search behaviour).
- Shopify-style filter dropdown (collection, vendor, product type, tag, status, inventory): see `product-filters-feasibility.md`.
- **Done:** nested template folders (subfolders, Move folder, a line per level).
- Product-page button that opens Template to Text with that product selected (needs a separate UI extension; deployment details still needed).
- Make Download Settings shop-wide instead of per-device (extension storage may be per device).
- The owner's "string pricing sheet" template: its text was never seen.
- `wall-pricing-sheet`: QR codes come from `api.qrserver.com` (needs internet when printing); an embedded offline QR generator is an option (~20 KB).

## Improvements suggested

### Technical
- Split `src/ui/Extension.tsx` (4,000+ lines) into views and small hooks (selection, templates/folders, download, saved page state); replace the many
  `useState` calls with a reducer.
- UI tests are source-string "wiring" tests: they catch accidental deletions, not behaviour. Add a harness that renders components with a fake `shopify`
  object (double clicks, echoed checkbox events), or test against a dev store.
- No CI: add a GitHub Action running the tests, the type check and the "committed `dist` is up to date" check.
- Slim the product query (up to 100 variants and 50 metafields per product, 25 products per page): load variants only for selected products.
- Do not swallow errors: History and some storage writes fail silently; add a small "something did not save" notice.
- Downloads: base64 data links grow files by a third and can hit size limits; fix single-file downloads properly.
- Concurrent edits: storage is read-then-write, so two people editing at once can overwrite each other (owner said to ignore; still the main data-loss risk).

### Product and UI
- Template editor: live preview with a real selected product, a problems list (unresolved variables, unclosed blocks), export/import of templates as a backup.
- Template language: `#elseif` (nesting is required today), clearer text-comparison rules, an explicit way to treat a variable as a number.
- Selecting: show the selected count across all pages; an "Only this variant" button next to each variant; saved searches.
- Product table: optional columns (SKU, price, barcode).
- Search: the same search can behave differently on Shopify's side and in the local check; finishing the filter menu would make them agree.
- Consistency: the template search box is not remembered across reloads, while the product search is.

## Audit (December 2026)

Findings from reading the current code; each was checked against it. Ordered by value for effort within each group.

### Performance (likely to matter on large selections and older Chrome)
- **Done:** ~~The editor Preview renders on every keystroke~~ (now only while the popup is open, 300 ms after the last edit).
- **(was)** The editor Preview renders on every keystroke, even when the Preview popup is closed: `preview` is a `useMemo` over
  `editorBody` that runs `buildOutputFiles` for the whole selection. With a large selection every key press renders every
  file. Fix: build only while the popup is open, and debounce (~300 ms).
- **The download is rebuilt on every selection or template change**, eagerly (every file rendered and zipped) even if the
  merchant never downloads. The sandbox needs the link ready before the click, so it cannot be fully lazy, but it can be
  debounced, and skipped while the selection is still changing quickly (e.g. Select All on a page).
- The product page query asks for up to 100 variants and 50 metafields for each of 25 products; the loaded-products cache
  holds up to 3,000 such products and is copied (`{...prev}`) on every page. Load variants/metafields only for selected
  products, or lower the cache cap.
- Every template change (pin, move, copy, folder delete) re-reads and rewrites all 10 template metafields.

### Correctness and diagnostics
- **Done:** download and Preview failures now show the reason (multi-template downloads name the template).
- **(was)** Download / Preview failures show a generic message ("could not be generated"); the real reason (no file break set,
  a runaway loop limit, a missing field) is thrown away by `catch {}`. Show the error text.
- **Done:** equation results are shown to 15 significant digits, division by zero shows a marker, and `#case=fN` / `rN` keep N decimals.
- **(was)** Math has no rounding: `{{ = 0.1+0.2 }}` gives `0.30000000000000004`, `{{ = 10/3 }}` gives `3.3333333333333335`,
  `{{ = 1/0 }}` is blank. Add rounding / fixed decimals (see "number formatting" below) and a visible marker for division by zero.
- **Unknown field names render blank silently** (`{{ product.titel }}`). The field catalog is known, so the editor can warn
  the same way it now warns about unrecognized functions and unbalanced braces.
- Unclosed blocks and closing tags without an opener are printed as text with no warning; the same editor lint can list them.

### Features
- Number formatting: decimals are done (`#case=fN`/`rN`); thousands separators and currency symbols remain.
- (was) **Number formatting** function, e.g. `{{ #number=2 }}...{{/number}}` (fixed decimals, rounding, thousands separators,
  optional currency symbol). Price tags and CSV feeds need it.
- **Print action** extension (`admin.product-index.selection-print-action.render` / product details): print HTML templates
  such as the wall pricing sheet straight from Shopify's print dialog, avoiding the download problem. Needs a spike: its
  `src` must be a URL, and whether a generated `data:`/`blob:` document works without an app backend is unknown.
- **Variant metafields** (`variant.metafield.NS.KEY`): not fetched or supported today.
- **Template backup**: export/import all templates (and folders, globals) as one JSON file.
- **Live preview** in the editor (debounced, first few products) instead of opening the Preview popup.
- **Pre-download summary**: number of files/rows, products and variants, and how many had blank SKUs/barcodes/prices.
- **"Only this variant"** button next to each variant, and a selected count across all pages.

### Code structure
- **Partly done:** the views are split out (`src/ui/views/*`, `Extension.tsx` is now ~30 lines); the state and handlers are one ~3,100-line hook, `useAppState` (`src/ui/app-state.tsx`). Next: split that hook by domain.
- (was) `src/ui/Extension.tsx` is 4,700 lines with 88 `useState` hooks and nine silent `catch {}` blocks. Split it into views
  (main, editor, selection, settings, globals) and hooks (products, templates/folders, download, saved page state); move
  related state into reducers.
- UI behaviour is tested only through source-text "wiring" tests; a render harness with a fake `shopify` object would test
  clicks, checkbox echoes and downloads for real.
- Add CI (tests, type check, `dist` freshness).

### UI
- Template list: show each template's file break and extension as small badges; folder counts.
- Product table: optional SKU / price / barcode columns.
- Accessibility: the "✓" selected marker and "📝 Note" are text characters; use icons or badges with labels.
