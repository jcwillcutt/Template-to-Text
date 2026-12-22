# Known issues (reported by the app owner)

Status key: **Verified** = reproduced by running the code; **Diagnosed** = root cause read from the code, not run (the UI can't run outside Shopify admin); **Fix ready** = a tested patch exists in this repo.

The source is a single Admin UI extension: `template-to-text.tsx` (Preact + Polaris `s-*` web components).
Line numbers below refer to commit `571da09`.

Docs on shopify.dev were unreachable from the sandbox this review ran in (egress blocked), so any claim below about a Polaris component's props is from memory and marked **[verify]**.

---

## 1. Product list text always overflows; user must scroll right to see Handle / Qty

**Status:** Diagnosed (UI), fix proposed.

**Where:** main view, product table, `template-to-text.tsx:8854-8989`, inside a `2fr 1fr` grid (`:8729`).

**Likely cause.** Several things stack up in the narrow left column:
- The *Product* cell holds thumbnail + title + (when selected) a full-width note text field + a checkbox per variant (`:8896-8944`). A text field has a large intrinsic min-width, so the cell, and therefore the table, can't shrink.
- *Handle* and *Qty* are plain columns after it. Once the table is wider than its container, `s-table` scrolls horizontally and they fall off the right edge.
- The table has `listSlot="primary"` on Product only; no other header declares a `listSlot`, so the component has no instruction for how to collapse into its stacked list layout when narrow. **[verify]** The "newest update" the owner noticed is probably a change in how `s-table` decides between table and list presentation (`variant` default, container-width breakpoint).
- `:8945-8951` aligns Handle/Qty with the Product cell by padding them with blank `<s-text> </s-text>` lines to mimic the height of the note/variant stack. That is brittle and adds height, but doesn't cause the width problem.

**Proposed fix (in order of preference):**
1. **Take the note field and variant checkboxes out of the table cell.** Render them in a detail row/panel under the selected product (or in the Selection view, which already has a note column). The Product cell then contains only thumbnail + title and can ellipsize, and the blank-spacer hack disappears.
2. **Give every header a `listSlot`** so narrow layouts degrade gracefully: Product `primary`, Handle `secondary`, Qty `inline` **[verify slot names against the current `s-table` reference]**, and/or set `variant="list"` explicitly for this narrow column instead of relying on `auto`.
3. **Make the page grid responsive** instead of a fixed `2fr 1fr` (`:8729`): stack Templates under Products below a container width, e.g. `gridTemplateColumns="@container (inline-size > 900px) 2fr 1fr, 1fr"` **[verify container-query syntax]**.
4. Truncate long handles (`s-text` with a max inline size / `truncate`-style prop **[verify]**) so one long handle can't widen everything.

Do (1)+(2) first; (3) is a cheap safety net.

---

## 2. Clicking anywhere in a product or template row should select it (with hover highlight); title link still navigates

**Status:** Diagnosed, fix proposed. Not yet implemented.

**Today.** Products: only the small `s-checkbox` (`:8890`) toggles selection. Templates: only the `s-clickable` wrapping the title text selects (`:9111-9121`), so the empty space and the `.ext` badge area of the row do nothing. Selected template has `background="subdued"`, but there is no hover state.

**Proposed fix.**
- **Products.** Put the click handler on the row. Two options:
  - `s-table-row` `clickDelegate={checkboxId}` **[verify: believed to exist; delegates row clicks to the element with that id and gives the row hover styling natively]**. Give each checkbox a stable `id={`sel-${p.id}`}`.
  - Fallback: `onClick` on `s-table-row`, ignoring clicks that began on interactive children:
    ```ts
    const onRowClick = (e: any, p: ProductData) => {
      if (e.target.closest?.('s-link, s-checkbox, s-text-field, s-button, a, input')) return;
      toggleProduct(p, !selectedProducts[p.id]);
    };
    ```
    Keep the existing "ignore a change that reports the current state" guard in `toggleProduct` (`:6499`); it already protects against echo loops.
- **Title link** keeps `href` + `target="_blank"`; the `closest('s-link')` check above is what stops it from also toggling.
- **Templates.** Make the whole row the click target: move `onClick` from the inner `s-clickable` onto an `s-clickable` that wraps the entire `s-grid` (row), and leave only the `⋯` menu button outside the clickable (or `stopPropagation` on it).
- **Hover highlight.** Admin UI extensions can't ship CSS. Options: native row hover from `clickDelegate` **[verify]**; for the template list use `s-clickable`'s own hover styling **[verify]**, or track `hoveredId` via `onMouseEnter/onMouseLeave` and set `background="subdued"` (selected) vs a lighter token for hover. A tiny `useHover(id)` helper is enough.
- Apply the same row-click behaviour to the Selection view table (`:8503-8626`), where rows currently have a "Use" checkbox.
- Accessibility: whole-row click must stay reachable by keyboard; keep the checkbox as the focusable control and don't remove its `accessibilityLabel`.

---

## 3. Rapid double-click on a template should open the editor

**Status:** Diagnosed, fix proposed. Not yet implemented.

**Today.** `onClick={() => setSelectedTemplateId(tpl.id)}` (`:9113`); `openEditTemplate` (`:6690`) is only reachable from the `⋯` menu. There is no double-click handling anywhere (`grep dblclick` finds nothing).

**Why not just `onDoubleClick`.** The first click sets state and re-renders the list (the selected row's `background`/`type` change), and web-component wrappers don't always forward `dblclick` **[verify]**. Detecting the pair yourself is more robust:

```ts
const lastTplClick = useRef<{ id: string; t: number } | null>(null);
const onTemplateClick = (tpl: TemplateData) => {
  const now = Date.now();
  const last = lastTplClick.current;
  lastTplClick.current = { id: tpl.id, t: now };
  if (last && last.id === tpl.id && now - last.t < 350) {
    lastTplClick.current = null;
    openEditTemplate(tpl);
    return;
  }
  setSelectedTemplateId(tpl.id);
};
```
- A `ref`, not state, so the second click sees the first click's timestamp even if the re-render hasn't flushed.
- Make sure `openEditTemplate` switches `view` to `'editor'` itself (check `:6690-6705`); the double-click must not leave the user on the main view.
- Add keyboard parity: `Enter` on a focused/selected template opens the editor.

---

## 4. `{{ #if }}` can't use values derived from variables or equations

**Status:** **Verified**, **Fix ready** (`docs/patches/lazy-if-evaluation.patch`).

### Reproduce
```
docs/repro/build-and-run.sh        # needs tsc + node; no Shopify required
```
On current code, 7 of 8 cases fail:
```
FAIL  var in condition              "small"   expected "big"        {{ x = 5 }}{{ #if={{ x }} > 3 }}…
FAIL  equation of var               "no"      expected "yes"        {{ x = 5 }}{{ #if={{ = {{x}}*2 }} == 10 }}…
FAIL  var derived from product, foreach   "--A-"  expected "-A-A"   (reads the PREVIOUS product's value)
FAIL  running total                 "[0][1][3][6!]" expected "[0][1][3!][6!]"
FAIL  while counter                 "0123"    expected "01[two]3"
PASS  foreach counter (always worked)
```
Loop counters of `selection.foreach` work only because `expandForeachBlocks` substitutes `i` into the text *before* rendering; any variable set with `{{ x = … }}` does not.

### Root cause
`renderTokens` (`:3638`) begins with `const withIf = applyIfBlocks(text, …)` - it resolves **every** `#if` block in the text up front, before the single document-order scanner (`renderTemplateText`) has executed any `{{ x = … }}` assignment in that text. So a condition reading `{{ x }}` sees the value left over from the previous pass (empty on first use, last iteration's value inside loops). Equations fail for the same reason because the variable inside `{{ = {{x}}*2 }}` is stale. The code's own doc comment says tokens "are evaluated in document order"; `#if` is the one construct that breaks that rule.

### Fix
Remove the up-front pass and treat `#if` as one more block kind inside the `renderTokens` dispatch loop: render the plain text before the `#if` first (running assignments), *then* evaluate the condition against the live `ctx.vars`, then render only the chosen branch recursively (so assignments inside a branch also run in order). It reuses the existing `findIfBlock`, `enclosingTokenEnd`, and unresolved-variable marker logic. See the patch (~35 lines). After the patch all 8 cases pass, plus these extra cases which also pass: variable set inside an earlier `#if`; `#if` nested inside an assignment value; condition built from a `#replace` result.

Follow-ups once the patch is in: delete the now-unused `applyIfBlocks` (`:3518`) and fix the comments that reference it (`:2100, 2145, 2247, 2256, 2265, 2320, 3605`).

### Related, from the same investigation
- **`Errors/if_math_error` uses `{{ \n }}`**, which is a retired token (the engine renders `[[ deprecated syntax removed … use the /return token ]]`). That sample template should use `{{ /return }}`. Aside from that, its `{{ #if={{ = {{ i }}%4 }} == 0 }}` condition works on current code (it's a foreach counter). The saved CSV in `Errors/` is old output from before session 6's regex fix, where whole `#if` blocks were echoed verbatim; it should be turned into a regression fixture (see suggestions).
- No `{{ #elseif }}`; chains require nesting.
- `<`, `>`, `<=`, `>=` between non-numeric strings silently return FALSE; `==` falls back to string equality. Consider a visible marker (as for unresolved variables) or a documented lexicographic comparison.
- Variables are stored as strings (`ctx.vars: Record<string,string>`), so `{{ #if={{ x }} }}` truthiness relies on string heuristics (`'0'`, `'false'`).

---

## Terminology note on storage ("unstructured metaobjects")

Metaobjects always require a **definition** (a schema), so a metaobject can't be "unstructured". The *unstructured* storage primitive in Shopify is a **metafield without a definition**, and that is what the app already does: templates are JSON in up to 10 shop-owned metafields `template_to_text.template_0..9` (`:156-169`, written at `:6068-6082`), selections and globals likewise. This is consistent with the requirement that all staff can read templates regardless of metaobject permissions, so **don't migrate templates to metaobjects**. See `docs/suggestions.md` §3 for storage hardening.

---

## Status update

* **#4 (`#if` with variables/equations): fixed in the new engine** (`src/engine/`, shipped via `dist/template-to-text.tsx`).
  Reproduction, tests and the cause are in `tests/engine/reported-issues.test.ts` and `docs/engine-rewrite.md`.
  The old patch (`docs/patches/lazy-if-evaluation.patch`) is kept for reference; it targets the legacy file, which is
  untouched.
* **#1-#3 implemented in `src/ui/Extension.tsx`** (unverified in a live Shopify admin; pure logic is unit-tested, the
  wiring is pinned by `tests/ui/wiring.test.ts`):
  * **How rows are clickable:** Shopify's admin components deliver click events only for interactive elements
    (`s-clickable`, `s-button`, `s-checkbox`...). Layout containers like `s-box` have no event props, so handlers placed on
    them never fire (an earlier attempt failed for exactly this reason). Both lists now use the supported
    `s-table-row clickDelegate` pattern from Shopify's own index-table example: the row's click is delegated to the
    checkbox (products) or to the clickable holding the name (templates), and the table supplies the hover highlight.
  * **#1 overflow:** the product table has two columns -- Product (checkbox, thumbnail, title link, handle, note and
    variants stacked in one flexible column) and Qty -- instead of four; pager above and below.
  * **#2:** a click anywhere on a product row toggles it; anywhere on a template row selects it (selected = bold with a
    check mark). The title link, the note field and the variant checkboxes keep their own behaviour.
  * **#3:** two clicks on the same template within 400 ms open the editor (ref-tracked; clicks closer than 30 ms are the
    same physical click delivered twice and are ignored).
  * Changed look: the pinned/unpinned divider in the template list is gone (pinned templates are still listed first and
    keep the blue actions button).
  * Not changed: the Selection view's table may overflow the same way and has no row click.

* **Multi-template downloads and Selection view controls (unverified in a live admin):** templates are multi-select (click
  toggles, a quick double click still opens the editor and leaves the selection as it was). Settings > Download Settings
  chooses "Group downloads by Template" (default; `multiple-templates-<date time>.zip` holding each template's usual
  files/folder) or "Alternate Templates Every Selection" (numbered files, product 1 template 1, product 1 template 2, ...;
  templates of different file-break types go in `<type>-<date time>/` subfolders). Logic: `src/engine/multi.ts`, tests in
  `tests/engine/multi-template.test.ts`.  The Selection view lost its remove-X
  buttons, "Clear Selection" became "Clear Selected", checkboxes/Select All appear on the Current Selection too, and a
  Reorder button (black when on) shows/hides the arrows.

* **Template folders, Copy template, searched-variant shading (unverified in a live admin):** Add is a menu (template or
  folder); folders live in the `template_to_text.template_folders` metafield and a template's folder is stored on the
  template (`folderId`, written only when set). A folder's triple dots rename or delete it (its templates return to the
  main list); a template's triple dots have Move (folder checklist, unchecking returns it to the main list) and Copy
  template (title + " Copy", same folder, unpinned). While a template search is active the list is flat. In the product
  list, a variant whose SKU or barcode equals a term of the search is shaded darker.

* **Remembered page, Manage, selected summary (unverified in a live admin):** the main page's search text, selected
  products (variant picks, notes), free-standing notes, selected templates and open folders are saved to
  `shopify.storage` (the extension's own browser storage, 400 ms after each change) and restored on start, so clicking
  through to a product and back keeps them (`src/ui/view-state.ts`). An extension cannot edit the admin page's URL, so
  the URL-parameter approach was not used. A template's menu item "Move" is now "Manage" (folder icon), and the
  Products header reads "(variants|templates) selected".

* **Multi-folder templates and folder lines:** a template can be in several folders (`folderIds` on the template; the single
  `folderId` older builds wrote is read as a one-item list) and is listed under each; with no folder it is in the main
  list. Add selected / Remove selected / Manage only add or remove that folder's membership (nothing is stolen from other
  folders). Templates in an open folder have a vertical line on the left (one per nesting level, ready for nested folders),
  and a pinned folder's triple dots are black like a pinned template's.

* **Folder fixes (unverified in a live admin):** template searches now include folders (a folder whose name matches shows all its
  templates; a folder holding a match shows just the matches; every folder is open while searching). Manage lists "Main page"
  first (ticking it removes the template from every folder) and applies the checkbox state each change event reports (the
  earlier version flipped its own state, so an echoed event undid the change). The template table is keyed by its row list, so
  any change to which rows show, or their order, rebuilds the table instead of moving live rows (the suspected cause of folder
  contents appearing at the bottom). A quick double click on a folder opens it once.

* **Main page plus folders:** a template can be on the main page and in folders at once (`onMain`, stored only for a template that is in
  folders). Adding a template to a folder keeps it on the main page too (untick "Main page" in Manage to move it); taking it out of its
  last folder puts it back; Main page can't be unticked while the template is in no folder.

* **Download Settings now persist:** the packaging choice is saved to the extension's storage (`download_mode`) when changed and read on start.

* **Single-file downloads and page-only bulk select:** a single file is now offered as a base64 `application/octet-stream` data link (the same kind
  as the zip link, which downloaded; the percent-encoded text link was ignored by the browser). The product rows are exactly the page Shopify
  returned, so Select All / Select All In Stock act on the visible rows only; already-loaded products that match the search locally are shown
  only when Shopify returns nothing for it (text that lives only in metafield values).

* **Globals, `#case` / `#strip`, brace guard:** globals can use globals (guarded: 2,000 expansions / ~2 MB / ~2 s, then a marker); a global with
  unbalanced `{{ }}` is replaced by a marker instead of eating the text around it (that is what produced `{{/length}}>15 }}Small...` in the output: the
  global contained a stray `}}`); the global and template editors warn about unbalanced braces. New functions `{{ #case=... }}` and `{{ #strip=... }}`
  (syntax guide section 9). Also fixed: the template Body field's `labelAccessibilityVisibility` attribute had been corrupted in the modular
  copy, which made its label visible.
* **Opening a single HTML download (unverified in a live admin):** Settings > Download Settings > "A download that is one HTML file":
  Open HTML on Download (the button opens the page in a new tab, no download), Open HTML and Download (opens the page; the popup
  that follows has the download button), Download HTML Only (default, unchanged). Saved in extension storage (`html_open_mode`).
  The page is offered as a `blob:` address (browsers refuse to open `data:` pages in a new tab); whether Shopify's sandbox lets that
  tab open is unconfirmed, so the popup always offers the download as a fallback. One click can follow only one link, so "Open and
  Download" needs the second click in the popup. Multi-file downloads (zips) are not opened.
* **In-stock variant picks:** ticking a product (by hand, Select all shown or Select all in stock) ticks only its in-stock variants
  (more than 0 on hand, or inventory not tracked -- `inventoryItem.tracked` is now loaded); a product with none in stock is ticked
  with no variants. Any variant may be unticked; a product with no ticked variant stays ticked but is left out of downloads and the
  Preview (`printableProductList`). An empty `variantIds` list now means "none" (absent still means "all"), in memory, in saved
  selections and in the remembered page. "Select all shown" has three steps per page: in-stock variants, then the rest, then untick
  (`src/ui/stock.ts`). Select all in stock targets products with any in-stock variant.
* **Selection page / spacing / return:** the selection page has Select All in the header and Reorder beside the "n selected"
  count; the main page has a little space under its button row; the open selection page is remembered, so coming back from a
  product page reopens it (unsaved edits on that page are not kept).
* **Subfolders:** template folders can be nested to any depth (`TemplateFolder.parentId`). A folder's menu has Add subfolder and Move folder (top level or any folder not inside it); deleting a folder moves its subfolders up a level; folder names must be unique only within the same parent; an open folder shows its subfolders, then its templates, each level with its own line on the left; searches list matching folders flat with their path ("Strings / Electric"); Manage lists folders by path. A missing parent or a loop counts as top level.
* **Preview, errors, decimals:** the editor Preview is built only while its popup is open (300 ms after the last edit); download and Preview errors show their reason; equation results drop floating-point noise (15 significant digits) and a division by zero shows a marker (still FALSE inside conditions); `#case=fN` rounds down and `#case=rN` rounds to N decimals.
* **Unrecognized function warning:** the template editor and the global-variable editor list any `{{ #name }}` / `{{ /name }}` tag the engine does not know (a typo such as `#cas`, or `#if` without `=`), since such tags are printed as plain text (`unrecognizedFunctions` in `parse.ts`).
* **Output escaping** is part of `{{ #case=... }}`: `csv` (quotes only when needed), `csv-quoted`, `tsv`, `json`, `html`, `xml`, `url` (syntax guide section 9).
* **`{{ #ifelse=COND }}`** (else-if) is available inside `#if` blocks, any number of times, closed by the one `{{ /if }}` (syntax guide section 7; `tests/engine/ifelse.test.ts`).
* **Single files are wrapped in a zip by default:** browsers (Chrome 152, Safari 26.5, and others reported) ignore a plain single-file data link from the admin
  while zip data links download. Settings > Download Settings has "A download that is one file": wrap it in a .zip (default) or download the file itself.
