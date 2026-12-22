// What the main page remembers across a reload (clicking through to a product page and back unloads the
// extension): the search text, the selected products with their variant picks and notes, free-standing notes,
// the selected templates, which folders are open, and which selection page was open. Pure, so it is unit-tested; written to `shopify.storage`.
import type { SelectionEntry } from '../domain/types';

export interface ViewState {
  v: 1;
  search: string;
  productIds: string[];
  variantIds: Record<string, string[]>;
  notes: Record<string, string>;
  noteObjects: SelectionEntry[];
  order: Record<string, number>;
  templateIds: string[];
  expandedFolderIds: string[];
  // The selection page that was open ('current' or a saved slot id), so coming back from a product page returns to
  // it; null when the main page (or another page) was showing.
  openSelection: string | null;
}

export const VIEW_STATE_KEY = 'view_state';

// Settings > Download Settings: how a download of several templates is packaged. Kept in its own storage key so it
// survives independently of the page state.
export const DOWNLOAD_MODE_KEY = 'download_mode';

// Settings > Download Settings: whether a download that is a single file is wrapped in a zip. Browsers have been
// ignoring a plain single-file download from the admin (a zip works), so wrapping is the default.
export const SINGLE_FILE_ZIP_KEY = 'single_file_zip';

export function parseSingleFileAsZip(raw: unknown): boolean {
  return raw !== false;
}

// Settings > Download Settings: what clicking Download Files does when the download is a single HTML file.
//   download -- download it (as set for single files: plain or wrapped in a zip);
//   open     -- open it in a new tab instead (no download);
//   both     -- open it in a new tab, and offer the download in the confirmation popup.
export type HtmlOpenMode = 'download' | 'open' | 'both';
export const HTML_OPEN_KEY = 'html_open_mode';

export function parseHtmlOpenMode(raw: unknown): HtmlOpenMode {
  return raw === 'open' || raw === 'both' ? raw : 'download';
}

// Whether a file name is an HTML page.
export const isHtmlFileName = (name: string): boolean => /\.html?$/i.test(name);

export function parseDownloadMode(raw: unknown): 'grouped' | 'alternate' {
  return raw === 'alternate' ? 'alternate' : 'grouped';
}

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : [];

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

// Anything unreadable gives null (start fresh); partly damaged data keeps whatever parts are valid.
export function parseViewState(raw: unknown): ViewState | null {
  const data = record(raw);
  if (data.v !== 1) return null;
  const variantIds: Record<string, string[]> = {};
  for (const [id, ids] of Object.entries(record(data.variantIds))) variantIds[id] = strings(ids);
  const notes: Record<string, string> = {};
  for (const [id, text] of Object.entries(record(data.notes))) if (typeof text === 'string') notes[id] = text;
  const order: Record<string, number> = {};
  for (const [id, n] of Object.entries(record(data.order))) if (typeof n === 'number' && Number.isFinite(n)) order[id] = n;
  const noteObjects: SelectionEntry[] = [];
  if (Array.isArray(data.noteObjects)) {
    for (const entry of data.noteObjects) {
      const e = record(entry);
      if (typeof e.id === 'string' && typeof e.note === 'string') noteObjects.push({ id: e.id, note: e.note });
    }
  }
  return {
    v: 1,
    search: typeof data.search === 'string' ? data.search : '',
    productIds: strings(data.productIds),
    variantIds,
    notes,
    noteObjects,
    order,
    templateIds: strings(data.templateIds),
    expandedFolderIds: strings(data.expandedFolderIds),
    openSelection: typeof data.openSelection === 'string' && data.openSelection !== '' ? data.openSelection : null,
  };
}

// Only entries for products that are still selected are kept, so the stored value never grows with old picks.
export function buildViewState(input: Omit<ViewState, 'v'>): ViewState {
  const keep = new Set(input.productIds);
  const pick = <T,>(map: Record<string, T>): Record<string, T> => {
    const out: Record<string, T> = {};
    for (const id of Object.keys(map)) if (keep.has(id)) out[id] = map[id];
    return out;
  };
  return {
    v: 1,
    search: input.search,
    productIds: input.productIds,
    variantIds: pick(input.variantIds),
    notes: pick(input.notes),
    noteObjects: input.noteObjects,
    order: input.order,
    templateIds: input.templateIds,
    expandedFolderIds: input.expandedFolderIds,
    openSelection: input.openSelection,
  };
}
