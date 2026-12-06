// The Global Vars page and its edit popup.
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeGlobalsView(s: AppState, shared: SharedViews) {
  const {
    globalVars,
    globalVarSearch,
    setGlobalVarSearch,
    globalVarError,
    globalVarTitleDraft,
    setGlobalVarTitleDraft,
    globalVarBodyDraft,
    setGlobalVarBodyDraft,
    globalVarTitleError,
    globalVarSaving,
    globalUnknownFunctions,
    insertIntoGlobalBody,
    backFromGlobalVars,
    openGlobalVarModal,
    clearGlobalVarDraft,
    saveGlobalVarEntry,
    deleteGlobalVar,
    moveGlobalVar,
    globalVarsFiltered,
    isNewGlobalVar,
  } = s;
  const { renderInsertButtons, renderInsertMenus } = shared;


  // Global variables (session 23): a list page reached from Settings, modeled closely on the
  // Selection view's own combined table (title/preview/reorder-arrows/remove-x columns) plus a
  // search field, since that's the closest existing precedent for "one ordered list of named
  // things, searchable, reorderable, removable." Clicking a body preview opens the edit popup
  // (title + body draft, Save/Clear/Discard) -- the same three-button shape the "Add Blank Note"
  // popup on the main page already uses.
  const renderGlobalVarsView = () => (
    <s-page heading="Global Vars">
      <s-button slot="header-actions" icon="arrow-left" onClick={backFromGlobalVars}>
        Back
      </s-button>

      {globalVarError ? (
        <s-banner tone="critical" heading="Could not update global variables">
          <s-text>{globalVarError}</s-text>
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
              <s-heading>Global variables</s-heading>
              <s-button
                icon="plus"
                accessibilityLabel="Add global variable"
                commandFor="global-var-modal"
                command="--show"
                onClick={() => openGlobalVarModal(null)}
              >
                Add
              </s-button>
            </s-stack>
            <s-search-field
              label="Search global variables"
              labelAccessibilityVisibility="exclusive"
              placeholder="Search titles and values…"
              value={globalVarSearch}
              onInput={(e: any) => setGlobalVarSearch(e.currentTarget.value)}
            />
          </s-stack>
        </s-box>

        <s-table>
          <s-table-header-row>
            <s-table-header listSlot="primary">Title</s-table-header>
            <s-table-header>Value</s-table-header>
            <s-table-header>Order</s-table-header>
            <s-table-header>Remove</s-table-header>
          </s-table-header-row>
          <s-table-body>
            {globalVarsFiltered.length === 0 ? (
              <s-table-row>
                <s-table-cell>
                  <s-text color="subdued">
                    {globalVars.length === 0
                      ? 'No global variables yet. Use Add to create one.'
                      : 'No global variables found.'}
                  </s-text>
                </s-table-cell>
                <s-table-cell />
                <s-table-cell />
                <s-table-cell />
              </s-table-row>
            ) : (
              globalVarsFiltered.map((g: GlobalVarEntry) => {
                const isFirst = globalVars[0]?.id === g.id;
                const isLast = globalVars[globalVars.length - 1]?.id === g.id;
                return (
                  <s-table-row key={g.id}>
                    <s-table-cell>
                      <s-text type="strong">{g.title}</s-text>
                    </s-table-cell>
                    <s-table-cell>
                      <s-clickable
                        inlineSize="100%"
                        commandFor="global-var-modal"
                        command="--show"
                        onClick={() => openGlobalVarModal(g)}
                      >
                        <s-text color={g.body ? undefined : 'subdued'}>
                          {g.body ? globalVarBodyPreview(g.body) : 'Click to add a value…'}
                        </s-text>
                      </s-clickable>
                    </s-table-cell>
                    <s-table-cell>
                      {/* Reordering uses move controls, same reasoning as the Selection view's own
                          rows: Polaris has no drag-and-drop component and the sandbox exposes no
                          HTML5 drag events. Each move commits immediately (see moveGlobalVar). */}
                      <s-stack direction="inline" gap="small-400" alignItems="center">
                        <s-button
                          icon="chevron-up"
                          variant="tertiary"
                          accessibilityLabel={`Move ${g.title} up`}
                          disabled={globalVarSearch.trim() !== '' || isFirst}
                          onClick={() => moveGlobalVar(g.id, -1)}
                        />
                        <s-button
                          icon="chevron-down"
                          variant="tertiary"
                          accessibilityLabel={`Move ${g.title} down`}
                          disabled={globalVarSearch.trim() !== '' || isLast}
                          onClick={() => moveGlobalVar(g.id, 1)}
                        />
                      </s-stack>
                    </s-table-cell>
                    <s-table-cell>
                      <s-button
                        icon="x"
                        variant="tertiary"
                        accessibilityLabel={`Delete ${g.title}`}
                        onClick={() => deleteGlobalVar(g.id)}
                      />
                    </s-table-cell>
                  </s-table-row>
                );
              })
            )}
          </s-table-body>
        </s-table>
      </s-section>

      <s-modal
        id="global-var-modal"
        heading={isNewGlobalVar ? 'New global variable' : 'Edit global variable'}
      >
        <s-stack gap="small">
          <s-text-field
            label="Title"
            value={globalVarTitleDraft}
            error={globalVarTitleError || undefined}
            onInput={(e: any) => setGlobalVarTitleDraft(e.currentTarget.value)}
          />
          {renderInsertButtons('global-')}
          <s-text-area
            label="Value"
            value={globalVarBodyDraft}
            rows={8}
            placeholder="What {{ $global:TITLE }} should evaluate to. Place {{ insert }} where you want to insert a variable, then choose it from the Insert menus above."
            onInput={(e: any) => setGlobalVarBodyDraft(e.currentTarget.value)}
          />
          {globalUnknownFunctions.length > 0 ? (
            <s-banner tone="warning" heading="Unrecognized function">
              <s-text>
                {`Not a function this app knows: ${globalUnknownFunctions.join(', ')}. It will be printed as plain text. Check the spelling against the Syntax Guide; a function with options needs "=", for example #if=CONDITION.`}
              </s-text>
            </s-banner>
          ) : null}
          {bracesBalanced(stripComments(globalVarBodyDraft)) ? null : (
            <s-banner tone="warning" heading="Unbalanced double curly braces">
              <s-text>
                This value has an opening pair of braces without its closing pair, or an extra closing pair. Used in a
                template it would be replaced by an error message, because it would otherwise break the tag around it.
              </s-text>
            </s-banner>
          )}
          {renderInsertMenus('global-', insertIntoGlobalBody, true)}
          <s-text color="subdued">
            Reference a global variable in any template with {'{{ $global:'}
            {globalVarTitleDraft.trim() || 'TITLE'}
            {' }}'}
          </s-text>
          {/* Lives in the modal BODY, not the secondary-actions footer slot, for the exact same
              reason the note modal's own "Clear note" button does: that slot only accepts button
              components with variant "secondary" or "auto" (per the s-modal reference), so a
              third, lower-emphasis "tertiary" button placed there was an invalid child. */}
          <s-button variant="tertiary" onClick={clearGlobalVarDraft}>
            Clear
          </s-button>
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          loading={globalVarSaving}
          commandFor="global-var-modal"
          command="--hide"
          onClick={saveGlobalVarEntry}
        >
          Save
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          commandFor="global-var-modal"
          command="--hide"
        >
          Discard
        </s-button>
      </s-modal>
    </s-page>
  );

  return { renderGlobalVarsView };
}
