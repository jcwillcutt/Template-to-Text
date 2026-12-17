// Pieces used by several views: the editors' Insert menus, the product rows and pager, and the template list rows.
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeSharedViews(s: AppState) {
  const {
    openAddFolder, setMovingFolderId, primaryDomain, productSearch, productPageInfo, selectedProducts,
    productNotes, selectedVariantIds, globalVars, templateSearch, expandedFolderIds, setMovingTemplateId,
    setPendingDeleteFolderId, selectedTemplateIds, pinningId, INSERT_PLACEHOLDER, handleNextProducts,
    handlePrevProducts, toggleProduct, setProductNote, toggleVariantChecked, rowDomId, handleTemplateRowClick,
    openEditTemplate, handleFolderClick, openRenameFolder, toggleFolderPin, addSelectedToFolder,
    removeSelectedFromFolder, copyTemplate, togglePin, openDeleteModal, templateGroups, metafieldTokens
  } = s;


  // The two Insert menus ("Insert variable", "Insert special") and their trigger buttons. Used by the template
  // editor and by the global-variable editor, so both offer exactly the same snippets. `prefix` keeps the menu ids
  // unique per editor; `onInsert` receives the chosen snippet; `withGlobals` adds the Global variables section.
  const renderInsertButtons = (prefix: string) => (
            <s-stack direction="inline" gap="small" alignItems="center">
              <s-button icon="plus" commandFor={`${prefix}insert-variable-menu`}>
                Insert variable
              </s-button>
              <s-button icon="plus" commandFor={`${prefix}insert-special-menu`}>
                Insert special
              </s-button>
            </s-stack>
  );

  const renderInsertMenus = (prefix: string, onInsert: (token: string) => void, withGlobals: boolean) => (
    <>
            <s-menu id={`${prefix}insert-variable-menu`} accessibilityLabel="Insert variable">
              <s-text color="subdued">
                Selected variable replaces all instances of {INSERT_PLACEHOLDER}
              </s-text>
              <s-section heading="Product fields">
                {PRODUCT_FIELD_TOKENS.map((t) => (
                  <s-button key={t.token} onClick={() => onInsert(t.token)}>
                    {t.label}
                  </s-button>
                ))}
              </s-section>
              <s-section heading="Variant fields">
                {VARIANT_FIELD_TOKENS.map((t) => (
                  <s-button key={t.token} onClick={() => onInsert(t.token)}>
                    {t.label}
                  </s-button>
                ))}
              </s-section>
              {metafieldTokens.length > 0 ? (
                <s-section heading="Metafields">
                  {metafieldTokens.map((t) => (
                    <s-button key={t.token} onClick={() => onInsert(t.token)}>
                      {t.label}
                    </s-button>
                  ))}
                </s-section>
              ) : null}
              {withGlobals && globalVars.length > 0 ? (
                <s-section heading="Global variables">
                  {globalVars.map((g: GlobalVarEntry) => (
                    <s-button key={g.id} onClick={() => onInsert(`{{ $global:${g.title} }}`)}>
                      {g.title}
                    </s-button>
                  ))}
                </s-section>
              ) : null}
            </s-menu>
            <s-menu id={`${prefix}insert-special-menu`} accessibilityLabel="Insert special">
              <s-text color="subdued">
                Selected variable replaces all instances of {INSERT_PLACEHOLDER}
              </s-text>
              <s-section heading="Selection">
                <s-button onClick={() => onInsert(FOREACH_BLOCK)}>For each loop</s-button>
                <s-button onClick={() => onInsert(NOTES_LOOP_BLOCK)}>Notes foreach</s-button>
                <s-button onClick={() => onInsert('{{ selection.length }}')}>
                  Number of products selected
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.first.product.handle }}')}>
                  First product handle
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.last.product.handle }}')}>
                  Last product handle
                </s-button>
                <s-button onClick={() => onInsert('{{ product.length }}')}>
                  Number of variants
                </s-button>
                <s-button onClick={() => onInsert(VARIANT_LOOP_BLOCK)}>
                  Variant foreach
                </s-button>
                <s-button onClick={() => onInsert(TAGS_LOOP_BLOCK)}>Tags foreach</s-button>
                <s-button onClick={() => onInsert(METAFIELDS_LOOP_BLOCK)}>
                  Metafields foreach
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.next.product.title }}')}>
                  Next object's field
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.prev.product.title }}')}>
                  Previous object's field
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.next.type }}')}>
                  Next object's type
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.prev.type }}')}>
                  Previous object's type
                </s-button>
                <s-button onClick={() => onInsert('{{ selection.curr.type }}')}>
                  Current object's type
                </s-button>
              </s-section>
              <s-section heading="Variables">
                <s-button onClick={() => onInsert(ASSIGN_TOKEN)}>Assign variable</s-button>
                <s-button onClick={() => onInsert(ASSIGN_TOKEN_DOLLAR)}>
                  Assign variable ($, collision-safe)
                </s-button>
                {VARIABLE_NAMES.map((name) => (
                  <s-button key={name} onClick={() => onInsert(`{{ ${name} }}`)}>
                    Variable {name}
                  </s-button>
                ))}
              </s-section>
              <s-section heading="Functions">
                <s-button onClick={() => onInsert(WHILE_BLOCK)}>While loop</s-button>
                <s-button onClick={() => onInsert(CHOP_BLOCK)}>Chop block</s-button>
                <s-button onClick={() => onInsert(WRAP_BLOCK)}>Word wrap</s-button>
                <s-button onClick={() => onInsert(REPEAT_BLOCK)}>Repeat</s-button>
                <s-button onClick={() => onInsert(REPLACE_BLOCK)}>Replace</s-button>
                <s-button onClick={() => onInsert(CASE_BLOCK)}>Case</s-button>
                <s-button onClick={() => onInsert(STRIP_BLOCK)}>Strip</s-button>
                <s-button onClick={() => onInsert(INDEX_BLOCK)}>Index</s-button>
                <s-button onClick={() => onInsert(INSERT_BLOCK)}>Insert block</s-button>
                <s-button onClick={() => onInsert(IF_BLOCK)}>If block</s-button>
                <s-button onClick={() => onInsert(IFELSE_BLOCK)}>Else if</s-button>
                <s-button onClick={() => onInsert(COMMENT_BLOCK)}>Comment block</s-button>
                <s-button onClick={() => onInsert(BREAK_TOKEN_BLOCK)}>Break</s-button>
                <s-button onClick={() => onInsert(SKIP_TOKEN_BLOCK)}>Skip</s-button>
              </s-section>
              <s-section heading="Functional tokens">
                <s-button onClick={() => onInsert('{{ =0 }}')}>Math equation</s-button>
                <s-button onClick={() => onInsert(BOOLEAN_TOKEN)}>Boolean equation</s-button>
                <s-button onClick={() => onInsert(LENGTH_TOKEN)}>String length</s-button>
              </s-section>
              <s-section heading="Special tokens">
                <s-button onClick={() => onInsert(NEWLINE_TOKEN_SNIPPET)}>New line</s-button>
                <s-button onClick={() => onInsert(SPACE_TOKEN_SNIPPET)}>Space</s-button>
                <s-button onClick={() => onInsert(TAB_TOKEN_SNIPPET)}>Tab</s-button>
                <s-button onClick={() => onInsert(TRIM_BEFORE_SNIPPET)}>
                  Trim newline before a tag
                </s-button>
                <s-button onClick={() => onInsert(TRIM_AFTER_SNIPPET)}>
                  Trim newline after a tag
                </s-button>
                <s-button onClick={() => onInsert(DATE_TOKEN)}>Date</s-button>
                <s-button onClick={() => onInsert(TIME_TOKEN)}>Time</s-button>
                <s-button onClick={() => onInsert(DATE_TIME_TOKEN)}>Date and time</s-button>
                <s-button onClick={() => onInsert(WEEKDAY_DATE_TOKEN)}>
                  Weekday, month day, year
                </s-button>
                <s-button onClick={() => onInsert('{{ primaryDomain }}')}>
                  Shop primary domain
                </s-button>
              </s-section>
            </s-menu>
    </>
  );

  // Thin grey pagination bar, shown above and below the product list so the merchant can page without scrolling.
  const renderProductPager = () => (
    <s-box background="subdued" paddingBlock="small-300" paddingInline="small-200">
      <s-stack direction="inline" gap="small-200" alignItems="center" justifyContent="end">
        <s-button
          icon="chevron-left"
          accessibilityLabel="Previous page of products"
          disabled={!productPageInfo?.hasPreviousPage}
          onClick={handlePrevProducts}
        />
        <s-button
          icon="chevron-right"
          accessibilityLabel="Next page of products"
          disabled={!productPageInfo?.hasNextPage}
          onClick={handleNextProducts}
        />
      </s-stack>
    </s-box>
  );

  // One product row. The row's `clickDelegate` is the checkbox, so clicking ANYWHERE on the row clicks the
  // checkbox (Shopify's own index-table pattern: the table supplies the hover affordance, and links/inputs inside
  // the row keep their own clicks). Layout is two columns -- the product (checkbox, thumbnail, title link, handle,
  // note, variants) and its quantity -- so nothing can overflow sideways.
  const renderProductRow = (p: ProductData) => {
    // An absent/empty selectedVariantIds entry means "every variant" (see narrowToSelectedVariants).
    const allVariantIds = p.allVariants.map((v: VariantData) => v.id);
    // No entry means every variant is ticked; an empty list means none.
    const checkedVariantIds = selectedVariantIds[p.id] !== undefined ? selectedVariantIds[p.id] : allVariantIds;
    const isSelected = Boolean(selectedProducts[p.id]);
    // SKUs/barcodes typed or scanned into the search: the variant that matches one exactly is shaded.
    const searchedValues = exactSearchValues(productSearch);
    const url = adminProductUrl(p.id, primaryDomain);
    const checkboxId = rowDomId('product-select', p.id);
    return (
      <s-table-row key={p.id} clickDelegate={checkboxId}>
        <s-table-cell>
          <s-grid gridTemplateColumns="auto 1fr" gap="base" alignItems="start">
            <s-checkbox
              id={checkboxId}
              accessibilityLabel={`Select ${p.title}`}
              checked={isSelected}
              onChange={(e: any) => toggleProduct(p, e.currentTarget.checked)}
            />
            <s-stack gap="small-400">
              <s-stack direction="inline" gap="small" alignItems="center">
                {p.imageUrl ? <s-thumbnail size="small" src={p.imageUrl} alt={p.title} /> : null}
                {url ? (
                  <s-link href={url} onClick={(e: any) => e.stopPropagation()}>
                    <s-text type="strong">{p.title}</s-text>
                  </s-link>
                ) : (
                  <s-text type="strong">{p.title}</s-text>
                )}
              </s-stack>
              <s-text color="subdued">{p.handle}</s-text>
              {isSelected ? (
                <s-text-field
                  label={`Note for ${p.title}`}
                  labelAccessibilityVisibility="exclusive"
                  placeholder="Add a note to the selection..."
                  value={productNotes[p.id] || ''}
                  onInput={(e: any) => setProductNote(p.id, e.currentTarget.value)}
                />
              ) : null}
              {isSelected && p.allVariants.length > 1 ? (
                <s-stack gap="small-200">
                  <s-text color="subdued">
                    Variants ({checkedVariantIds.length} of {p.allVariants.length} selected)
                  </s-text>
                  {p.allVariants.map((v: VariantData) => (
                    <s-box
                      key={v.id}
                      padding="small-400"
                      borderRadius="base"
                      background={variantMatchesSearch(v, searchedValues) ? 'strong' : 'transparent'}
                    >
                      <s-checkbox
                        label={`${v.title} · ${formatQty(v.inventoryQuantity)}`}
                        accessibilityLabel={`Include variant ${v.title} of ${p.title}`}
                        checked={checkedVariantIds.includes(v.id)}
                        onChange={() =>
                          toggleVariantChecked(p.id, allVariantIds, v.id, !checkedVariantIds.includes(v.id))
                        }
                      />
                    </s-box>
                  ))}
                </s-stack>
              ) : null}
            </s-stack>
          </s-grid>
        </s-table-cell>
        <s-table-cell>
          <s-text color="subdued">{formatQty(p.totalInventory)}</s-text>
        </s-table-cell>
      </s-table-row>
    );
  };

  // One template row; templates inside an expanded folder are indented.
  // A vertical line down the left of each level of folder nesting, so templates grouped in a folder read as a unit.
  const withFolderLines = (depth: number, content: any) => {
    let wrapped = content;
    for (let level = 0; level < depth; level++) {
      wrapped = (
        <s-box borderWidth="none none none base" borderStyle="solid" borderColor="strong" paddingInlineStart="base">
          {wrapped}
        </s-box>
      );
    }
    return wrapped;
  };

  // One template row. `depth` is how many folders deep it is shown (0 = main list) and `scope` the folder it is listed
  // under (a template in several folders appears once under each, so ids and keys must differ per appearance).
  const renderTemplateRow = (tpl: TemplateData, depth: number, scope: string) => {
    const isSelected = selectedTemplateIds.includes(tpl.id);
    const selectId = rowDomId(`template-select-${scope}`, tpl.id);
    const menuId = `tpl-menu-${rowDomId(scope, tpl.id)}`;
    return (
                    <s-table-row key={`${scope}-${tpl.id}`} clickDelegate={selectId}>
                      <s-table-cell>
                        {withFolderLines(
                          depth,
                          <s-clickable id={selectId} onClick={() => handleTemplateRowClick(tpl)}>
                            <s-stack direction="inline" gap="small" alignItems="center">
                              <s-text type={isSelected ? 'strong' : undefined}>
                                {isSelected ? '✓ ' : ''}
                                {tpl.title || 'Untitled'}
                              </s-text>
                              <s-text color="subdued">.{sanitizeExtension(tpl.extension)}</s-text>
                            </s-stack>
                          </s-clickable>,
                        )}
                      </s-table-cell>
                      <s-table-cell>
                        <s-button
                          icon="menu-horizontal"
                          variant={tpl.pinned ? 'primary' : undefined}
                          loading={pinningId === tpl.id}
                          accessibilityLabel={`Actions for ${tpl.title}${tpl.pinned ? ' (pinned)' : ''}`}
                          commandFor={menuId}
                        />
                        <s-menu id={menuId} accessibilityLabel="Template actions">
                          <s-button icon="edit" onClick={() => openEditTemplate(tpl)}>
                            Edit template
                          </s-button>
                          <s-button icon="duplicate" onClick={() => copyTemplate(tpl)}>
                            Copy template
                          </s-button>
                          <s-button
                            icon="folder"
                            commandFor="move-template-modal"
                            command="--show"
                            onClick={() => setMovingTemplateId(tpl.id)}
                          >
                            Manage
                          </s-button>
                          <s-button
                            icon={tpl.pinned ? 'pin-remove' : 'pin'}
                            onClick={() => togglePin(tpl)}
                          >
                            {tpl.pinned ? 'Unpin template' : 'Pin template'}
                          </s-button>
                          <s-button
                            icon="delete"
                            tone="critical"
                            commandFor="delete-template-modal"
                            onClick={() => openDeleteModal(tpl.id)}
                          >
                            Delete template
                          </s-button>
                        </s-menu>
                      </s-table-cell>
                    </s-table-row>
    );
  };

  // A folder row. `depth` is how deep it is shown (0 = top level; each level adds a line on the left); `path` replaces
  // the name in search results, where folders are listed flat ("Parent / Child").
  const renderFolderRow = (folder: TemplateFolder, open: boolean, depth: number, path?: string) => {
    const toggleId = rowDomId('folder-toggle', folder.id);
    return (
                    <s-table-row key={`folder-${folder.id}`} clickDelegate={toggleId}>
                      <s-table-cell>
                        {withFolderLines(
                          depth,
                          <s-clickable id={toggleId} onClick={() => handleFolderClick(folder.id)}>
                            <s-stack direction="inline" gap="small" alignItems="center">
                              <s-heading>{open ? '▼' : '▶'}</s-heading>
                              <s-heading>{path || folder.name}</s-heading>
                            </s-stack>
                          </s-clickable>,
                        )}
                      </s-table-cell>
                      <s-table-cell>
                        <s-button
                          icon="menu-horizontal"
                          variant={folder.pinned ? 'primary' : undefined}
                          accessibilityLabel={`Actions for folder ${folder.name}${folder.pinned ? ' (pinned)' : ''}`}
                          commandFor={`folder-menu-${folder.id}`}
                        />
                        <s-menu id={`folder-menu-${folder.id}`} accessibilityLabel="Folder actions">
                          <s-button
                            icon={folder.pinned ? 'pin-remove' : 'pin'}
                            onClick={() => toggleFolderPin(folder)}
                          >
                            {folder.pinned ? 'Unpin folder' : 'Pin folder'}
                          </s-button>
                          <s-button
                            disabled={selectedTemplateIds.length === 0}
                            onClick={() => addSelectedToFolder(folder.id)}
                          >
                            Add selected to folder
                          </s-button>
                          <s-button
                            disabled={selectedTemplateIds.length === 0}
                            onClick={() => removeSelectedFromFolder(folder.id)}
                          >
                            Remove selected from folder
                          </s-button>
                          <s-button
                            commandFor="folder-name-modal"
                            command="--show"
                            onClick={() => openAddFolder(folder.id)}
                          >
                            Add subfolder
                          </s-button>
                          <s-button
                            commandFor="move-folder-modal"
                            command="--show"
                            onClick={() => setMovingFolderId(folder.id)}
                          >
                            Move folder
                          </s-button>
                          <s-button
                            commandFor="folder-name-modal"
                            command="--show"
                            onClick={() => openRenameFolder(folder)}
                          >
                            Rename folder
                          </s-button>
                          <s-button
                            tone="critical"
                            commandFor="delete-folder-modal"
                            command="--show"
                            onClick={() => setPendingDeleteFolderId(folder.id)}
                          >
                            Delete folder
                          </s-button>
                        </s-menu>
                      </s-table-cell>
                    </s-table-row>
    );
  };

  // Every row of the template list as ONE flat array (a folder row, then its templates when it is open), so the rows
  // keep their order inside the table body.
  // `signature` names the rows in order: the table is keyed by it, so any change to which rows are shown or in what
  // order rebuilds the table from scratch (rows are never moved around inside a live table, which the admin's table
  // does not always reorder correctly).
  const renderTemplateRows = (): { rows: any[]; signature: string } => {
    const rows: any[] = [];
    const ids: string[] = [];
    const searching = templateSearch.trim() !== '';
    // A folder row, then (when open) its subfolders -- each with its own contents -- and then its templates, one level
    // deeper.
    const addFolder = (item: TemplateListItem, depth: number): void => {
      if (item.kind !== 'folder') return;
      const open = searching || expandedFolderIds.includes(item.folder.id);
      rows.push(renderFolderRow(item.folder, open, depth, item.path));
      ids.push(`folder-${item.folder.id}-${depth}-${open ? 'open' : 'closed'}`);
      if (!open) return;
      for (const child of item.children) addFolder(child, depth + 1);
      for (const tpl of item.list) {
        rows.push(renderTemplateRow(tpl, depth + 1, item.folder.id));
        ids.push(`${item.folder.id}-${tpl.id}`);
      }
    };
    for (const item of templateGroups.items) {
      if (item.kind === 'template') {
        rows.push(renderTemplateRow(item.tpl, 0, 'main'));
        ids.push(`main-${item.tpl.id}`);
        continue;
      }
      addFolder(item, 0);
    }
    return { rows, signature: ids.join('|') };
  };

  return { renderInsertButtons, renderInsertMenus, renderProductPager, renderProductRow, withFolderLines, renderTemplateRow, renderFolderRow, renderTemplateRows };
}

export type SharedViews = ReturnType<typeof makeSharedViews>;
