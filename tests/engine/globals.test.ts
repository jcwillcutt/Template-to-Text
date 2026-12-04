import { describe, it, expect } from 'vitest';
import { render } from '../helpers/render';
import { makeProduct } from '../helpers/fixtures';
import { spliceGlobalVariables, GLOBAL_MAX_EXPANSIONS } from '../../src/engine/lexicon';
import { bracesBalanced } from '../../src/engine/scan';

const p = [makeProduct(1, { title: 'Blue Mug', handle: 'blue-mug' })];
const r = (body: string, globals: Record<string, string> = {}) => render(body, { products: p, globals });

describe('globals using globals', () => {
  it('nest to any depth, in any order', () => {
    expect(r('{{ $global:a }}', { a: 'a{{ $global:b }}', b: 'b{{ $global:c }}', c: 'c' })).toBe('abc');
    expect(r('{{ $global:c }}{{ $global:a }}', { a: 'a{{ $global:b }}', b: 'b', c: 'c' })).toBe('cab');
    expect(r('{{ $global:x }}{{ $global:x }}', { x: '[{{ $global:y }}]', y: 'v' })).toBe('[v][v]');
  });
  it('a nested global sees the template\'s variables at that point and can hold tokens and blocks', () => {
    expect(r('{{ n = 5 }}{{ $global:a }}', { a: '{{ #if={{ n }} > 3 }}big {{ $global:b }}{{ #else }}small{{/if}}', b: '{{ product.title }}' })).toBe('big Blue Mug');
  });
  it('a global used inside functions, conditions and tag options', () => {
    expect(r('{{ #length }}{{ $global:s }}{{/length}}', { s: 'abcdef' })).toBe('6');
    expect(r('{{ #if={{ #length }}{{ $global:s }}{{/length}} > 3 }}Small{{ #else }}Big{{/if}}', { s: 'abcdef' })).toBe('Small');
    expect(r('{{ #replace={{ $global:a }}, replacement={{ $global:b }} }}banana{{/replace}}', { a: 'an', b: 'AN' })).toBe('bANANa');
    expect(r('{{ #if={{ product.handle }} == {{ $global:h }} }}y{{ #else }}n{{/if}}', { h: 'blue-mug' })).toBe('y');
    expect(r('{{ #if={{ $global:cond }} }}y{{ #else }}n{{/if}}', { cond: '{{ product.handle }} == blue-mug' })).toBe('y');
    expect(r('{{ = {{ #length }}{{ $global:s }}{{/length}} * 2 }}', { s: 'abc' })).toBe('6');
    expect(r('{{ #wrap=3, hard=TRUE, delineator=| }}{{ $global:s }}{{/wrap}}', { s: 'abcdefg' })).toBe('abc|def|g');
  });
  it('a global that refers to itself stops with a visible marker instead of hanging', () => {
    const out = r('{{ $global:a }}', { a: 'x{{ $global:a }}' });
    expect(out.startsWith('xxxx')).toBe(true);
    expect(out).toContain('too many nested expansions');
  });
  it('a loop through several globals stops too, and exponential growth is cut off', () => {
    expect(r('{{ $global:a }}', { a: '{{ $global:b }}', b: '{{ $global:a }}' })).toContain('too many nested expansions');
    const out = r('{{ $global:a }}', { a: '{{ $global:a }}{{ $global:a }}' });
    expect(out).toContain('too many nested expansions');
  });
  it('the guard is a fixed number of expansions, so the work is bounded', () => {
    const started = Date.now();
    spliceGlobalVariables('{{ $global:a }}', { a: 'x{{ $global:a }}{{ $global:a }}' });
    expect(Date.now() - started).toBeLessThan(2500);
    const text = spliceGlobalVariables('{{ $global:a }}', { a: 'x{{ $global:a }}' });
    expect((text.match(/^x+/) as RegExpMatchArray)[0].length).toBe(GLOBAL_MAX_EXPANSIONS);
  });
  it('an undefined global inside another still shows its marker', () => {
    expect(r('{{ $global:a }}', { a: '{{ $global:nope }}' })).toContain('no global variable named "nope"');
  });
  it('compiling again after a nested global changes uses the new text', () => {
    expect(r('{{ $global:a }}', { a: '{{ $global:b }}', b: 'one' })).toBe('one');
    expect(r('{{ $global:a }}', { a: '{{ $global:b }}', b: 'two' })).toBe('two');
  });
});

describe('unbalanced double curly braces', () => {
  it('bracesBalanced', () => {
    expect(bracesBalanced('{{ a }} {{ b {{ c }} }}')).toBe(true);
    expect(bracesBalanced('no braces { single } ok')).toBe(true);
    expect(bracesBalanced('{{ a }} }}')).toBe(false);
    expect(bracesBalanced('{{ a')).toBe(false);
    expect(bracesBalanced('{{#if={{ x }} != na}} && y}} }}')).toBe(false);
  });
  it('a global with a stray closing pair is replaced by a marker instead of eating the text around it (the reported case)', () => {
    const bad = '{{#if={{ {{ product.metafield.productspecs.serial }} != }} && {{ product.metafield.productspecs.serial }} != na}} && {{ product.metafield.productspecs.serial }} != Na}} }}x{{ #else }}y{{/if}}';
    const out = r('{{ #if={{ #length }}{{ $global:bad }}{{/length}}>15 }}Small{{ #else }}Big{{/if}}', { bad });
    expect(out).toBe('Small');
    const shown = r('[{{ $global:bad }}]', { bad });
    expect(shown).toContain('has unbalanced double curly braces');
    expect(shown.startsWith('[[[ global variable')).toBe(true);
    expect(shown.endsWith(']')).toBe(true);
    expect(r('{{ #length }}{{ $global:bad }}{{/length}}>15 }}', { bad })).not.toContain('{{/length}}');
  });
  it('the corrected form of that global works', () => {
    const good = '{{ #if={{ {{ product.metafield.productspecs.serial }} != }} && {{ {{ product.metafield.productspecs.serial }} != na }} && {{ {{ product.metafield.productspecs.serial }} != Na }} }}{{ product.metafield.productspecs.serial }}{{ #else }}{{ variant.sku }}{{/if}}';
    expect(bracesBalanced(good)).toBe(true);
    expect(r('{{ $global:good }}', { good })).toBe('S1');
  });
});
