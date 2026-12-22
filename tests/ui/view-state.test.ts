import { describe, it, expect } from 'vitest';
import { buildViewState, parseViewState, parseDownloadMode, parseSingleFileAsZip, parseHtmlOpenMode, isHtmlFileName } from '../../src/ui/view-state';
import { formatSelectedSummary } from '../../src/format/helpers';

describe('view state', () => {
  const state = buildViewState({
    search: 'help OR sku:ABC',
    productIds: ['p1', 'p2'],
    variantIds: { p1: ['v1'], gone: ['x'] },
    notes: { p2: 'note', gone: 'stale' },
    noteObjects: [{ id: 'n1', note: 'free' }],
    order: { p1: 1, p2: 2 },
    templateIds: ['t1', 't2'],
    expandedFolderIds: ['f1'],
    openSelection: 'public_2',
  });
  it('round-trips through JSON', () => {
    expect(parseViewState(JSON.parse(JSON.stringify(state)))).toEqual(state);
  });
  it('drops variant picks and notes of products no longer selected', () => {
    expect(state.variantIds).toEqual({ p1: ['v1'] });
    expect(state.notes).toEqual({ p2: 'note' });
  });
  it('treats anything unreadable as no saved state, and keeps the valid parts of damaged data', () => {
    expect(parseViewState(undefined)).toBeNull();
    expect(parseViewState('nope')).toBeNull();
    expect(parseViewState({ v: 2 })).toBeNull();
    const partly = parseViewState({ v: 1, search: 5, productIds: ['a', 7], templateIds: 'x', order: { a: 'z', b: 2 } });
    expect(partly).toMatchObject({ search: '', productIds: ['a'], templateIds: [], order: { b: 2 }, openSelection: null });
  });
});

describe('formatSelectedSummary', () => {
  it('shows variants|templates, with notes after the variants when there are any', () => {
    expect(formatSelectedSummary(3, 0, 2)).toBe('(3|2)');
    expect(formatSelectedSummary(0, 0, 0)).toBe('(0|0)');
    expect(formatSelectedSummary(3, 2, 1)).toBe('(3/2|1)');
  });
});

describe('download mode setting', () => {
  it('reads a saved choice and falls back to grouping by template', () => {
    expect(parseDownloadMode('alternate')).toBe('alternate');
    expect(parseDownloadMode('grouped')).toBe('grouped');
    expect(parseDownloadMode(undefined)).toBe('grouped');
    expect(parseDownloadMode(42)).toBe('grouped');
  });
});

describe('single file zip setting', () => {
  it('wraps by default and only unwraps when explicitly saved as false', () => {
    expect(parseSingleFileAsZip(undefined)).toBe(true);
    expect(parseSingleFileAsZip(true)).toBe(true);
    expect(parseSingleFileAsZip(false)).toBe(false);
    expect(parseSingleFileAsZip('no')).toBe(true);
  });
});

describe('remembered selection page and empty variant picks', () => {
  it('keeps which selection page was open, and an empty variant pick (no variant chosen)', () => {
    const st = buildViewState({
      search: '', productIds: ['p1'], variantIds: { p1: [] }, notes: {}, noteObjects: [], order: {}, templateIds: [],
      expandedFolderIds: [], openSelection: 'current',
    });
    const back = parseViewState(JSON.parse(JSON.stringify(st)));
    expect(back?.openSelection).toBe('current');
    expect(back?.variantIds).toEqual({ p1: [] });
  });
});

describe('HTML open setting', () => {
  it('reads a saved choice, defaulting to download only', () => {
    expect(parseHtmlOpenMode('open')).toBe('open');
    expect(parseHtmlOpenMode('both')).toBe('both');
    expect(parseHtmlOpenMode('download')).toBe('download');
    expect(parseHtmlOpenMode(undefined)).toBe('download');
    expect(parseHtmlOpenMode('x')).toBe('download');
  });
  it('recognizes HTML file names', () => {
    expect(isHtmlFileName('tags.html')).toBe(true);
    expect(isHtmlFileName('TAGS.HTM')).toBe(true);
    expect(isHtmlFileName('tags.csv')).toBe(false);
    expect(isHtmlFileName('tags.zip')).toBe(false);
  });
});
