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
- Nested folders (the folder-line indentation is already per nesting level).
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
