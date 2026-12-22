import { render } from 'preact';

// ----------------------------------------------------------------------------------------------
// EXTENSION COMPONENT
// The state, data layer and handlers live in useAppState (app-state.tsx); each page is built by a view module in
// src/ui/views/. This component picks the page to show.
// ----------------------------------------------------------------------------------------------
function Extension() {
  const s = useAppState();
  const shared = makeSharedViews(s);
  const { renderEditorView } = makeEditorView(s, shared);
  const { renderSelectionView } = makeSelectionView(s, shared);
  const { renderSettingsView } = makeSettingsView(s, shared);
  const { renderGlobalVarsView } = makeGlobalsView(s, shared);
  const { renderMainView } = makeMainView(s, shared);
  const { view, selectionSlot } = s;


  if (view === 'editor') return renderEditorView();
  if (view === 'selection' && selectionSlot) return renderSelectionView();
  if (view === 'settings') return renderSettingsView();
  if (view === 'globals') return renderGlobalVarsView();
  return renderMainView();
}


export default (): void => render(<Extension />, document.body);

