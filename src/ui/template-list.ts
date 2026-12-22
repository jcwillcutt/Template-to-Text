// The order of the template list: pure, so it is unit-tested.
import type { TemplateData, TemplateFolder } from '../domain/types';
import { sanitizeExtension } from '../format/helpers';

// Folder membership: a template can be in any number of folders.
export const isInFolder = (t: TemplateData, folderId: string): boolean => (t.folderIds || []).includes(folderId);

// Whether a template is listed on the main page. One in no (existing) folder always is; one in folders is only when it
// was explicitly put there too.
export const isInMainList = (t: TemplateData, folders: TemplateFolder[]): boolean =>
  !folders.some((f) => isInFolder(t, f.id)) || t.onMain === true;

// Adding a template to a folder keeps it wherever it already was: a template on the main page stays there too (take it
// off with withMain), one that was only in folders stays only in folders.
export function withFolder(t: TemplateData, folderId: string): TemplateData {
  if (isInFolder(t, folderId)) return t;
  const hadFolders = (t.folderIds || []).length > 0;
  return { ...t, folderIds: [...(t.folderIds || []), folderId], onMain: t.onMain ?? !hadFolders };
}

// Taking it out of its last folder puts it back on the main page.
export function withoutFolder(t: TemplateData, folderId: string): TemplateData {
  if (!isInFolder(t, folderId)) return t;
  const { folderIds, onMain: _onMain, ...rest } = t;
  const left = (folderIds || []).filter((id) => id !== folderId);
  return left.length > 0 ? { ...rest, folderIds: left, ...(typeof t.onMain === 'boolean' ? { onMain: t.onMain } : {}) } : rest;
}

// Put a template on, or take it off, the main page. (Off only sticks while it is in some folder.)
export function withMain(t: TemplateData, on: boolean): TemplateData {
  return { ...t, onMain: on };
}

export type TemplateSortMode = 'new-old' | 'old-new' | 'a-z' | 'z-a';

export type TemplateListItem =
  | { kind: 'template'; tpl: TemplateData }
  // A folder with its subfolders (`children`, folder items) and its own templates (`list`). `path` ("Parent / Child")
  // is set in search results, where folders are listed flat.
  | { kind: 'folder'; folder: TemplateFolder; list: TemplateData[]; children: TemplateListItem[]; path?: string };

// --- Folder tree ----------------------------------------------------------------------------------------------------
// Each folder's parent, or null for top level. A parentId naming a folder that no longer exists, or one that would make
// a loop, is treated as top level so no folder can ever disappear from the list.
export function folderParents(folders: TemplateFolder[]): Map<string, string | null> {
  const ids = new Set(folders.map((f) => f.id));
  const raw = new Map<string, string | null>();
  for (const f of folders) raw.set(f.id, f.parentId && ids.has(f.parentId) && f.parentId !== f.id ? f.parentId : null);
  const out = new Map<string, string | null>();
  for (const f of folders) {
    const seen = new Set<string>([f.id]);
    let cur = raw.get(f.id) ?? null;
    let loop = false;
    while (cur !== null) {
      if (seen.has(cur)) {
        loop = true;
        break;
      }
      seen.add(cur);
      cur = raw.get(cur) ?? null;
    }
    out.set(f.id, loop ? null : raw.get(f.id) ?? null);
  }
  return out;
}

// A folder and everything below it.
export function folderSubtreeIds(folders: TemplateFolder[], folderId: string): Set<string> {
  const parents = folderParents(folders);
  const out = new Set<string>([folderId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const f of folders) {
      const p = parents.get(f.id);
      if (p && out.has(p) && !out.has(f.id)) {
        out.add(f.id);
        grew = true;
      }
    }
  }
  return out;
}

// "Parent / Child / Grandchild" for a folder.
export function folderPath(folders: TemplateFolder[], folderId: string): string {
  const parents = folderParents(folders);
  const byId = new Map(folders.map((f) => [f.id, f]));
  const names: string[] = [];
  let cur: string | null = folderId;
  while (cur !== null && byId.has(cur)) {
    names.unshift((byId.get(cur) as TemplateFolder).name);
    cur = parents.get(cur) ?? null;
  }
  return names.join(' / ');
}

// Every folder in tree order (each followed by its subfolders), with its depth -- for the Manage and Move popups.
export function foldersInTreeOrder(folders: TemplateFolder[]): { folder: TemplateFolder; depth: number }[] {
  const parents = folderParents(folders);
  const out: { folder: TemplateFolder; depth: number }[] = [];
  const visit = (parentId: string | null, depth: number): void => {
    for (const f of folders) {
      if ((parents.get(f.id) ?? null) !== parentId) continue;
      out.push({ folder: f, depth });
      visit(f.id, depth + 1);
    }
  };
  visit(null, 0);
  return out;
}

// Delete a folder; its subfolders move up into its parent (or to top level), keeping their own contents.
export function withoutFolderKeepingSubfolders(folders: TemplateFolder[], folderId: string): TemplateFolder[] {
  const parent = folderParents(folders).get(folderId) ?? null;
  return folders
    .filter((f) => f.id !== folderId)
    .map((f) => (f.parentId === folderId ? { ...f, parentId: parent } : f));
}

// Whether a folder may be moved into `parentId` (null = top level): not into itself or anything below it.
export function canMoveFolder(folders: TemplateFolder[], folderId: string, parentId: string | null): boolean {
  return parentId === null || !folderSubtreeIds(folders, folderId).has(parentId);
}

// Rows of the template list, in order: pinned templates and pinned folders together (most recently pinned first),
// then the unpinned folders, then the unpinned templates not in a folder. A folder's own templates (shown when it is
// open) are pinned ones first, then the rest in the chosen sort. While a search term is active the matches are one
// flat list, ignoring pinning and folders.
export function orderTemplateList(
  templates: TemplateData[],
  folders: TemplateFolder[],
  search: string,
  sort: TemplateSortMode,
): TemplateListItem[] {
  const term = search.trim().toLowerCase();
  const matched = !term
    ? templates
    : templates.filter(
        (t) => t.title.toLowerCase().includes(term) || sanitizeExtension(t.extension).toLowerCase().includes(term),
      );
  // Templates are stored in creation order (oldest first, newest appended last).
  const applySelectedSort = (list: TemplateData[]): TemplateData[] => {
    const sorted = [...list];
    if (sort === 'new-old') sorted.reverse();
    else if (sort === 'a-z') sorted.sort((a, b) => a.title.localeCompare(b.title));
    else if (sort === 'z-a') sorted.sort((a, b) => b.title.localeCompare(a.title));
    return sorted;
  };
  const asTemplates = (list: TemplateData[]): TemplateListItem[] => list.map((tpl) => ({ kind: 'template', tpl }));
  if (term) {
    // A search shows every folder whose name matches (with all its templates) and every folder holding a matching
    // template (with just those), flat and labelled with their path; a matching template in no folder is listed on
    // its own after them.
    const members = (folder: TemplateFolder, from: TemplateData[]): TemplateData[] => {
      const inside = from.filter((t) => isInFolder(t, folder.id));
      const pinned = inside.filter((t) => t.pinned === true).sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0));
      return [...pinned, ...applySelectedSort(inside.filter((t) => t.pinned !== true))];
    };
    const folderItems: TemplateListItem[] = [];
    const shown = new Set<string>();
    for (const { folder } of foldersInTreeOrder(folders)) {
      const nameHit = folder.name.toLowerCase().includes(term);
      const list = members(folder, nameHit ? templates : matched);
      if (!nameHit && list.length === 0) continue;
      folderItems.push({ kind: 'folder', folder, list, children: [], path: folderPath(folders, folder.id) });
      for (const t of list) shown.add(t.id);
    }
    const rest = matched.filter((t) => !shown.has(t.id) && isInMainList(t, folders));
    return [...folderItems, ...asTemplates(applySelectedSort(rest))];
  }

  const byPinTime = (a: { pinnedAt?: number | null }, b: { pinnedAt?: number | null }): number =>
    (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0);
  // A template is listed in each of its folders, and on the main page when it is in no folder or was kept there.
  const rootTemplates = matched.filter((t) => isInMainList(t, folders));
  const parents = folderParents(folders);
  // Subfolders: pinned ones first (most recently pinned first), then the rest in the order they were made.
  const subfolders = (parentId: string | null): TemplateFolder[] => {
    const kids = folders.filter((f) => (parents.get(f.id) ?? null) === parentId);
    return [...kids.filter((f) => f.pinned === true).sort(byPinTime), ...kids.filter((f) => f.pinned !== true)];
  };
  const folderItem = (folder: TemplateFolder): TemplateListItem => {
    const members = matched.filter((t) => isInFolder(t, folder.id));
    const pinned = members.filter((t) => t.pinned === true).sort(byPinTime);
    return {
      kind: 'folder',
      folder,
      list: [...pinned, ...applySelectedSort(members.filter((t) => t.pinned !== true))],
      children: subfolders(folder.id).map(folderItem),
    };
  };
  const topFolders = folders.filter((f) => (parents.get(f.id) ?? null) === null);
  const pinnedItems: { at: number | null | undefined; item: TemplateListItem }[] = [
    ...rootTemplates
      .filter((t) => t.pinned === true)
      .map((tpl) => ({ at: tpl.pinnedAt, item: { kind: 'template', tpl } as TemplateListItem })),
    ...topFolders.filter((f) => f.pinned === true).map((f) => ({ at: f.pinnedAt, item: folderItem(f) })),
  ].sort((a, b) => byPinTime({ pinnedAt: a.at }, { pinnedAt: b.at }));
  return [
    ...pinnedItems.map((p) => p.item),
    ...topFolders.filter((f) => f.pinned !== true).map(folderItem),
    ...asTemplates(applySelectedSort(rootTemplates.filter((t) => t.pinned !== true))),
  ];
}
