import { describe, it, expect } from 'vitest';
import { unrecognizedFunctions } from '../../src/engine/index';

describe('unrecognizedFunctions (editor warning)', () => {
  it('finds typos in opening and closing tags', () => {
    expect(unrecognizedFunctions('{{ #cas=upper }}x{{/cas}}')).toEqual(['#cas', '/cas']);
    expect(unrecognizedFunctions('{{ #lenght }}x{{/length}}')).toEqual(['#lenght']);
  });
  it('flags a function written without its "="', () => {
    expect(unrecognizedFunctions('{{ #if }}x{{/if}}')).toEqual(['#if']);
    expect(unrecognizedFunctions('{{ #ifelse }}')).toEqual(['#ifelse']);
  });
  it('accepts every real function, closer and whitespace token', () => {
    const ok = [
      '{{ #if=1 }}a{{ #ifelse=0 }}b{{ #else }}c{{ /if }}',
      '{{ #chop={{ {{j}}==3 }}, direction=L, j=0 }}x{{/chop}}{{ #trim=1 }}x{{/trim}}',
      '{{ #repeat=2 }}x{{/repeat}}{{ #replace=a, replacement=b }}x{{/replace}}',
      '{{ #case=upper }}x{{/case}}{{ #strip=symbol }}x{{/strip}}',
      '{{ #while={{x}}<2 }}{{ x = 1 }}{{/while}}{{ while=1, {{ k }} = 0<2 }}x{{/while}}',
      '{{ #index=1 }}x{{/index}}{{ #insert=0 }}x{{/insert}}{{ #wrap=10 }}x{{/wrap}}',
      '{{ #variants.foreach v, l=0 }}x{{/variants.foreach}}{{ #tags.foreach t }}x{{/tags.foreach}}',
      '{{ #metafields.foreach mf }}x{{/metafields.foreach}}{{ #length }}x{{/length}}',
      '{{ #selection.foreach product, i=0 }}x{{/selection.foreach}}{{ #notes.foreach n }}x{{/notes.foreach}}',
      '{{ #products.foreach p }}x{{/products.foreach}}',
      '{{ #comment }}{{ #anything }}{{ /comment }}',
      'a{{ /return }}b{{ /space }}c{{ /tab }}d{-{ #length }-}x{{/length}}',
      '{{ product.title }} {{ x = 1 }} {{ = 1+1 }} {{ $global:g }} {{ time=yyyy }}',
    ];
    for (const t of ok) expect(unrecognizedFunctions(t), t).toEqual([]);
  });
  it('checks tags nested inside the options of other tags and lists each name once', () => {
    expect(unrecognizedFunctions('{{ #if={{ #lenght }}x{{/lenght}} > 1 }}y{{/if}}{{ #lenght }}')).toEqual(['#lenght', '/lenght']);
  });
  it('ignores text inside comments', () => {
    expect(unrecognizedFunctions('{{ #comment }}{{ #nope }}{{ /comment }}ok')).toEqual([]);
  });
});
