// A selection page (Current Selection or a saved selection).
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeSelectionView(s: AppState, shared: SharedViews) {
  const {
    primaryDomain,
    noteObjects,
    selectionNoteDraft,
    checkedSelectionProducts,
    checkedSelectionNotes,
    subtitleDraft,
    setSubtitleDraft,
    selectionSlot,
    selectionDraft,
    selectionSearch,
    setSelectionSearch,
    selectionLoading,
    selectionError,
    selectionSaving,
    selectionMissing,
    reorderMode,
    setReorderMode,
    selectedProductList,
    refreshSelectionView,
    setSelectionDraftNoteContent,
    isPublicSelection,
    checkedItemCount,
    allSelectionItemsChecked,
    setSelectionProductChecked,
    setSelectionNoteChecked,
    toggleSelectAllInSelection,
    hasSelectionUnsavedChanges,
    setSelectionDraftNote,
    addMainSelectionToDraft,
    clearCheckedFromSelectionDraft,
    moveSelectionRow,
    loadSelectionIntoCurrent,
    saveSelectionDraft,
    backFromSelection,
    saveSelectionDraftAndLeave,
    selectionCombinedAll,
    selectionRowsFiltered,
    setSelectionDraftVariant,
  } = s;


  const renderSelectionView = () => (
    <s-page heading={selectionSlotLabel(selectionSlot!)} inlineSize="large">
      <s-stack slot="header-actions" direction="inline" gap="base">
        {hasSelectionUnsavedChanges() ? (
          <s-button icon="arrow-left" commandFor="selection-leave-modal">
            Back
          </s-button>
        ) : (
          <s-button icon="arrow-left" onClick={backFromSelection}>
            Back
          </s-button>
        )}
        <s-button
          icon="refresh"
          loading={selectionLoading}
          disabled={selectionLoading}
          onClick={refreshSelectionView}
        >
          Refresh
        </s-button>
        <s-button onClick={clearCheckedFromSelectionDraft} disabled={checkedItemCount === 0}>
          Clear Selected
        </s-button>
        <s-button
          onClick={loadSelectionIntoCurrent}
          disabled={
            isPublicSelection
              ? checkedItemCount === 0
              : selectionDraft.length === 0 && selectionNoteDraft.length === 0
          }
        >
          Load Selected
        </s-button>
        <s-button
          variant="primary"
          disabled={selectedProductList.length === 0 && noteObjects.length === 0}
          onClick={addMainSelectionToDraft}
        >
          Add to Selection
        </s-button>
        <s-button loading={selectionSaving} onClick={saveSelectionDraft}>
          Save
        </s-button>
        <s-button
          variant={reorderMode ? 'primary' : undefined}
          accessibilityLabel={reorderMode ? 'Hide reorder arrows' : 'Show reorder arrows'}
          onClick={() => setReorderMode((on: boolean) => !on)}
        >
          Reorder
        </s-button>
      </s-stack>

      {selectionError ? (
        <s-banner tone="critical" heading="Selection error">
          <s-text>{selectionError}</s-text>
        </s-banner>
      ) : null}

      {selectionMissing ? (
        <s-banner tone="info" heading="Some products were skipped">
          <s-text>Some products in this selection no longer exist and were skipped.</s-text>
        </s-banner>
      ) : null}

      <s-section padding="none">
        <s-box padding="base">
          <s-stack gap="base">
            <s-stack
              direction="inline"
              gap="base"
              justifyContent="space-between"
              alignItems="center"
            >
              <s-heading>Items in this selection</s-heading>
              <s-text color="subdued">
                {selectionDraft.length} products · {selectionNoteDraft.length} notes
              </s-text>
            </s-stack>
            {selectionSlot !== 'current' ? (
              <s-text-field
                label="Subtitle"
                value={subtitleDraft}
                maxLength={SUBTITLE_MAX_LENGTH}
                details="Up to 16 characters. Shown under this selection in the Selections menu."
                onInput={(e: any) => setSubtitleDraft(e.currentTarget.value)}
              />
            ) : null}
            <s-search-field
              label="Search this selection"
              labelAccessibilityVisibility="exclusive"
              placeholder="Search products in this selection…"
              value={selectionSearch}
              onInput={(e: any) => setSelectionSearch(e.currentTarget.value)}
            />
            <s-stack direction="inline" gap="small" alignItems="center">
              <s-button
                onClick={toggleSelectAllInSelection}
                disabled={selectionDraft.length + selectionNoteDraft.length === 0}
              >
                {allSelectionItemsChecked ? 'Deselect All' : 'Select All'}
              </s-button>
              <s-text color="subdued">{checkedItemCount} selected</s-text>
            </s-stack>
          </s-stack>
        </s-box>

        {/* ONE combined table interleaving products and notes, ordered by when each was added to
              the selection (session 8, per explicit direction) -- replaces the old two separate
              "Products"/"Notes" tables, which always showed every product before every note
              regardless of actual add order. */}
        <s-table loading={selectionLoading}>
          <s-table-header-row>
            <s-table-header>Use</s-table-header>
            <s-table-header listSlot="primary">Item</s-table-header>
            <s-table-header>Handle</s-table-header>
            <s-table-header>Qty</s-table-header>
            <s-table-header>Note</s-table-header>
            {reorderMode ? <s-table-header>Order</s-table-header> : null}
          </s-table-header-row>
          <s-table-body>
            {selectionRowsFiltered.length === 0 && !selectionLoading ? (
              <s-table-row>
                <s-table-cell>
                  <s-text color="subdued">
                    {selectionDraft.length === 0 && selectionNoteDraft.length === 0
                      ? 'No products or notes in this selection.'
                      : 'No items found.'}
                  </s-text>
                </s-table-cell>
                <s-table-cell />
                <s-table-cell />
                <s-table-cell />
                <s-table-cell />
                {reorderMode ? <s-table-cell /> : null}
              </s-table-row>
            ) : (
              selectionRowsFiltered.map((row: SelectionRow) => {
                const isFirst = selectionCombinedAll[0]?.id === row.id;
                const isLast = selectionCombinedAll[selectionCombinedAll.length - 1]?.id === row.id;
                const label = row.kind === 'product' ? row.product.title : 'Note';
                return (
                  <s-table-row key={row.id}>
                    {(
                      <s-table-cell>
                        <s-checkbox
                          accessibilityLabel={`Select ${label}`}
                          checked={Boolean(
                            row.kind === 'product'
                              ? checkedSelectionProducts[row.id]
                              : checkedSelectionNotes[row.id],
                          )}
                          onChange={(e: any) =>
                            row.kind === 'product'
                              ? setSelectionProductChecked(row.id, e.currentTarget.checked)
                              : setSelectionNoteChecked(row.id, e.currentTarget.checked)
                          }
                        />
                      </s-table-cell>
                    )}
                    <s-table-cell>
                      {row.kind === 'product' ? (
                        <s-stack direction="inline" gap="small" alignItems="center">
                          {row.product.imageUrl ? (
                            <s-thumbnail
                              size="small"
                              src={row.product.imageUrl}
                              alt={row.product.title}
                            />
                          ) : null}
                          <s-stack gap="small-400">
                            {adminProductUrl(row.product.id, primaryDomain) ? (
                              <s-link
                                href={adminProductUrl(row.product.id, primaryDomain)!}
                                onClick={(e: any) => e.stopPropagation()}
                              >
                                <s-text type="strong">{row.product.title}</s-text>
                              </s-link>
                            ) : (
                              <s-text type="strong">{row.product.title}</s-text>
                            )}
                            {row.product.allVariants.length > 1 ? (
                              <s-stack gap="small-200">
                                <s-text color="subdued">
                                  Variants ({row.product.variants.length} of {row.product.allVariants.length} selected)
                                </s-text>
                                {row.product.allVariants.map((v: VariantData) => (
                                  <s-checkbox
                                    key={v.id}
                                    label={`${v.title} · ${formatQty(v.inventoryQuantity)}`}
                                    accessibilityLabel={`Include variant ${v.title} of ${row.product.title}`}
                                    checked={row.product.variants.some((x: VariantData) => x.id === v.id)}
                                    onChange={(e: any) =>
                                      setSelectionDraftVariant(row.product.id, v.id, e.currentTarget.checked)
                                    }
                                  />
                                ))}
                              </s-stack>
                            ) : null}
                          </s-stack>
                        </s-stack>
                      ) : (
                        <s-text type="strong">📝 Note</s-text>
                      )}
                    </s-table-cell>
                    <s-table-cell>
                      <s-text color="subdued">
                        {row.kind === 'product' ? row.product.handle : '—'}
                      </s-text>
                    </s-table-cell>
                    <s-table-cell>
                      <s-text color="subdued">
                        {row.kind === 'product' ? formatQty(row.product.totalInventory) : '—'}
                      </s-text>
                    </s-table-cell>
                    <s-table-cell>
                      <s-text-field
                        label={
                          row.kind === 'product' ? `Note for ${row.product.title}` : 'Note text'
                        }
                        labelAccessibilityVisibility="exclusive"
                        placeholder={row.kind === 'product' ? 'Add a note…' : undefined}
                        value={row.kind === 'product' ? row.product.note || '' : row.note.note}
                        onInput={(e: any) =>
                          row.kind === 'product'
                            ? setSelectionDraftNote(row.id, e.currentTarget.value)
                            : setSelectionDraftNoteContent(row.id, e.currentTarget.value)
                        }
                      />
                    </s-table-cell>
                    {reorderMode ? (
                    <s-table-cell>
                      {/* Reordering uses move controls because Polaris has no drag-and-drop
                            component and the sandbox exposes no HTML5 drag events. Moves are
                            disabled while a search filters the list, so positions always reflect
                            true combined order. */}
                      <s-stack direction="inline" gap="small-400" alignItems="center">
                        <s-button
                          icon="chevron-up"
                          variant="tertiary"
                          accessibilityLabel={`Move ${label} up`}
                          disabled={selectionSearch.trim() !== '' || isFirst}
                          onClick={() => moveSelectionRow(row.id, -1)}
                        />
                        <s-button
                          icon="chevron-down"
                          variant="tertiary"
                          accessibilityLabel={`Move ${label} down`}
                          disabled={selectionSearch.trim() !== '' || isLast}
                          onClick={() => moveSelectionRow(row.id, 1)}
                        />
                      </s-stack>
                    </s-table-cell>
                    ) : null}
                  </s-table-row>
                );
              })
            )}
          </s-table-body>
        </s-table>
      </s-section>

      {/* See the leave-confirm-modal comment (editor view) for why all three actions share the
            "secondary-actions" slot instead of splitting the red button into "primary-action". */}
      <s-modal id="selection-leave-modal" heading="Unsaved changes">
        <s-text>You have unsaved changes. Leave without saving?</s-text>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          tone="critical"
          commandFor="selection-leave-modal"
          command="--hide"
          onClick={backFromSelection}
        >
          Leave without saving
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="auto"
          loading={selectionSaving}
          commandFor="selection-leave-modal"
          command="--hide"
          onClick={saveSelectionDraftAndLeave}
        >
          Save Changes
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          commandFor="selection-leave-modal"
          command="--hide"
        >
          Stay
        </s-button>
      </s-modal>
    </s-page>
  );

  return { renderSelectionView };
}
