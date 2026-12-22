// The UI needs Shopify's runtime to run, so these are source-level wiring checks: they pin the structure the
// UI fixes depend on (a regression here means a fix was undone), alongside the pure helpers tested separately.
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

// The UI source in its original order: the state hook, the views, then the component that picks the page.
const UI_FILES = ['app-state.tsx', 'views/shared.tsx', 'views/editor.tsx', 'views/selection.tsx', 'views/main.tsx', 'views/settings.tsx', 'views/globals.tsx', 'Extension.tsx'];
const src = UI_FILES.map((f) => fs.readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'ui', f), 'utf8')).join('\n');
const between = (a: string, b: string): string => {
  const i = src.indexOf(a);
  expect(i, a).toBeGreaterThan(-1);
  return src.slice(i, src.indexOf(b, i));
};

describe('global variable editor has the template editor Insert menus', () => {
  const modal = between('id="global-var-modal"', '</s-modal>');
  it('shows both Insert buttons and both menus inside the modal', () => {
    expect(modal).toContain("renderInsertButtons('global-')");
    expect(modal).toContain("renderInsertMenus('global-', insertIntoGlobalBody, true)");
  });
  it('inserts into the global value draft, not the template body', () => {
    expect(src).toMatch(/const insertIntoGlobalBody = [\s\S]{0,80}setGlobalVarBodyDraft\(\(prev\) => insertIntoText\(prev, token\)\)/);
  });
  it('the template editor uses the very same menus (so they cannot drift apart)', () => {
    expect(src).toContain("{renderInsertButtons('')}");
    expect(src).toContain("{renderInsertMenus('', insertVariable, true)}");
    expect(src.match(/id=\{`\$\{prefix\}insert-variable-menu`\}/g)).toHaveLength(1);
  });
  it('menu ids are unique per editor', () => {
    expect(src).toContain('commandFor={`${prefix}insert-variable-menu`}');
    expect(src).toContain('commandFor={`${prefix}insert-special-menu`}');
  });
  it('a global may use other globals, so the global editor offers the Global variables section too', () => {
    expect(src).toContain('withGlobals && globalVars.length > 0');
    expect(src).toContain("{renderInsertMenus('global-', insertIntoGlobalBody, true)}");
  });
  it('offers the Else if snippet', () => {
    expect(src).toContain('onInsert(IFELSE_BLOCK)');
  });
  it('offers the Case and Strip functions', () => {
    expect(src).toContain('onInsert(CASE_BLOCK)');
    expect(src).toContain('onInsert(STRIP_BLOCK)');
  });
  it('warns about unbalanced double curly braces in a template and in a global', () => {
    expect(src.match(/bracesBalanced\(stripComments\(/g)).toHaveLength(2);
  });
  it('offers the whitespace-control snippets', () => {
    expect(src).toContain('TRIM_BEFORE_SNIPPET');
    expect(src).toContain('TRIM_AFTER_SNIPPET');
  });
});

// Shopify's admin UI components deliver click events only for interactive elements (s-clickable, s-button,
// s-checkbox, ...). Layout containers such as s-box have NO event props, so handlers placed on them never fire --
// which is exactly how an earlier version broke row clicks. Whole-row click + hover is done with the supported
// `s-table-row clickDelegate` pattern (Shopify's own index-table example).
describe('rows are clickable through clickDelegate, not through layout-container events', () => {
  it('no mouse/click handlers on s-box', () => {
    expect(src).not.toMatch(/<s-box[^>]*\bonClick=/);
    expect(src).not.toMatch(/<s-box[^>]*\bonMouse(Enter|Leave)=/);
    expect(src).not.toMatch(/\bhovered(Product|Template)Id\b/);
  });
});

describe('product list', () => {
  const row = between('const renderProductRow', 'const handleTemplateRowClick');
  it('is a table with a Product column and a Qty column (no separate Handle column to overflow)', () => {
    const list = between('{renderProductPager()}', '{displayedProducts.length > 0 ? renderProductPager()');
    expect(list).toContain('<s-table loading={productsLoading}>');
    expect(list).toContain('<s-table-header listSlot="primary">Product</s-table-header>');
    expect(list).not.toContain('>Handle<');
  });
  it('the row delegates its click to the selection checkbox, so anywhere on the row selects it', () => {
    expect(row).toContain('<s-table-row key={p.id} clickDelegate={checkboxId}>');
    expect(row).toContain('id={checkboxId}');
    expect(row).toContain("rowDomId('product-select', p.id)");
  });
  it('the title is still a link to the admin product page', () => {
    expect(row).toContain('<s-link href={url} onClick={(e: any) => e.stopPropagation()}>');
  });
  it('title, handle, note and variants share one flexible column', () => {
    expect(row).toContain('gridTemplateColumns="auto 1fr"');
  });
  it('the pager is shown above and below the list', () => {
    expect(src.match(/renderProductPager\(\)/g)).toHaveLength(2);
  });
});

describe('template list', () => {
  const list = between('const renderTemplateRow', 'const renderMainView');
  it('every row delegates to the clickable holding its name, and that clickable handles the click', () => {
    expect(list).toContain('<s-table-row key={`${scope}-${tpl.id}`} clickDelegate={selectId}>');
    expect(list).toContain('<s-clickable id={selectId} onClick={() => handleTemplateRowClick(tpl)}>');
    expect(list).toContain('rowDomId(`template-select-${scope}`, tpl.id)');
  });
  it('a click selects and a double click opens the editor, via a ref-tracked click record', () => {
    const handler = between('const handleTemplateRowClick', 'const openEditTemplate');
    expect(handler).toContain('registerClick(before, tpl.id, Date.now())');
    expect(handler).toContain('openEditTemplate(tpl)');
  });
  it('a click toggles the template in a multi-selection; a double click undoes that toggle before opening the editor', () => {
    const handler = between('const handleTemplateRowClick', 'const openEditTemplate');
    expect(handler).toContain('prev.includes(tpl.id) ? prev.filter((id: string) => id !== tpl.id) : [...prev, tpl.id]');
    expect(handler).toContain('templateWasSelectedRef.current');
    expect(handler).toContain('if (before !== null && click.next === before) return;');
  });
  it('the actions button and menu live in their own cell (secondary actions)', () => {
    expect(list).toContain('commandFor={menuId}');
  });
});

describe('product search box', () => {
  it('is a multi-line field (a one-line input flattens pasted line breaks) wired to the live, paste-aware handler', () => {
    const box = between('<s-text-area\n                  label="Search products"', '<s-button onClick={runSearch}>');
    expect(box).toContain('onInput={(e: any) => handleSearchInput(e.currentTarget.value)}');
    // No onChange: it fires on blur, so the first click on a product started a search that reloaded the list under
    // the click and swallowed it.
    expect(box).not.toContain('onChange');
  });
  it('typing searches after a pause; a paste converts to OR and searches immediately', () => {
    const handler = between('const handleSearchInput', 'useEffect(');
    expect(handler).toContain('columnToOrQuery(raw)');
    expect(handler).toContain('applySearchNow(text)');
    expect(handler).toContain('setTimeout(');
    expect(handler).toContain('SEARCH_DEBOUNCE_MS');
  });
  it('the search sent to Shopify never carries a dangling OR from a scan', () => {
    const apply = between('const applySearchNow', 'const runSearch');
    expect(apply).toContain('searchQueryForShopify(text)');
  });
  it('a pending search is cancelled on unmount and replaced by a newer one', () => {
    expect(src).toContain('clearTimeout(searchTimerRef.current)');
  });
  it('the Tab snippet is offered in the Insert menu', () => {
    expect(src).toContain('TAB_TOKEN_SNIPPET');
  });
});

describe('refresh and selection variants', () => {
  it('Refresh Page re-reads products from Shopify instead of the cache, including selected products', () => {
    expect(src).toMatch(/await fetchProducts\(null, 'forward', appliedSearch, true\);\s*await refreshSelectedProductData\(\);/);
    expect(src).toContain('loadProductsByIds(ids, true)');
    expect(src).toContain('skipCache ? undefined : loadedProductsRef.current.byId[id]');
  });
  it('the Selection view shows lists every variant of a multi-variant product with a checkbox for the included ones', () => {
    expect(src).toContain('setSelectionDraftVariant(row.product.id, v.id, e.currentTarget.checked)');
  });
});

describe('multi-template download and selection view controls', () => {
  it('downloads several selected templates through planMultiTemplateDownload using the Download Settings mode', () => {
    expect(src).toContain('planMultiTemplateDownload(');
    expect(src).toContain('downloadMode,');
    expect(src).toContain('<s-choice value="grouped"');
    expect(src).toContain('<s-choice value="alternate"');
    expect(src).toContain('Group downloads by Template');
    expect(src).toContain('Alternate Templates Every Selection');
  });
  it('Settings has a Download Settings button opening the modal', () => {
    const settings = between('const renderSettingsView', 'const renderGlobalVarsView');
    expect(settings).toContain('commandFor="download-settings-modal"');
    expect(settings).toContain('Download Settings');
  });
  it('the Selection view has no remove-X buttons, offers Clear Selected, checkboxes everywhere, and a Reorder toggle after Save', () => {
    const view = between('const renderSelectionView', 'const renderMainView');
    expect(view).not.toContain('icon="x"');
    expect(view).not.toContain('Clear Selection');
    expect(view).toContain('Clear Selected');
    expect(view).toContain('onClick={clearCheckedFromSelectionDraft}');
    expect(view).not.toContain('isPublicSelection ? <s-table-header>Use');
    expect(view.indexOf('Save\n        </s-button>')).toBeGreaterThan(-1);
    expect(view).toContain('Reorder\n              </s-button>');
    expect(view).toContain("variant={reorderMode ? 'primary' : undefined}");
    expect(view).toContain('{reorderMode ? (');
    expect(view).toContain('{reorderMode ? <s-table-header>Order</s-table-header> : null}');
  });
  it('the reorder arrows start hidden every time a selection opens', () => {
    expect(src).toMatch(/setReorderMode\(false\);\s*setView\('selection'\);/);
  });
});

describe('product title links', () => {
  it('open the product through an in-admin shopify:// link without a new browser tab, and do not toggle the row', () => {
    // The only new-tab link is the optional "open the HTML page" download (Download Settings), never a product link.
    expect(src.match(/target="_blank"/g)).toHaveLength(1);
    expect(src).toContain('href={download.openHref}\n                target="_blank"');
    expect(src.match(/onClick=\{\(e: any\) => e\.stopPropagation\(\)\}/g)?.length).toBeGreaterThanOrEqual(3);
  });
});

describe('template folders, move and copy', () => {
  const storage = fs.readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'storage', 'parsing.ts'), 'utf8');
  it('Add opens a menu offering a template or a folder; a folder asks for its name in a popup', () => {
    expect(src).toContain('commandFor="template-add-menu"');
    expect(src).toContain('Add template');
    expect(src).toContain('Add folder');
    expect(src).toContain('id="folder-name-modal"');
  });
  it('a folder shows its bold name with a triple-dots menu (rename, delete) and expands its templates on click, indented', () => {
    expect(src).toContain("rowDomId('folder-toggle', folder.id)");
    expect(src).toContain('Rename folder');
    expect(src).toContain('Delete folder');
    expect(src).toContain('rows.push(renderTemplateRow(tpl, depth + 1, item.folder.id));');
    expect(src).toContain('{templateTable.rows}');
    expect(src).toContain('borderWidth="none none none base"');
    expect(src).toContain('renderTemplateRow(tpl, depth + 1, item.folder.id)');
  });
  it('the template menu has Move (a folder checklist; unchecking returns it to the main list) and Copy template', () => {
    expect(src).toContain('commandFor="move-template-modal"');
    expect(src).toContain('setTemplateInFolder(managed.id, folder.id, want)');
    expect(src).toContain('Copy template');
    expect(src).toContain('const title = `${template.title} Copy`;');
    expect(src).toContain('folderIds: [...template.folderIds]');
  });
  it('deleting a folder moves its templates to the main list; editing a template keeps its folder', () => {
    expect(src).toContain('currentList.map((t) => withoutFolder(t, folderId))');
    expect(src).toContain('// Editing a template keeps it in its folder.');
  });
  it('the folder is stored on the template only when set', () => {
    expect(storage).toContain('...(t.folderIds && t.folderIds.length > 0');
    expect(storage).toContain("...(typeof t.onMain === 'boolean' ? { onMain: t.onMain } : {})");
    expect(storage).toContain('...storedFolderIds(entry)');
  });
});

describe('searched variant highlight', () => {
  it('shades the variant whose sku or barcode equals the search', () => {
    expect(src).toContain('variantMatchesSearch(v, searchedValues)');
    expect(src).toContain("'strong' : 'transparent'");
  });
});

describe('folder menu: add/remove selected templates', () => {
  it('has both buttons wired to the selected templates', () => {
    expect(src).toContain('onClick={() => addSelectedToFolder(folder.id)}');
    expect(src).toContain('onClick={() => removeSelectedFromFolder(folder.id)}');
    const add = between('const addSelectedToFolder', 'const removeSelectedFromFolder');
    expect(add).toContain('picked.has(t.id) ? withFolder(t, folderId) : t');
    const remove = between('const removeSelectedFromFolder', '// A new template with');
    expect(remove).toContain('picked.has(t.id) ? withoutFolder(t, folderId) : t');
  });
});

describe('folder pinning and icon', () => {
  it('a folder can be pinned from its menu and shows a large bold arrow beside a bold name', () => {
    expect(src).toContain('onClick={() => toggleFolderPin(folder)}');
    expect(src).toContain("<s-heading>{open ? '▼' : '▶'}</s-heading>");
    expect(src).toContain('<s-heading>{path || folder.name}</s-heading>');
    expect(src).not.toContain('📁');
    expect(src).not.toContain('📂');
  });
});

describe('Manage button, selected summary and remembered page', () => {
  it('the template menu item is Manage, with an icon and no emoji', () => {
    expect(src).toMatch(/icon="folder"\s+commandFor="move-template-modal"[\s\S]{0,200}Manage\s*<\/s-button>/);
  });
  it('the products header shows (variants|templates) selected', () => {
    expect(src).toContain('formatSelectedSummary(currentSelectionVariantCount, noteObjects.length, selectedTemplates.length)');
  });
  it('the main page is restored from, and saved to, extension storage', () => {
    expect(src).toContain('shopify.storage.get(VIEW_STATE_KEY)');
    expect(src).toContain('shopify.storage.set(VIEW_STATE_KEY, state)');
    expect(src).toContain('loadProductsByIds(saved.productIds, true)');
    expect(src).toContain('fetchProducts(null, \'forward\', startQuery)');
    expect(src).toContain('setViewStateLoaded(true)');
  });
});

describe('Clear Search button', () => {
  it('sits between Clear Template Selection and Refresh Page and empties the search', () => {
    const header = between('<s-button onClick={clearTemplateSelection}>', 'Refresh Page');
    expect(header.indexOf('Clear Template Selection')).toBeLessThan(header.indexOf('Clear Search'));
    expect(header.indexOf('Clear Search')).toBeLessThan(header.indexOf('<s-button loading={refreshing}'));
    const fn = between('const clearSearch = (): void => {', 'const handleSearchInput');
    expect(fn).toContain("setProductSearch('')");
    expect(fn).toContain("applySearchNow('')");
  });
});

describe('multi-folder templates and pinned folder menu', () => {
  it('the folder triple dots are black (primary) when the folder is pinned', () => {
    expect(src).toContain("variant={folder.pinned ? 'primary' : undefined}");
  });
  it('every appearance of a template has its own row id, key and menu id', () => {
    expect(src).toContain("rowDomId(`template-select-${scope}`, tpl.id)");
    expect(src).toContain('key={`${scope}-${tpl.id}`}');
    expect(src).toContain('const menuId = `tpl-menu-${rowDomId(scope, tpl.id)}`;');
  });
});

describe('folder fixes: Manage, table rebuild, folder clicks', () => {
  it('Manage lists Main page first and applies the checkbox state the event reports', () => {
    const modal = between('<s-modal id="move-template-modal"', '</s-modal>');
    expect(modal.indexOf('label="Main page"')).toBeLessThan(modal.indexOf('label={folderPath(templateFolders, folder.id)}'));
    expect(modal).toContain('setTemplateMain(managed.id, want)');
    expect(modal).toContain('const want = Boolean(e.currentTarget.checked);');
    expect(modal).toContain('if (!managed || want === inFolder) return;');
  });
  it('the template table is rebuilt whenever its rows change, and searches open every folder', () => {
    expect(src).toContain('<s-table key={templateTable.signature}>');
    expect(src).toContain("const open = searching || expandedFolderIds.includes(item.folder.id);");
  });
  it('a quick double click on a folder opens it once', () => {
    const fn = between('const handleFolderClick', 'const toggleFolderOpen');
    expect(fn).toContain('click.isDouble || (before !== null && click.next === before)');
  });
});

describe('Download Settings persistence', () => {
  it('is read from extension storage on start and written whenever it changes', () => {
    expect(src).toContain('parseDownloadMode(await shopify.storage.get(DOWNLOAD_MODE_KEY))');
    expect(src).toContain('shopify.storage.set(DOWNLOAD_MODE_KEY, mode)');
    expect(src).toContain('chooseDownloadMode(value)');
  });
});

describe('single-file download and page-only bulk select', () => {
  it('a single file is offered through the base64 data link', () => {
    expect(src).toContain('href: singleFileDataUrl(single.content),');
    expect(src).not.toContain('encodeURIComponent(single.content)');
  });
  it('the rows shown are the server page, and Select All / Select All In Stock act on exactly those rows', () => {
    const shown = between('const displayedProducts = useMemo', '[products, allLoadedProducts, appliedSearch]');
    expect(shown).toContain('products.length > 0');
    expect(shown).not.toContain('result.push');
    const bulk = between('const bulkTargets', 'const inStockDisplayedCount');
    expect(bulk).toContain("mode === 'shown' ? displayedProducts : displayedProducts.filter(");
  });
});

describe('single file download wrapped in a zip by default', () => {
  it('builds a zip link for a single file unless the setting says otherwise, and the setting persists', () => {
    expect(src).toContain('href: `data:application/zip;base64,${buildZipBase64([single])}`,');
    expect(src).toContain('name: zipNameForFile(single.name),');
    expect(src).toContain('parseSingleFileAsZip(await shopify.storage.get(SINGLE_FILE_ZIP_KEY))');
    expect(src).toContain('shopify.storage.set(SINGLE_FILE_ZIP_KEY, asZip)');
    expect(src).toContain('Wrap it in a .zip (always downloads)');
  });
});

describe('JSX attributes are intact', () => {
  it('no attribute is glued to the end of a previous quoted value', () => {
    expect(src).not.toMatch(/="[^"\n]*"[A-Za-z]+=/);
  });
  it('the template body label is hidden visually (kept for accessibility)', () => {
    expect(src).toContain('label="Body"\n            labelAccessibilityVisibility="exclusive"');
  });
});

describe('unrecognized function warning', () => {
  it('both editors show it', () => {
    expect(src).toContain('unrecognizedFunctions(editorBody)');
    expect(src).toContain('unrecognizedFunctions(globalVarBodyDraft)');
    expect(src.match(/heading="Unrecognized function"/g)).toHaveLength(2);
  });
});

describe('preview and download errors', () => {
  it('the preview is built only while its popup is open, after a pause', () => {
    expect(src).toContain('if (!previewOpen) return;');
    expect(src).toContain('onHide={() => setPreviewOpen(false)}');
    expect(src).toContain('const delay = previewFreshRef.current ? 0 : PREVIEW_DEBOUNCE_MS;');
    expect(src).not.toContain('const preview = useMemo');
  });
  it('the download and preview banners show the reason', () => {
    expect(src).toContain('setDownloadError(errorText(err));');
    expect(src).toContain("{downloadError ? ` Reason: ${downloadError}` : ' Try a different selection or template.'}");
    expect(src).toContain("{preview.error ? ` Reason: ${preview.error}` : ''}");
  });
});

describe('UI module layout', () => {
  it('Extension.tsx only picks the page; the pages are separate view modules', () => {
    const ext = fs.readFileSync(path.resolve(import.meta.dirname, '..', '..', 'src', 'ui', 'Extension.tsx'), 'utf8');
    expect(ext.split('\n').length).toBeLessThan(60);
    expect(ext).toContain('const s = useAppState();');
    for (const v of ['makeEditorView', 'makeSelectionView', 'makeSettingsView', 'makeGlobalsView', 'makeMainView']) expect(ext).toContain(v);
  });
});

describe('subfolders in the template list', () => {
  it('a folder menu offers Add subfolder and Move folder; Move cannot pick the folder itself or anything below it', () => {
    expect(src).toContain('onClick={() => openAddFolder(folder.id)}');
    expect(src).toContain('onClick={() => setMovingFolderId(folder.id)}');
    expect(src).toContain('<s-modal id="move-folder-modal" heading="Move folder">');
    expect(src).toContain('.filter(({ folder }) => !below.has(folder.id))');
    expect(src).toContain('onClick={() => openAddFolder(null)}');
  });
  it('rows nest: subfolders and templates one level deeper, with a line per level', () => {
    expect(src).toContain('for (const child of item.children) addFolder(child, depth + 1);');
    expect(src).toContain('rows.push(renderFolderRow(item.folder, open, depth, item.path));');
  });
});

describe('in-stock variant picks, selection page swap, spacing, remembered selection page', () => {
  it('ticking a product (by hand or in bulk) starts it with its in-stock variants', () => {
    expect(src).toContain('const pick = initialVariantPick(product);');
    expect(src).toContain('const pick = initialVariantPick(p);');
    expect(src).toContain("mode === 'shown' ? displayedProducts : displayedProducts.filter(productHasStock);");
    expect(src).toContain('const step = nextSelectAllStep(');
  });
  it('every variant may be unticked, and downloads use only products with a ticked variant', () => {
    expect(src).not.toContain('if (next.length === 0) return prev;');
    expect(src).not.toContain('if (ids.size === 0) return p;');
    expect(src).toContain('selectedProductList.filter((p: ProductData) => p.variants.length > 0)');
    const download = between('const canDownload =', 'const downloadBuildFailed');
    expect(download).not.toContain('selectedProductList');
  });
  it('the selection page has Select All in the header and Reorder beside the selected count', () => {
    const view = between('const renderSelectionView', 'return { renderSelectionView }');
    const h = view.indexOf('slot="header-actions"');
    const header = view.slice(h, view.indexOf('</s-stack>', h));
    expect(header).toContain('onClick={toggleSelectAllInSelection}');
    expect(header).not.toContain('Reorder');
    expect(view.indexOf('Reorder\n')).toBeLessThan(view.indexOf('{checkedItemCount} selected'));
  });
  it('a little space sits above the Products / Templates sections', () => {
    expect(src).toContain('<s-box paddingBlockStart="small" />\n      <s-grid gridTemplateColumns="2fr 1fr" gap="base">');
  });
  it('the open selection page is remembered and reopened after a reload', () => {
    expect(src).toContain("openSelection: view === 'selection' && selectionSlot ? selectionSlot : null,");
    expect(src).toContain('openSelectionView(slot);');
  });
});

describe('opening a single HTML download in a new tab', () => {
  it('Download Settings offers the three HTML choices, saved in extension storage', () => {
    expect(src).toContain('Open HTML on Download');
    expect(src).toContain('Open HTML and Download');
    expect(src).toContain('Download HTML Only');
    expect(src).toContain('shopify.storage.set(HTML_OPEN_KEY, mode)');
    expect(src).toContain('setHtmlOpenMode(parseHtmlOpenMode(await shopify.storage.get(HTML_OPEN_KEY)));');
  });
  it('only a single HTML file gets a page address, and the popup offers the download', () => {
    expect(src).toContain("htmlOpenMode !== 'download' && isHtmlFileName(single.name) ? htmlPageUrl(single.content) : undefined;");
    expect(src).toContain('releaseHtmlPageUrl(openUrlRef.current)');
    expect(src).toContain("heading={lastClickOpened ? 'Opened in a new tab' : 'Download started'}");
  });
});
