// Pure string transforms behind the text-tool blocks. Verbatim from the legacy engine.

// Return the single character at 0-based position `index` of the rendered inner content. A negative
// index counts back from the end (-1 is the last character). A non-integer or out-of-range index
// renders the empty string.
export function applyIndex(innerRendered: string, index: number | null): string {
  if (index == null || !Number.isInteger(index)) {
    return '';
  }
  const chars = Array.from(innerRendered);
  const position = index < 0 ? chars.length + index : index;
  if (position < 0 || position >= chars.length) {
    return '';
  }
  return chars[position];
}

// Output the rendered inner content `count` times joined by the delineator. A count that is missing,
// non-integer, or less than 1 renders nothing; a count of exactly 1 returns the content unchanged.
export function applyRepeat(innerRendered: string, count: number | null, delineator: string): string {
  if (count == null || !Number.isInteger(count) || count < 1) {
    return '';
  }
  if (count === 1) {
    return innerRendered;
  }
  const copies: string[] = [];
  for (let n = 0; n < count; n++) {
    copies.push(innerRendered);
  }
  return copies.join(delineator);
}

// Substitute every non-overlapping occurrence of `search` in `text` with `replacement`, scanning
// left to right -- the same semantics as String.prototype.split(search).join(replacement) (a LITERAL
// substring match, never a regex). An empty `search` is a deliberate no-op (returns `text`
// unchanged) rather than splitting on every character, which is what `text.split('')` would
// otherwise do -- an empty SEARCH has no meaningful "occurrence" to replace.
export function applyReplace(text: string, search: string, replacement: string): string {
  if (search === '') return text;
  return text.split(search).join(replacement);
}

// Splice `inner` into the surrounding rendered output. For a position >= 0 the split point is N
// characters INTO the text that follows the block; for a negative position it is |N| characters back
// from the end of the text that precedes the block. An out-of-range position is dropped when
// `drop` is true and clamped to the end / start otherwise. A missing or non-integer position drops
// the inner content.
export function applyInsert(
  before: string,
  after: string,
  inner: string,
  position: number | null,
  drop: boolean,
): string {
  if (position == null || !Number.isInteger(position)) {
    return before + after;
  }
  const afterChars = Array.from(after);
  if (position >= 0) {
    if (position > afterChars.length) {
      return drop ? before + after : before + after + inner;
    }
    return (
      before + afterChars.slice(0, position).join('') + inner + afterChars.slice(position).join('')
    );
  }
  const beforeChars = Array.from(before);
  const splitAt = beforeChars.length + position;
  if (splitAt < 0) {
    return drop ? before + after : inner + before + after;
  }
  return (
    beforeChars.slice(0, splitAt).join('') + inner + beforeChars.slice(splitAt).join('') + after
  );
}

// ---------------------------------------------------------------------------------------------
// {{ #case=CASE }} and {{ #strip=TYPE }}.

const isUpperChar = (c: string): boolean => c.toLowerCase() !== c && c.toUpperCase() === c;
const isLowerChar = (c: string): boolean => c.toUpperCase() !== c && c.toLowerCase() === c;
const isDigitChar = (c: string): boolean => (c >= '0' && c <= '9') || (c >= '\uff10' && c <= '\uff19');
const isSpaceChar = (c: string): boolean => /\s/.test(c);

// Letters: anything with a case, plus the common caseless scripts (Hebrew/Arabic, kana, CJK, Hangul).
function isLetterChar(c: string): boolean {
  if (c.toLowerCase() !== c.toUpperCase()) return true;
  const code = c.charCodeAt(0);
  return (
    code === 0xaa || code === 0xb5 || code === 0xba ||
    (code >= 0x0590 && code <= 0x06ff) ||
    (code >= 0x3040 && code <= 0x30ff) ||
    (code >= 0x3400 && code <= 0x9fff) ||
    (code >= 0xac00 && code <= 0xd7af)
  );
}

// Symbols: punctuation, currency, maths, arrows, dingbats, emoji and similar signs (not letters, digits or spaces).
function isSymbolChar(c: string): boolean {
  const code = c.codePointAt(0) as number;
  if (code < 0x80) {
    return (code >= 0x21 && code <= 0x2f) || (code >= 0x3a && code <= 0x40) || (code >= 0x5b && code <= 0x60) || (code >= 0x7b && code <= 0x7e);
  }
  if (code >= 0xa1 && code <= 0xbf) return [0xaa, 0xb2, 0xb3, 0xb5, 0xb9, 0xba, 0xbc, 0xbd, 0xbe].indexOf(code) === -1;
  if (code === 0xd7 || code === 0xf7) return true;
  if (code >= 0x2010 && code <= 0x2bff) return true;
  if (code >= 0x3001 && code <= 0x303f) return true;
  if (code >= 0xfe30 && code <= 0xfe6f) return true;
  if ((code >= 0xff01 && code <= 0xff0f) || (code >= 0xff1a && code <= 0xff20) || (code >= 0xff3b && code <= 0xff40) || (code >= 0xff5b && code <= 0xff65)) return true;
  return code >= 0x1f000;
}

const ASCII_FOLD: Record<string, string> = {
  '\u00df': 'ss', '\u00e6': 'ae', '\u00c6': 'AE', '\u0153': 'oe', '\u0152': 'OE', '\u00f8': 'o', '\u00d8': 'O', '\u0111': 'd', '\u0110': 'D', '\u0142': 'l', '\u0141': 'L',
  '\u00fe': 'th', '\u00de': 'TH', '\u00f0': 'd', '\u00d0': 'D', '\u2018': "'", '\u2019': "'", '\u201c': '"', '\u201d': '"', '\u2013': '-', '\u2014': '-', '\u2026': '...', '\u00a0': ' ',
};

// Accents removed (e -> e), letters kept.
function stripAccents(text: string): string {
  return typeof text.normalize === 'function' ? text.normalize('NFD').replace(/[\u0300-\u036f]/g, '') : text;
}

// Plain ASCII: accents folded, a few special letters and typographic marks mapped, anything else outside ASCII dropped.
function toAscii(text: string): string {
  let out = '';
  for (const c of Array.from(stripAccents(text))) {
    if (Object.prototype.hasOwnProperty.call(ASCII_FOLD, c)) out += ASCII_FOLD[c];
    else if (c.codePointAt(0)! < 0x80) out += c;
  }
  return out;
}

// Split text into words for camel/pascal/snake/kebab/constant: on anything that is not a letter or digit, and between a
// lowercase letter or digit and a capital (`fooBar` -> foo, Bar).
function words(text: string): string[] {
  return stripAccents(text)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter((w) => w !== '');
}

const capitalize = (w: string): string => (w === '' ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

// Code 39 barcodes carry A-Z, 0-9, space and - . $ / + % only. Upper-case, trim, fold accents, turn each run of spaces
// into one `-`, drop everything else Code 39 cannot carry, and tidy repeated or edge dashes.
function toCode39(text: string): string {
  return toAscii(text)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9\-.$/+%]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Output escaping: make a value safe to place inside a CSV/TSV/JSON/HTML/XML file or a URL, so characters that mean
// something in that format are read as plain text. A `{{ /return }}` or `{{ /tab }}` inside the content is still a
// placeholder at this point (NEWLINE_SENTINEL / TAB_SENTINEL), so it is treated as the line break or tab it becomes.
const NEWLINE_MARK = String.fromCharCode(1);
const TAB_MARK = String.fromCharCode(5);

// CSV (RFC 4180): wrapped in double quotes, with inner quotes doubled, when it contains a comma, quote, line break or
// leading/trailing space; `always` wraps every value.
function escapeCsv(text: string, always: boolean): string {
  const needsQuotes = always || /[",\r\n\u0001]/.test(text) || /^\s|\s$/.test(text);
  return needsQuotes ? `"${text.replace(/"/g, '""')}"` : text;
}

// TSV has no quoting: tabs and line breaks inside a value become a space.
function escapeTsv(text: string): string {
  return text.replace(/[\t\u0005]/g, ' ').replace(/\r\n|[\r\n\u0001]/g, ' ');
}

// JSON string content (without the surrounding quotes, which the template writes itself).
function escapeJson(text: string): string {
  let out = '';
  for (const c of text) {
    const code = c.charCodeAt(0);
    if (c === '"') out += '\\"';
    else if (c === '\\') out += '\\\\';
    else if (c === '\n' || c === NEWLINE_MARK) out += '\\n';
    else if (c === '\r') out += '\\r';
    else if (c === '\t' || c === TAB_MARK) out += '\\t';
    // The space placeholder and the loop break/skip markers (2, 3, 4) are left for the engine to resolve.
    else if (code < 0x20 && code !== 2 && code !== 3 && code !== 4) out += '\\u' + ('000' + code.toString(16)).slice(-4);
    else out += c;
  }
  return out;
}

function escapeMarkup(text: string, apostrophe: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, apostrophe);
}

export const CASE_MODES = [
  'upper', 'lower', 'title', 'sentence', 'swap', 'camel', 'pascal', 'snake', 'kebab', 'constant', 'code-39', 'ascii',
  'csv', 'csv-quoted', 'tsv', 'json', 'html', 'xml', 'url', 'fN', 'rN',
];

// Largest decimal count fN / rN accept.
const MAX_DECIMALS = 20;

// fN: the number rounded DOWN to N decimals (f0 is floor); rN: rounded to the nearest (half away from zero). The
// result always has exactly N decimals (r2 of 12.5 is 12.50). Floating-point noise is removed first, so 1.15 with f2
// is 1.15, not 1.14. Text that is not a number is returned unchanged.
function toDecimals(text: string, decimals: number, round: boolean): string {
  const trimmed = text.trim();
  if (trimmed === '' || !/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(trimmed)) return text;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return text;
  const scale = Math.pow(10, decimals);
  const scaled = Number((value * scale).toPrecision(15));
  const whole = round ? Math.sign(scaled) * Math.round(Math.abs(scaled)) : Math.floor(scaled);
  const result = whole / scale;
  return (result === 0 ? 0 : result).toFixed(decimals);
}

// Convert text to CASE (see the syntax guide for what each does). Returns null for an unknown CASE.
export function applyCase(text: string, mode: string): string | null {
  const decimals = /^([fr])(\d+)$/i.exec(mode.trim());
  if (decimals) {
    const n = Number(decimals[2]);
    return n > MAX_DECIMALS ? null : toDecimals(text, n, decimals[1].toLowerCase() === 'r');
  }
  switch (mode.trim().toLowerCase()) {
    case 'upper':
      return text.toUpperCase();
    case 'lower':
      return text.toLowerCase();
    case 'title':
      return text.toLowerCase().replace(/(^|[\s\-/([_])([^\s\-/([_])/g, (_m, lead: string, ch: string) => lead + ch.toUpperCase());
    case 'sentence':
      return text.toLowerCase().replace(/(^\s*|[.!?]\s+|\n\s*)(\S)/g, (_m, lead: string, ch: string) => lead + ch.toUpperCase());
    case 'swap':
      return Array.from(text).map((c) => (isUpperChar(c) ? c.toLowerCase() : isLowerChar(c) ? c.toUpperCase() : c)).join('');
    case 'camel': {
      const w = words(text);
      return w.length === 0 ? '' : w[0].toLowerCase() + w.slice(1).map(capitalize).join('');
    }
    case 'pascal':
      return words(text).map(capitalize).join('');
    case 'snake':
      return words(text).join('_').toLowerCase();
    case 'kebab':
      return words(text).join('-').toLowerCase();
    case 'constant':
      return words(text).join('_').toUpperCase();
    case 'code-39':
    case 'code39':
      return toCode39(text);
    case 'ascii':
      return toAscii(text);
    case 'csv':
      return escapeCsv(text, false);
    case 'csv-quoted':
      return escapeCsv(text, true);
    case 'tsv':
      return escapeTsv(text);
    case 'json':
      return escapeJson(text);
    case 'html':
      return escapeMarkup(text, '&#39;');
    case 'xml':
      return escapeMarkup(text, '&apos;');
    case 'url':
      return encodeURIComponent(text.split(NEWLINE_MARK).join('\n').split(TAB_MARK).join('\t'));
    default:
      return null;
  }
}

export const STRIP_TYPES = [
  'upper', 'lower', 'number', 'symbol', 'letter', 'space', 'extra-space', 'newline', 'accent', 'non-ascii', 'html',
];

const dropWhere = (text: string, drop: (c: string) => boolean): string => Array.from(text).filter((c) => !drop(c)).join('');

// Remove from text everything of TYPE. Returns null for an unknown TYPE.
export function applyStrip(text: string, type: string): string | null {
  switch (type.trim().toLowerCase()) {
    case 'upper':
      return dropWhere(text, isUpperChar);
    case 'lower':
      return dropWhere(text, isLowerChar);
    case 'number':
      return dropWhere(text, isDigitChar);
    case 'symbol':
      return dropWhere(text, isSymbolChar);
    case 'letter':
      return dropWhere(text, isLetterChar);
    case 'space':
      return dropWhere(text, isSpaceChar);
    case 'extra-space':
      return text.replace(/\s+/g, ' ').trim();
    case 'newline':
      return text.replace(/[\r\n]+/g, ' ').replace(/ {2,}/g, ' ').trim();
    case 'accent':
      return stripAccents(text);
    case 'non-ascii':
      return dropWhere(text, (c) => (c.codePointAt(0) as number) > 0x7e && c !== '\u00a0').replace(/\u00a0/g, ' ');
    case 'html':
      return text
        .replace(/<[^>]*>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&amp;/g, '&');
    default:
      return null;
  }
}
