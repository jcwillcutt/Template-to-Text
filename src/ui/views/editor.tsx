// The template editor page (with Preview, unsaved-changes and delete popups).
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeEditorView(s: AppState, shared: SharedViews) {
  const {
    deleteError,
    deleting,
    editingTemplate,
    editorTitle,
    setEditorTitle,
    editorBody,
    setEditorBody,
    editorExtension,
    setEditorExtension,
    editorFileBreak,
    setEditorFileBreak,
    editorMergeCondition,
    setEditorMergeCondition,
    editorTitleError,
    editorFileBreakError,
    setEditorFileBreakError,
    editorError,
    saving,
    pendingDeleteTemplate,
    editorUnknownFunctions,
    insertVariable,
    backToMain,
    hasUnsavedChanges,
    confirmLeave,
    saveTemplate,
    openDeleteModal,
    cancelDelete,
    confirmDelete,
    setPreviewOpen,
    preview,
    previewPage,
    canPreview,
    openPreview,
    showPreviousPreviewFile,
    showNextPreviewFile,
  } = s;
  const { renderInsertButtons, renderInsertMenus } = shared;


  // --------------------------------------------------------------------------------------------
  // View rendering
  // One closure per top-level view, dispatched by `view` in the final return below. Each closure
  // is a straight extraction of the JSX that used to live inline in an
  // `if (view === X) { return (...); }` block; it still closes over every piece of state and every
  // handler declared above, so nothing about how they resolve values changed.
  // --------------------------------------------------------------------------------------------
  const renderEditorView = () => (
    <s-page heading={editingTemplate ? 'Edit template' : 'New template'}>
      <s-stack slot="header-actions" direction="inline" gap="base" justifyContent="space-between">
        <s-stack direction="inline" gap="base">
          {hasUnsavedChanges() ? (
            <s-button icon="arrow-left" commandFor="leave-confirm-modal">
              Back
            </s-button>
          ) : (
            <s-button icon="arrow-left" onClick={backToMain}>
              Back
            </s-button>
          )}
        </s-stack>
        {/* Session 24, per explicit direction: a delete button inside the editor itself, top
              right (same row as Back), red, reusing the exact same delete-template-modal the
              template list's own "Delete template" menu action already opens -- confirmDelete
              below returns to the main view afterward when the deleted template is the one open
              here. Only shown for an already-saved template -- a brand-new, unsaved one has
              nothing to delete yet. */}
        {editingTemplate ? (
          <s-button
            icon="delete"
            tone="critical"
            commandFor="delete-template-modal"
            onClick={() => openDeleteModal(editingTemplate.id)}
          >
            Delete template
          </s-button>
        ) : null}
      </s-stack>

      {editorError ? (
        <s-banner tone="critical" heading="Could not save template">
          <s-text>{editorError}</s-text>
        </s-banner>
      ) : null}

      {/* Session 27 bugfix (see delete-template-modal below): the modal's own confirm button now
            closes it immediately on click, so a failed delete's error can no longer be shown INSIDE
            the (already-closed) modal -- it surfaces here instead, on the page behind it, the same
            way editorError already does. */}
      {deleteError ? (
        <s-banner tone="critical" heading="Could not delete template">
          <s-text>{deleteError}</s-text>
        </s-banner>
      ) : null}

      <s-section>
        <s-stack gap="base">
          <s-text-field
            label="Title"
            value={editorTitle}
            error={editorTitleError || undefined}
            onInput={(e: any) => setEditorTitle(e.currentTarget.value)}
          />

          <s-stack direction="inline" gap="base" justifyContent="space-between" alignItems="center">
            <s-stack direction="inline" gap="small" alignItems="center">
              <s-text type="strong">Body</s-text>
              <s-text color="subdued">File break:</s-text>
              <s-button
                commandFor="file-break-menu"
                tone={editorFileBreak === null ? 'critical' : undefined}
              >
                {editorFileBreak ? FILE_BREAK_LABELS[editorFileBreak] : 'Not set — choose one'}
              </s-button>
              <s-menu id="file-break-menu" accessibilityLabel="File break">
                {FILE_BREAK_VALUES.map((value: FileBreak) => (
                  <s-button
                    key={value}
                    icon={editorFileBreak === value ? 'check' : undefined}
                    onClick={() => {
                      setEditorFileBreak(value);
                      setEditorFileBreakError(null);
                    }}
                  >
                    {FILE_BREAK_LABELS[value]}
                  </s-button>
                ))}
              </s-menu>
              {editorFileBreakError ? (
                <s-text tone="critical">{editorFileBreakError}</s-text>
              ) : null}
            </s-stack>
            {renderInsertButtons('')}
            {renderInsertMenus('', insertVariable, true)}
          </s-stack>

          <s-text-area
            label="Body"
            labelAccessibilityVisibility="exclusive"
            value={editorBody}
            rows={16}
            maxLength={1000000}
            placeholder="Write your template. Place {{ insert }} where you want to insert a variable, then select it from the menu above."
            autocomplete="off"
            onInput={(e: any) => setEditorBody(e.currentTarget.value)}
          />
          {editorUnknownFunctions.length > 0 ? (
            <s-banner tone="warning" heading="Unrecognized function">
              <s-text>
                {`Not a function this app knows: ${editorUnknownFunctions.join(', ')}. It will be printed as plain text. Check the spelling against the Syntax Guide; a function with options needs "=", for example #if=CONDITION.`}
              </s-text>
            </s-banner>
          ) : null}
          {bracesBalanced(stripComments(editorBody)) ? null : (
            <s-banner tone="warning" heading="Unbalanced double curly braces">
              <s-text>
                A tag in this template is missing its closing braces, or has an extra pair. Text next to it will not
                render as intended. Check each opening pair of braces has its closing pair.
              </s-text>
            </s-banner>
          )}

          <s-text-field
            label="Merge IF:"
            value={editorMergeCondition}
            details="Can be used to modify the file break behavior.  If evaluates to TRUE, the next file's text will be appended to the current file's text. If Empty or FALSE, the files do not merge. Can use variables, functions, and other objects in the selection using commands."
            onInput={(e: any) => setEditorMergeCondition(e.currentTarget.value)}
          />

          <s-text-field
            label="Extension"
            value={editorExtension}
            details="File extension for generated files, e.g. txt, csv, json, html."
            onInput={(e: any) => setEditorExtension(e.currentTarget.value)}
          />
        </s-stack>
      </s-section>

      <s-stack direction="inline" gap="base" justifyContent="space-between">
        <s-button variant="primary" loading={saving} onClick={saveTemplate}>
          Save
        </s-button>
        <s-button
          disabled={!canPreview}
          commandFor="preview-modal"
          command="--show"
          onClick={openPreview}
        >
          Preview
        </s-button>
      </s-stack>

      <s-modal id="preview-modal" heading="Preview" size="large" onHide={() => setPreviewOpen(false)}>
        <s-stack gap="base">
          {preview.failed ? (
            <s-banner tone="critical" heading="Could not build preview">
              <s-text>
                The preview could not be generated from this template and the selected products.
                {preview.error ? ` Reason: ${preview.error}` : ''}
              </s-text>
            </s-banner>
          ) : preview.files.length === 0 ? (
            <s-text color="subdued">Select at least one product to preview this template.</s-text>
          ) : (
            <s-stack gap="base">
              {preview.files.length > 1 ? (
                <s-stack
                  direction="inline"
                  gap="small"
                  alignItems="center"
                  justifyContent="space-between"
                >
                  <s-button
                    icon="chevron-left"
                    accessibilityLabel="Previous file"
                    disabled={previewPage === 0}
                    onClick={showPreviousPreviewFile}
                  />
                  <s-text color="subdued">
                    File {previewPage + 1} of {preview.files.length}:{' '}
                    {preview.files[previewPage].name}
                  </s-text>
                  <s-button
                    icon="chevron-right"
                    accessibilityLabel="Next file"
                    disabled={previewPage === preview.files.length - 1}
                    onClick={showNextPreviewFile}
                  />
                </s-stack>
              ) : (
                <s-text color="subdued">{preview.files[previewPage].name}</s-text>
              )}
              <s-text-area
                label="Preview content"
                labelAccessibilityVisibility="exclusive"
                value={preview.files[previewPage].content}
                rows={18}
                readOnly
              />
            </s-stack>
          )}
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor="preview-modal"
          command="--hide"
        >
          Close
        </s-button>
      </s-modal>

      {/* All three actions live in the "secondary-actions" slot, in this exact order, rather
            than splitting the red button off into "primary-action": that slot only accepts
            variant "secondary"/"auto" (see the note-modal below), so a "primary" button
            couldn't sit alongside them there, and s-modal doesn't document primary-action's
            position relative to secondary-actions closely enough to guarantee "red, green,
            gray" left-to-right if the two slots were mixed. Named-slot children render in the
            order they're declared, so keeping all three together is what actually guarantees
            the requested order. There is no green tone available on s-button (only
            critical/auto/neutral) -- "Save Changes" uses variant="auto" as the closest
            supported emphasis short of red/gray. */}
      <s-modal id="leave-confirm-modal" heading="Unsaved changes">
        <s-text>You have unsaved changes. Leave without saving?</s-text>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          tone="critical"
          commandFor="leave-confirm-modal"
          command="--hide"
          onClick={confirmLeave}
        >
          Leave without saving
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="auto"
          commandFor="leave-confirm-modal"
          command="--hide"
          onClick={saveTemplate}
        >
          Save Changes
        </s-button>
        <s-button
          slot="secondary-actions"
          variant="secondary"
          commandFor="leave-confirm-modal"
          command="--hide"
        >
          Stay
        </s-button>
      </s-modal>

      {/* Session 26 bugfix: the editor's own delete-template button (see its header-actions
            comment above) pointed `commandFor` at "delete-template-modal", but that modal only
            existed in renderMainView's returned tree -- each top-level view renders its OWN
            separate `<s-page>`, so a modal declared in one view's JSX simply does not exist in
            another view's DOM at all. `commandFor` had nothing to show, so clicking Delete
            template here silently did nothing. Fix: this exact copy of the same modal (same id,
            same handlers -- confirmDelete/cancelDelete/pendingDeleteTemplate are shared
            component state, not view-local) also lives here, mirroring the pattern
            leave-confirm-modal above and selection-leave-modal (renderSelectionView) already
            use. Only one view is ever mounted at a time, so having the same id declared in two
            views' JSX never creates two real DOM nodes at once.
            Session 27 bugfix: the confirm button below used to have no `commandFor`/`command`
            of its own (deliberately, it looks like -- so a failed delete's error banner, then
            rendered INSIDE this modal, would stay visible instead of disappearing with it). But
            `s-modal` open/closed state is NOT tied to any Preact prop this file controls --
            `pendingDeleteId` going back to null on success does not itself close an
            already-open modal, only an explicit `--hide` command does. Reported directly: after
            a successful delete, the popup stayed open, now asking to delete "Untitled" (
            `pendingDeleteTemplate` correctly went null once the template left `templates`, but
            the modal itself never got told to close). Fix: `command="--hide"` added to the
            confirm button below, matching every other confirm-and-act button in this file (the
            note modal's Save, both leave-confirm modals' Save Changes, the global-var modal's
            Save) -- all of which close immediately on click, success or failure, and rely on a
            PAGE-level banner (not one inside the now-closed modal) to surface a failure. The
            in-modal error banner that used to live here is gone for the same reason; see the
            new page-level `deleteError` banner above (editor) / in the Templates section below
            (main view). */}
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

  return { renderEditorView };
}
