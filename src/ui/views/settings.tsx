// The Settings page: History, Syntax Guide, Global Vars and Download Settings.
// Moved verbatim out of the former single Extension component; `s` is the app state (see app-state.tsx).
export function makeSettingsView(s: AppState, shared: SharedViews) {
  const {
    htmlOpenMode, chooseHtmlOpenMode,
    primaryDomain, historyLoading, historyError, historySearch, setHistorySearch, downloadMode, singleFileAsZip,
    backToMain, openGlobalVarsPage, chooseDownloadMode, chooseSingleFileAsZip, historyCombinedAll,
    historyRowsFiltered
  } = s;


  // Left 2/3 is History (automatic, read-only -- search is its only control); right 1/3 is Settings,
  // pinned at its top with a "Syntax Guide" link (session 19) that opens the hard-coded
  // SYNTAX_GUIDE_TEXT in a read-only modal, the same pattern the editor's own Preview modal already
  // uses for read-only scrollable text. Below that, Settings itself is still blank -- a future pass
  // fills it in.
  const renderSettingsView = () => (
    <s-page heading="Settings">
      <s-button slot="header-actions" icon="arrow-left" onClick={backToMain}>
        Back
      </s-button>
      <s-grid gridTemplateColumns="2fr 1fr" gap="base">
        <s-section heading="History" padding="none">
          <s-box padding="base">
            <s-stack gap="base">
              {historyError ? (
                <s-banner tone="critical" heading="Could not load history">
                  <s-text>{historyError}</s-text>
                </s-banner>
              ) : null}
              <s-search-field
                label="Search history"
                labelAccessibilityVisibility="exclusive"
                placeholder="Search history…"
                value={historySearch}
                onInput={(e: any) => setHistorySearch(e.currentTarget.value)}
              />
              <s-table loading={historyLoading}>
                <s-table-header-row>
                  <s-table-header listSlot="primary">Item</s-table-header>
                  <s-table-header>Handle</s-table-header>
                  <s-table-header>Qty</s-table-header>
                  <s-table-header>History</s-table-header>
                </s-table-header-row>
                <s-table-body>
                  {historyRowsFiltered.length === 0 && !historyLoading ? (
                    <s-table-row>
                      <s-table-cell>
                        <s-text color="subdued">
                          {historyCombinedAll.length === 0 ? 'No history yet.' : 'No items found.'}
                        </s-text>
                      </s-table-cell>
                      <s-table-cell />
                      <s-table-cell />
                      <s-table-cell />
                    </s-table-row>
                  ) : (
                    historyRowsFiltered.map((row: SelectionRow) => (
                      <s-table-row key={row.id}>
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
                          <s-text>
                            {row.kind === 'product' ? row.product.note : row.note.note}
                          </s-text>
                        </s-table-cell>
                      </s-table-row>
                    ))
                  )}
                </s-table-body>
              </s-table>
            </s-stack>
          </s-box>
        </s-section>
        <s-section heading="Settings" padding="none">
          <s-box padding="base">
            <s-stack gap="base">
              <s-button commandFor="syntax-guide-modal" command="--show">
                Syntax Guide
              </s-button>
              <s-button onClick={openGlobalVarsPage}>Global Vars</s-button>
              <s-button commandFor="download-settings-modal" command="--show">
                Download Settings
              </s-button>
            </s-stack>
          </s-box>
        </s-section>
      </s-grid>

      <s-modal id="download-settings-modal" heading="Download Settings">
        <s-stack gap="base">
          <s-text>How should a download with several templates selected be packaged?</s-text>
          <s-choice-list
            label="Multiple templates"
            labelAccessibilityVisibility="exclusive"
            name="download-mode"
            onChange={(e: any) => {
              const value = (e.currentTarget?.values ?? e.target?.values ?? [])[0];
              if (value === 'grouped' || value === 'alternate') chooseDownloadMode(value);
            }}
          >
            <s-choice value="grouped" selected={downloadMode === 'grouped'}>
              Group downloads by Template
            </s-choice>
            <s-choice value="alternate" selected={downloadMode === 'alternate'}>
              Alternate Templates Every Selection
            </s-choice>
          </s-choice-list>
          <s-choice-list
            label="A download that is one file"
            name="single-file-download"
            onChange={(e: any) => {
              const value = (e.currentTarget?.values ?? e.target?.values ?? [])[0];
              if (value === 'zip' || value === 'file') chooseSingleFileAsZip(value === 'zip');
            }}
          >
            <s-choice value="zip" selected={singleFileAsZip}>
              Wrap it in a .zip (always downloads)
            </s-choice>
            <s-choice value="file" selected={!singleFileAsZip}>
              Download the file itself (some browsers ignore this)
            </s-choice>
          </s-choice-list>
          <s-choice-list
            label="A download that is one HTML file"
            name="html-open-mode"
            onChange={(e: any) => {
              const value = (e.currentTarget?.values ?? e.target?.values ?? [])[0];
              if (value === 'open' || value === 'both' || value === 'download') chooseHtmlOpenMode(value);
            }}
          >
            <s-choice value="open" selected={htmlOpenMode === 'open'}>
              Open HTML on Download
            </s-choice>
            <s-choice value="both" selected={htmlOpenMode === 'both'}>
              Open HTML and Download
            </s-choice>
            <s-choice value="download" selected={htmlOpenMode === 'download'}>
              Download HTML Only
            </s-choice>
          </s-choice-list>
          <s-text color="subdued">
            {htmlOpenMode === 'download'
              ? 'The HTML file is downloaded like any other file.'
              : htmlOpenMode === 'open'
                ? 'Download Files opens the page in a new tab instead of downloading it.'
                : 'Download Files opens the page in a new tab; the popup that follows has a button to download it too.'}
          </s-text>
          <s-text color="subdued">
            {downloadMode === 'grouped'
              ? 'One zip (multiple-templates-DATE) holding each template’s usual files or folder.'
              : 'Files are numbered so each product’s files from every template sit together; templates of different types go in separate folders.'}
          </s-text>
        </s-stack>
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor="download-settings-modal"
          command="--hide"
        >
          Done
        </s-button>
      </s-modal>

      <s-modal id="syntax-guide-modal" heading="Syntax Guide" size="large">
        <s-text-area
          label="Syntax guide"
          labelAccessibilityVisibility="exclusive"
          value={SYNTAX_GUIDE_TEXT}
          rows={24}
          readOnly
        />
        <s-button
          slot="primary-action"
          variant="primary"
          commandFor="syntax-guide-modal"
          command="--hide"
        >
          Close
        </s-button>
      </s-modal>
    </s-page>
  );

  return { renderSettingsView };
}
