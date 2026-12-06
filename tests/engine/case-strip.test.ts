import { describe, it, expect } from 'vitest';
import { render } from '../helpers/render';
import { makeProduct } from '../helpers/fixtures';
import { applyCase, applyStrip, CASE_MODES, STRIP_TYPES } from '../../src/engine/textops';

const p = [makeProduct(1, { title: "Blue Mug & Co's", handle: 'blue-mug' })];
const r = (body: string, globals: Record<string, string> = {}) => render(body, { products: p, globals });

describe('{{ #case=CASE }}', () => {
  const c = (mode: string, text: string) => applyCase(text, mode);
  it('upper and lower', () => {
    expect(c('upper', 'Blue mug 12')).toBe('BLUE MUG 12');
    expect(c('lower', 'Blue MUG 12')).toBe('blue mug 12');
    expect(c('UPPER', 'a')).toBe('A');
  });
  it('title and sentence', () => {
    expect(c('title', 'hELLO wORLD-foo (bar) don\'t')).toBe("Hello World-Foo (Bar) Don't");
    expect(c('sentence', 'hELLO there. how ARE you? fine!\nnew line')).toBe('Hello there. How are you? Fine!\nNew line');
  });
  it('swap inverts every letter', () => {
    expect(c('swap', 'Blue Mug 12')).toBe('bLUE mUG 12');
  });
  it('camel, pascal, snake, kebab, constant', () => {
    expect(c('camel', 'Blue Mug-name')).toBe('blueMugName');
    expect(c('camel', 'fooBar baz')).toBe('fooBarBaz');
    expect(c('pascal', 'blue mug_name')).toBe('BlueMugName');
    expect(c('snake', 'Blue Mug-Name')).toBe('blue_mug_name');
    expect(c('kebab', 'Blue Mug_Name!')).toBe('blue-mug-name');
    expect(c('constant', 'blue mug')).toBe('BLUE_MUG');
    expect(c('camel', '   ')).toBe('');
  });
  it('code-39: upper case, trimmed, spaces to dashes, only the Code 39 characters', () => {
    expect(c('code-39', "  Blue Mug & Co's  ")).toBe('BLUE-MUG-COS');
    expect(c('code-39', 'Crème   brûlée 3.5/oz')).toBe('CREME-BRULEE-3.5/OZ');
    expect(c('code-39', 'a - - b')).toBe('A-B');
    expect(c('code-39', '$5+tax 10%')).toBe('$5+TAX-10%');
    expect(c('code39', 'x y')).toBe('X-Y');
  });
  it('ascii folds accents and typographic marks and drops the rest', () => {
    expect(c('ascii', 'Café “naïve” – straße 日本')).toBe('Cafe "naive" - strasse ');
  });
  it('an unknown case is null and shows a visible marker listing the options', () => {
    expect(c('bogus', 'x')).toBeNull();
    const out = r('{{ #case=bogus }}x{{/case}}');
    expect(out).toContain('unknown case option "bogus"');
    for (const m of CASE_MODES) expect(out).toContain(m);
  });
  it('works as a block: tokens inside, the option from a variable, nesting and conditions', () => {
    expect(r('{{ #case=upper }}{{ product.title }}{{/case}}')).toBe("BLUE MUG & CO'S");
    expect(r('{{ m = lower }}{{ #case={{ m }} }}ABC{{/case}}')).toBe('abc');
    expect(r('{{ #case=title }}{{ #case=lower }}ABC DEF{{/case}}{{/case}}')).toBe('Abc Def');
    expect(r('{{ #if={{ #case=upper }}{{ product.handle }}{{/case}} == BLUE-MUG }}y{{ #else }}n{{/if}}')).toBe('y');
  });
});

describe('{{ #strip=TYPE }}', () => {
  const s = (type: string, text: string) => applyStrip(text, type);
  it('upper, lower, number', () => {
    expect(s('upper', 'Blue Mug 12')).toBe('lue ug 12');
    expect(s('lower', 'Blue Mug 12')).toBe('B M 12');
    expect(s('number', 'a1b22 c３')).toBe('ab c');
  });
  it('symbol removes punctuation, currency, maths and similar signs but keeps letters, digits and spaces', () => {
    expect(s('symbol', "It's a: test; x-y & z! (£1.50) ½ €5 a+b=c")).toBe('Its a test xy  z 150 ½ 5 abc');
    expect(s('symbol', '日本語、テスト。')).toBe('日本語テスト');
    expect(s('symbol', 'café über')).toBe('café über');
  });
  it('letter, space, extra-space, newline', () => {
    expect(s('letter', 'ab 12 é')).toBe(' 12 ');
    expect(s('space', ' a \t b\nc ')).toBe('abc');
    expect(s('extra-space', '  a   b \n c  ')).toBe('a b c');
    expect(s('newline', 'a\r\nb\n\nc')).toBe('a b c');
  });
  it('accent and non-ascii', () => {
    expect(s('accent', 'Café über')).toBe('Cafe uber');
    expect(s('non-ascii', 'aéb日 c')).toBe('ab c');
  });
  it('html removes tags and decodes the common entities', () => {
    expect(s('html', '<p>Fish &amp; <b>chips</b>&nbsp;&lt;3 &quot;x&quot; &#39;y&#39;</p>')).toBe('Fish & chips <3 "x" \'y\'');
  });
  it('an unknown type is null and shows a marker listing the options', () => {
    expect(s('bogus', 'x')).toBeNull();
    const out = r('{{ #strip=bogus }}x{{/strip}}');
    expect(out).toContain('unknown strip option "bogus"');
    for (const t of STRIP_TYPES) expect(out).toContain(t);
  });
  it('works as a block, with tokens, and combined with case', () => {
    expect(r('{{ #strip=symbol }}{{ product.title }}{{/strip}}')).toBe('Blue Mug  Cos');
    expect(r('{{ #case=code-39 }}{{ #strip=symbol }}{{ product.title }}{{/strip}}{{/case}}')).toBe('BLUE-MUG-COS');
  });
  it('every documented option is handled', () => {
    for (const t of STRIP_TYPES) expect(applyStrip('Ab 1!', t)).not.toBeNull();
    for (const m of CASE_MODES) expect(applyCase('Ab 1!', m)).not.toBeNull();
  });
});

describe('global variables with the new functions', () => {
  it('a global can be used inside the functions', () => {
    expect(r('{{ #case=upper }}{{ $global:S }}{{/case}}|{{ #strip=symbol }}{{ $global:S }}{{/strip}}', { S: "it's-a:test" })).toBe("IT'S-A:TEST|itsatest");
    expect(r('{{ #case={{ $global:M }} }}Ab{{/case}}', { M: 'upper' })).toBe('AB');
  });
});

describe('{{ #case=... }} output escaping', () => {
  const c = (mode: string, text: string) => applyCase(text, mode);
  it('csv quotes only when needed, doubling inner quotes; csv-quoted always quotes', () => {
    expect(c('csv', 'MUG-1')).toBe('MUG-1');
    expect(c('csv', 'Mug, Blue (12 oz)')).toBe('"Mug, Blue (12 oz)"');
    expect(c('csv', '12" Ruler')).toBe('"12"" Ruler"');
    expect(c('csv', 'line one\nline two')).toBe('"line one\nline two"');
    expect(c('csv', ' padded')).toBe('" padded"');
    expect(c('csv', '')).toBe('');
    expect(c('csv-quoted', 'MUG-1')).toBe('"MUG-1"');
    expect(c('csv-quoted', '')).toBe('""');
  });
  it('tsv turns tabs and line breaks into spaces', () => {
    expect(c('tsv', 'a\tb\r\nc\nd')).toBe('a b c d');
  });
  it('json escapes quotes, backslashes, line breaks, tabs and control characters', () => {
    expect(c('json', '12" Ruler')).toBe('12\\" Ruler');
    expect(c('json', 'C:\\path\nnext\tcol\u0007')).toBe('C:\\\\path\\nnext\\tcol\\u0007');
    expect(JSON.parse('"' + c('json', 'a "b" \\ c\nd\u0001') + '"')).toBe('a "b" \\ c\nd\n');
  });
  it('html and xml escape markup characters', () => {
    expect(c('html', `Strings <Light> & "Co" 'x'`)).toBe('Strings &lt;Light&gt; &amp; &quot;Co&quot; &#39;x&#39;');
    expect(c('xml', `a'b & <c>`)).toBe('a&apos;b &amp; &lt;c&gt;');
  });
  it('url percent-encodes', () => {
    expect(c('url', 'Blue Mug & Co/12?')).toBe('Blue%20Mug%20%26%20Co%2F12%3F');
  });
  it('works in templates: a CSV row with escaped fields, a {{ /return }} inside a CSV field, JSON output', () => {
    const p = [makeProduct(1, { title: 'Mug, "Blue"', handle: 'blue-mug' })];
    expect(render('{{ #case=csv }}{{ product.title }}{{/case}},{{ #case=csv }}{{ product.handle }}{{/case}}', { products: p })).toBe('"Mug, ""Blue""",blue-mug');
    expect(render('{{ #case=csv }}a{{ /return }}b{{/case}}', { products: p })).toBe('"a\nb"');
    expect(render('{"t": "{{ #case=json }}{{ product.title }}{{ /return }}x{{/case}}"}', { products: p })).toBe('{"t": "Mug, \\"Blue\\"\\nx"}');
    expect(JSON.parse(render('{"t": "{{ #case=json }}{{ product.title }}{{/case}}"}', { products: p })).t).toBe('Mug, "Blue"');
  });
  it('break and skip still work inside an escaped block in a loop', () => {
    const ps = [makeProduct(1), makeProduct(2), makeProduct(3)];
    expect(render('{{ #selection.foreach product, i=0 }}{{ #case=json }}{{ #if={{ i }} == 1 }}{{ skip }}{{/if}}{{ product.handle }};{{/case}}{{/selection.foreach}}', { products: ps })).toBe('product-1;product-3;');
  });
});
