// The main page: product search and table, template list and folders, download, and their popups.
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeMainView(s: AppState, shared: SharedViews) {
  const {
    htmlOpenMode, lastClickOpened,
    folderModalParentId, movingFolderId, moveFolderTo, productSearch, appliedSearch, searchNotice, productsLoading,
    productError, noteObjects, noteDraftText, setNoteDraftText, refreshing, selectionsError, templates,
    templatesLoading, templateError, templateSearch, setTemplateSearch, templateSort, setTemplateSort,
    templateFolders, folderModalId, folderNameDraft, setFolderNameDraft, movingTemplateId, pendingDeleteFolderId,
    folderError, setFolderError, pinError, deleteError, deleting, confirmedName, download, downloadProgress,
    downloadError, currentSelectionVariantCount, selectedTemplates, pendingDeleteTemplate, displayedProducts,
    runSearch, clearSearch, handleSearchInput, refreshAll, openNoteModal, appendSearchToNote, saveNoteEntry,
    discardNoteDraft, inStockDisplayedCount, bulkActive, toggleBulkSelect, clearProductSelection,
    clearTemplateSelection, openNewTemplate, openSettings, openAddFolder, folderNameTaken, saveFolderName,
    confirmDeleteFolder, setTemplateInFolder, setTemplateMain, cancelDelete, confirmDelete, templateGroups,
    storageLabel, canDownload, downloadBuildFailed, preparingDownload, onDownloadClick, openSelectionView,
    selectionMenuLabel
  } = s;
  const { renderTemplateRows, renderProductPager, renderProductRow } = shared;


  const renderMainView = () => {
    const templateTable = renderTemplateRows();
    return (
    <s-page heading="Template to File" inlineSize="large">
      <s-stack slot="header-actions" direction="inline" gap="base" justifyContent="space-between">
        {/* Being last in a single left-anchored stack only pushes Settings after the other
            buttons, not all the way to the row's right edge -- the whole stack hugs the left
            (above Products, the grid's wider 2fr column) unless something forces the two ends
            apart. Splitting into two inline groups under one justifyContent="space-between"
            stack pins this group to the left and the Settings group to the right edge, landing
            it above the Templates column (the narrower 1fr column below) regardless of how wide
            either group is. */}
        <s-stack direction="inline" gap="base">
          <s-button onClick={clearProductSelection}>Clear Product Selection</s-button>
          <s-button onClick={clearTemplateSelection}>Clear Template Selection</s-button>
          <s-button onClick={clearSearch} disabled={productSearch === '' && appliedSearch === ''}>
            Clear Search
          </s-button>
          <s-button loading={refreshing} disabled={refreshing} onClick={refreshAll}>
            Refresh Page
          </s-button>
          {canDownload && download ? (
            download.openHref ? (
              // A single HTML page with opening turned on: the click opens it in a new tab; the confirmation popup
              // offers the download.
              <s-link
                href={download.openHref}
                target="_blank"
                commandFor="download-confirm-modal"
                command="--show"
                onClick={onDownloadClick}
              >
                <s-button variant="primary">{htmlOpenMode === 'open' ? 'Open File' : 'Open and Download'}</s-button>
              </s-link>
            ) : (
              <s-link
                href={download.href}
                download={download.name}
                commandFor="download-confirm-modal"
                command="--show"
                onClick={onDownloadClick}
              >
                <s-button variant="primary">Download Files</s-button>
              </s-link>
            )
          ) : (
            <s-button variant="primary" disabled loading={preparingDownload}>
              Download Files
            </s-button>
          )}
        </s-stack>
        <s-button icon="settings" accessibilityLabel="Settings" onClick={openSettings}>
          Settings
        </s-button>
      </s-stack>

      {downloadProgress ? (
        <s-banner tone="info" heading="Preparing your download">
          <s-stack direction="inline" gap="small" alignItems="center">
            <s-spinner accessibilityLabel="Preparing download" />
            <s-text>
              {downloadProgress.packaging
                ? 'Packaging ZIP file…'
                : `Generating file ${downloadProgress.done} of ${downloadProgress.total}…`}
            </s-text>
          </s-stack>
        </s-banner>
      ) : null}

      {downloadBuildFailed ? (
        <s-banner tone="critical" heading="Could not generate files">
          <s-text>
            The file could not be generated from the selected products and template.
            {downloadError ? ` Reason: ${downloadError}` : ' Try a different selection or template.'}
          </s-text>
        </s-banner>
      ) : null}

      {/* A little space between the row of page buttons and the Products / Templates sections. */}
      <s-box paddingBlockStart="small" />
      <s-grid gridTemplateColumns="2fr 1fr" gap="base">
        <s-section padding="none">
          <s-box padding="base">
            <s-stack gap="base">
              <s-stack
                direction="inline"
                gap="base"
                justifyContent="space-between"
                alignItems="center"
              >
                <s-heading>Products</s-heading>
                <s-stack direction="inline" gap="small" alignItems="center">
                  <s-text color="subdued">
                    {formatSelectedSummary(currentSelectionVariantCount, noteObjects.length, selectedTemplates.length)}{' '}
                    selected
                  </s-text>
                  <s-button icon="caret-down" commandFor="selections-menu">
                    Selections
                  </s-button>
                  {/* The Selections menu. An `s-menu` renders each button's label as a single line
                      of plain text, so a slot with a subtitle shows the subtitle as its label. */}
                  <s-menu id="selections-menu" accessibilityLabel="Product selections">
                    <s-section heading="Current">
                      <s-button onClick={() => openSelectionView('current')}>
                        Current Selection{' '}
                        {formatSelectionCount(currentSelectionVariantCount, noteObjects.length)}
                      </s-button>
                    </s-section>
                    <s-section heading="Public">
                      {PUBLIC_SLOTS.map((slot) => (
                        <s-button key={slot} onClick={() => openSelectionView(slot)}>
                          {selectionMenuLabel(slot)}
                        </s-button>
                      ))}
                    </s-section>
                  </s-menu>
                </s-stack>
              </s-stack>
              {/* A multi-line text area (not a single-line field): browsers strip or flatten line breaks when
                  pasting into a one-line input, which would lose the rows of a pasted spreadsheet column. */}
              <s-grid gridTemplateColumns="1fr auto" gap="small" alignItems="end">
                <s-text-area
                  label="Search products"
                  labelAccessibilityVisibility="exclusive"
                  autocomplete="off"
                  rows={productSearch.length > 80 ? 3 : 1}
                  placeholder='Search title, handle, tag, SKU, metafield…  (red OR blue, -sale, "exact phrase")'
                  value={productSearch}
                  onInput={(e: any) => handleSearchInput(e.currentTarget.value)}
                />
                <s-button onClick={runSearch}>Search</s-button>
              </s-grid>
              {searchNotice ? <s-text color="subdued">{searchNotice}</s-text> : null}
              <s-stack
                direction="inline"
                gap="base"
                alignItems="center"
                justifyContent="space-between"
              >
                <s-stack direction="inline" gap="small" alignItems="center">
                  <s-button
                    variant={bulkActive('shown') ? 'primary' : undefined}
                    disabled={displayedProducts.length === 0}
                    onClick={() => toggleBulkSelect('shown')}
                  >
                    Select all shown
                  </s-button>
                  <s-button
                    variant={bulkActive('in-stock') ? 'primary' : undefined}
                    disabled={inStockDisplayedCount === 0}
                    onClick={() => toggleBulkSelect('in-stock')}
                  >
                    Select all in stock
                  </s-button>
                </s-stack>
                <s-stack direction="inline" gap="small" alignItems="center">
                  <s-text color="subdued">{noteObjects.length} notes</s-text>
                  <s-button
                    commandFor="note-modal"
                    command="--show"
                    onClick={() => openNoteModal('')}
                  >
                    Add Blank Note
                  </s-button>
                </s-stack>
              </s-stack>
            </s-stack>
          </s-box>

          {productError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Could not load products">
                <s-text>{productError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {selectionsError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Selections">
                <s-text>{selectionsError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {renderProductPager()}

          <s-table loading={productsLoading}>
            <s-table-header-row>
              <s-table-header listSlot="primary">Product</s-table-header>
              <s-table-header listSlot="inline" format="numeric">
                Qty
              </s-table-header>
            </s-table-header-row>
            <s-table-body>
              {displayedProducts.length === 0 && !productsLoading ? (
                <s-table-row>
                  <s-table-cell>
                    <s-text color="subdued">No products found.</s-text>
                  </s-table-cell>
                  <s-table-cell />
                </s-table-row>
              ) : (
                displayedProducts.map((p) => renderProductRow(p))
              )}
            </s-table-body>
          </s-table>
          {displayedProducts.length > 0 ? renderProductPager() : null}
        </s-section>

        <s-section padding="none">
          <s-box padding="base">
            <s-stack gap="base">
              <s-stack
                direction="inline"
                gap="base"
                justifyContent="space-between"
                alignItems="center"
              >
                <s-stack direction="inline" gap="small-100" alignItems="center">
                  <s-heading>Templates</s-heading>
                  <s-text color="subdued">{storageLabel}</s-text>
                </s-stack>
                <s-stack direction="inline" gap="small" alignItems="center">
                  <s-button icon="plus" accessibilityLabel="Add a template or folder" commandFor="template-add-menu">
                    Add
                  </s-button>
                  <s-menu id="template-add-menu" accessibilityLabel="Add">
                    <s-button onClick={openNewTemplate}>Add template</s-button>
                    <s-button commandFor="folder-name-modal" command="--show" onClick={() => openAddFolder(null)}>
                      Add folder
                    </s-button>
                  </s-menu>
                  <s-button
                    icon="sort"
                    accessibilityLabel="Sort templates"
                    commandFor="template-sort-menu"
                  >
                    Sort
                  </s-button>
                  <s-menu id="template-sort-menu" accessibilityLabel="Sort templates">
                    <s-button
                      icon={templateSort === 'new-old' ? 'check' : undefined}
                      onClick={() => setTemplateSort('new-old')}
                    >
                      New to Old
                    </s-button>
                    <s-button
                      icon={templateSort === 'old-new' ? 'check' : undefined}
                      onClick={() => setTemplateSort('old-new')}
                    >
                      Old to New
                    </s-button>
                    <s-button
                      icon={templateSort === 'a-z' ? 'check' : undefined}
                      onClick={() => setTemplateSort('a-z')}
                    >
                      A-Z
                    </s-button>
                    <s-button
                      icon={templateSort === 'z-a' ? 'check' : undefined}
                      onClick={() => setTemplateSort('z-a')}
                    >
                      Z-A
                    </s-button>
                  </s-menu>
                </s-stack>
              </s-stack>
              <s-search-field
                label="Search templates"
                labelAccessibilityVisibility="exclusive"
                placeholder="Search by title…"
                value={templateSearch}
                onInput={(e: any) => setTemplateSearch(e.currentTarget.value)}
              />
            </s-stack>
          </s-box>

          {templateError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Template error">
                <s-text>{templateError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {folderError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Could not update templates" dismissible onDismiss={() => setFolderError(null)}>
                <s-text>{folderError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {pinError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Could not update pinned template">
                <s-text>{pinError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {/* Session 27 bugfix (see delete-template-modal's own comment): its confirm button now
              closes the modal immediately on click, so a failed delete's error surfaces here, on
              the page behind it, instead of inside the (already-closed) modal. */}
          {deleteError ? (
            <s-box padding="base">
              <s-banner tone="critical" heading="Could not delete template">
                <s-text>{deleteError}</s-text>
              </s-banner>
            </s-box>
          ) : null}

          {templatesLoading ? (
            <s-box padding="base">
              <s-spinner accessibilityLabel="Loading templates" />
            </s-box>
          ) : templateGroups.items.length === 0 ? (
            <s-box padding="base">
              <s-text color="subdued">
                {templates.length === 0
                  ? 'No templates yet. Use Add to create one.'
                  : 'No templates match your search.'}
              </s-text>
            </s-box>
          ) : (
            // Each row's clickDelegate is the clickable holding its name, so a click ANYWHERE on the row selects
            // the template (and two quick clicks open it); the table supplies the hover highlight. Pinned
            // templates are listed first and keep the blue actions button.
            <s-table key={templateTable.signature}>
              <s-table-header-row>
                <s-table-header listSlot="primary">Template</s-table-header>
                <s-table-header listSlot="inline">Actions</s-table-header>
              </s-table-header-row>
              <s-table-body>
                {templateTable.rows}
              </s-table-body>
            </s-table>
          )}
        </s-section>
      </s-grid>

      <s-modal
        id="folder-name-modal"
        heading={folderModalId ? 'Rename folder' : folderModalParentId ? 'New subfolder' : 'New folder'}
      >
        <s-stack gap="small">
          {!folderModalId && folderModalParentId ? (
            <s-text color="subdued">{`Inside "${folderPath(templateFolders, folderModalParentId)}"`}</s-text>
          ) : null}
          <s-text-field
            label="Folder name"
            value={folderNameDraft}
            error={
              folderNameDraft.trim() !== '' && folderNameTaken(folderNameDraft)
                ? 'A folder with that name already exists here'
                : undefined
            }
            onInput={(e: any) => setFolderNameDraft(e.currentTarget.value)}
          />
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          disabled={folderNameDraft.trim() === '' || folderNameTaken(folderNameDraft)}
          commandFor="folder-name-modal"
          command="--hide"
          onClick={saveFolderName}
        >
          {folderModalId ? 'Rename' : 'Create'}
        </s-button>
        <s-button slot="secondary-actions" variant="secondary" commandFor="folder-name-modal" command="--hide">
          Cancel
        </s-button>
      </s-modal>

      <s-modal id="move-template-modal" heading="Manage template">
        <s-stack gap="small">
          <s-text color="subdued">
            {movingTemplateId
              ? `Choose the folders "${templates.find((t) => t.id === movingTemplateId)?.title || ''}" is in. It can be on the main page or in any number of folders.`
              : ''}
          </s-text>
          {(() => {
            const managed = templates.find((t) => t.id === movingTemplateId);
            const onMainPage = managed ? isInMainList(managed, templateFolders) : false;
            return (
              <s-stack gap="small">
                <s-checkbox
                  label="Main page"
                  checked={onMainPage}
                  disabled={!managed || !templateFolders.some((f) => isInFolder(managed, f.id))}
                  onChange={(e: any) => {
                    // The template can also be in folders. It can't be taken off the main page while it is in no folder
                    // (it has to be somewhere): tick a folder first.
                    const want = Boolean(e.currentTarget.checked);
                    if (!managed || want === onMainPage) return;
                    if (!want && !templateFolders.some((f) => isInFolder(managed, f.id))) return;
                    setTemplateMain(managed.id, want);
                  }}
                />
                {templateFolders.length === 0 ? (
                  <s-text color="subdued">No folders yet. Use Add &gt; Add folder to create one.</s-text>
                ) : (
                  foldersInTreeOrder(templateFolders).map(({ folder }) => {
                    const inFolder = managed ? isInFolder(managed, folder.id) : false;
                    return (
                      <s-checkbox
                        key={folder.id}
                        label={folderPath(templateFolders, folder.id)}
                        checked={inFolder}
                        onChange={(e: any) => {
                          // The checkbox reports the state it now has; an echo of the state we already have is ignored.
                          const want = Boolean(e.currentTarget.checked);
                          if (!managed || want === inFolder) return;
                          setTemplateInFolder(managed.id, folder.id, want);
                        }}
                      />
                    );
                  })
                )}
              </s-stack>
            );
          })()}
        </s-stack>
        <s-button slot="primary-action" variant="primary" commandFor="move-template-modal" command="--hide">
          Done
        </s-button>
      </s-modal>

      <s-modal id="move-folder-modal" heading="Move folder">
        <s-stack gap="small">
          <s-text color="subdued">
            {movingFolderId
              ? `Choose where "${folderPath(templateFolders, movingFolderId)}" goes. Everything inside it moves with it.`
              : ''}
          </s-text>
          {(() => {
            if (!movingFolderId) return null;
            const parentNow = folderParents(templateFolders).get(movingFolderId) ?? null;
            const below = folderSubtreeIds(templateFolders, movingFolderId);
            // One choice at a time: ticking a place moves the folder there; unticking the current place does nothing.
            const choose = (parentId: string | null) => (e: any) => {
              if (!Boolean(e.currentTarget.checked) || parentId === parentNow) return;
              moveFolderTo(movingFolderId, parentId);
            };
            return (
              <s-stack gap="small">
                <s-checkbox label="Top level" checked={parentNow === null} onChange={choose(null)} />
                {foldersInTreeOrder(templateFolders)
                  .filter(({ folder }) => !below.has(folder.id))
                  .map(({ folder }) => (
                    <s-checkbox
                      key={folder.id}
                      label={folderPath(templateFolders, folder.id)}
                      checked={parentNow === folder.id}
                      onChange={choose(folder.id)}
                    />
                  ))}
              </s-stack>
            );
          })()}
        </s-stack>
        <s-button slot="primary-action" variant="primary" commandFor="move-folder-modal" command="--hide">
          Done
        </s-button>
      </s-modal>

      <s-modal id="delete-folder-modal" heading="Delete folder?">
        <s-text>
          {`Delete "${templateFolders.find((f) => f.id === pendingDeleteFolderId)?.name || ''}"? Its templates leave the folder (back to the main list if it was their only folder) and its subfolders move up a level; no template is deleted.`}
        </s-text>
        <s-button
          slot="primary-action"
          variant="primary"
          tone="critical"
          commandFor="delete-folder-modal"
          command="--hide"
          onClick={confirmDeleteFolder}
        >
          Delete folder
        </s-button>
        <s-button slot="secondary-actions" variant="secondary" commandFor="delete-folder-modal" command="--hide">
          Cancel
        </s-button>
      </s-modal>

      <s-modal id="note-modal" heading="New note">
        <s-stack gap="small">
          <s-text-area
            label="Note"
            value={noteDraftText}
            rows={6}
            placeholder="Type your note…"
            onInput={(e: any) => setNoteDraftText(e.currentTarget.value)}
          />
          {/* Lives in the modal BODY, not the secondary-actions footer slot: that slot only
              accepts button components with variant "secondary" or "auto" (per the s-modal
              reference), so a third, lower-emphasis "tertiary" button placed there was an
              invalid child -- and, being slotted ahead of Discard, prevented Discard from
              rendering at all. Clearing the draft without closing the modal doesn't need to be
              a footer action anyway. */}
          <s-button variant="tertiary" onClick={discardNoteDraft}>
            Clear note
          </s-button>
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor="note-modal"
          command="--hide"
          onClick={saveNoteEntry}
        >
          Save
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          disabled={productSearch.trim() === ''}
          onClick={appendSearchToNote}
        >
          Add search query
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          commandFor="note-modal"
          command="--hide"
          onClick={discardNoteDraft}
        >
          Discard
        </s-button>
      </s-modal>

      <s-modal id="download-confirm-modal" heading={lastClickOpened ? 'Opened in a new tab' : 'Download started'}>
        {lastClickOpened && download ? (
          <s-stack gap="base">
            <s-text>{`${confirmedName} was opened in a new tab.`}</s-text>
            {htmlOpenMode === 'both' ? (
              <s-link href={download.href} download={download.name}>
                <s-button variant="primary">{`Download ${download.name}`}</s-button>
              </s-link>
            ) : (
              <s-stack gap="small-200">
                <s-text color="subdued">If no tab opened, your browser blocked it; download the file instead:</s-text>
                <s-link href={download.href} download={download.name}>
                  {`Download ${download.name}`}
                </s-link>
              </s-stack>
            )}
          </s-stack>
        ) : (
          <s-text>{confirmedName} has been downloaded to your computer.</s-text>
        )}
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor="download-confirm-modal"
          command="--hide"
        >
          Close
        </s-button>
      </s-modal>

      {/* Session 27 bugfix: this modal's confirm button now closes it immediately on click (see
          its own comment in renderEditorView's copy of this same modal for the full story) --
          a failed delete's error now surfaces via the page-level deleteError banner above
          (Templates section) instead of an in-modal banner that would close along with everything
          else here. */}
      <s-modal id="delete-template-modal" heading="Delete template?">
        <s-text>
          "{pendingDeleteTemplate?.title || 'Untitled'}" will be permanently removed and cannot be
          recovered.
        </s-text>
        <s-button
          slot="primary-action"
          variant="primary"
          tone="critical"
          loading={deleting}
          commandFor="delete-template-modal"
          command="--hide"
          onClick={confirmDelete}
        >
          Delete template
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          commandFor="delete-template-modal"
          command="--hide"
          onClick={cancelDelete}
        >
          Cancel
        </s-button>
      </s-modal>
    </s-page>
    );
  };

  return { renderMainView };
}
